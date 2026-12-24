import { defaults, pages } from "../../../interior";
import { imagePath, destination, sorts } from "../../../homepage";
import { validateHome } from "../../../home-validator";
import { adminAction } from "../../../panel-service";
import { saveMail, saveEmailTemplate, testMail } from "../../../email-config";
import { saveTemplate } from "../../../sms-events";
import { saveSms, deliverSms, digits } from "../../../sms-config";
import { limit } from "../../../lib";
import { savePayment } from "../../../payment-config";
import { saveSandbox } from "../../../sandbox-config";
import { db, identity, login, check, guard, str, notify } from "../../../lib";
import { returnStates } from "../../../services";
import { stockAlerts } from "../../../alerts";
import { states } from "../../../money";
import { isValidPostal, normalizePostal } from "../../../shipping-address";
import { z } from "zod";
import bcrypt from "bcryptjs";
const amount = z.coerce.number().int().min(0).max(1000000000);
async function run(b: Record<string, string>) {
  const op = str.parse(b.op);
  await guard(op);
  if (op === "adminLogin") {
    const loginName = str.max(80).parse(b.login);
    await limit("adminLogin:user:" + loginName, 15, 600);
    const password = z.string().min(1).max(72).parse(b.password);
    const a = await db.adminUser.findUnique({
      where: { login: loginName },
    });
    const ok = await bcrypt.compare(
      password,
      a?.password ??
        "$2b$12$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy",
    );
    check(a && ok && !bcrypt.truncates(password));
    await login(a.id, true);
    return;
  }
  if (op === "exit") {
    await login(undefined, true);
    return;
  }
  const a = (await identity(true))?.admin;
  check(a);
  check(
    a.role !== "SUPPORT" ||
      ["order", "review", "answerTicket", "orderNote"].includes(op),
  );
  if (op === "mailTest") {
    check(a.role === "SUPER_ADMIN");
    await limit("mailtest:" + a.id, 3, 60);
    await limit("mailtest-total", 20, 3600);
    await db.auditLog.create({
      data: { actor: a.login, action: op, target: "smtp" },
    });
    return testMail(b);
  }
  if (op === "smsTest") {
    check(a.role === "SUPER_ADMIN");
    const phone = digits(str.parse(b.phone));
    check(/^09\d{9}$/.test(phone));
    await limit("sms-test:" + a.id, 3, 60);
    await limit("sms-test-total", 20, 3600);
    await db.auditLog.create({
      data: { actor: a.login, action: op, target: "sms" },
    });
    return deliverSms(
      phone,
      "تست مدیر",
      "بالرین | این پیام برای بررسی اتصال سامانه پیامک ارسال شده است.",
      { provider: b.provider, mode: b.mode },
    );
  }
  const id = b.id ? str.parse(b.id) : "";
  const changed: string[] = [];
  let shipped = false;
  let themeValue: string | undefined;
  await db.$transaction(async (t) => {
    if (
      [
        "batchOrders",
        "orderNote",
        "theme",
        "broadcast",
        "block",
        "inventory",
        "coupon",
      ].includes(op)
    ) {
      const result = await adminAction(t, op, id, b, changed);
      if (typeof result === "string") themeValue = result;
    } else if (op === "answerTicket") {
      const m = await t.inbox.update({
        where: { id, kind: "ticket", done: false },
        data: { done: true },
      });
      const reply = z.string().trim().min(2).max(1600).parse(b.reply);
      await t.inbox.create({
        data: {
          kind: "reply:" + m.id,
          contact: m.contact,
          body: reply,
          done: true,
        },
      });
      await t.notification.create({
        data: { userId: m.contact, body: "پاسخ پشتیبانی بالرین • " + reply },
      });
    } else if (op === "mailSettings" || op === "mailTemplate") {
      check(a.role === "SUPER_ADMIN");
      if (op === "mailSettings") await saveMail(t, b);
      else await saveEmailTemplate(t, b);
    } else if (op === "smsTemplate") {
      check(a.role === "SUPER_ADMIN");
      await saveTemplate(t, b);
    } else if (op === "smsSettings") {
      check(a.role === "SUPER_ADMIN");
      await saveSms(t, b);
    } else if (op === "paymentSettings") {
      check(a.role === "SUPER_ADMIN");
      await savePayment(t, b);
    } else if (op === "sandboxSettings") {
      check(a.role === "SUPER_ADMIN");
      await saveSandbox(t, b);
    } else if (op === "bulk") {
      const ids = z.array(str).min(1).max(1000).parse(b.ids);
      const delta = z.coerce.number().int().min(-95).max(300).parse(b.delta);
      const stock = b.stock === "" ? null : amount.parse(b.stock);
      for (const p of await t.product.findMany({
        where: { id: { in: ids } },
        include: { variants: true },
      })) {
        const price = amount
          .positive()
          .parse(Math.round((p.price * (100 + delta)) / 100));
        const sale = p.sale
          ? amount
              .positive()
              .lt(price)
              .parse(Math.round((p.sale * (100 + delta)) / 100))
          : null;
        const restock = stock && p.variants.some((v) => v.stock === 0);
        if (restock) changed.push(p.id);
        await t.product.update({
          where: { id: p.id },
          data: { price, sale, ...(restock ? { restocked: new Date() } : {}) },
        });
        if (stock !== null)
          await t.productVariant.updateMany({
            where: { productId: p.id },
            data: { stock },
          });
      }
    } else if (op === "return") {
      const current = await t.returnCase.findUniqueOrThrow({ where: { id } });
      const from = returnStates.indexOf(current.status),
        to = returnStates.indexOf(b.status);
      check(from >= 0 && from < 3 && (to === from + 1 || to === 4));
      const note = str.parse(b.note);
      await t.returnCase.update({
        where: { id, status: current.status },
        data: { status: b.status, note },
      });
    } else if (op === "dropMember") {
      await t.inbox.delete({ where: { id, kind: "newsletter" } });
    } else if (op === "product") {
      check(b.name?.trim(), "نام محصول را وارد کنید");
      check(b.categoryId?.trim(), "دسته‌بندی محصول را انتخاب کنید");
      check(
        b.slug?.trim() && /^[a-z0-9-]+$/.test(b.slug.trim()),
        "نشانی لاتین باید فقط شامل حروف کوچک انگلیسی، عدد و خط تیره باشد",
      );
      check(b.brand?.trim(), "نام برند را وارد کنید");
      check(
        Number(b.price) > 0 && Number.isInteger(Number(b.price)),
        "قیمت محصول باید عددی بزرگ‌تر از صفر باشد",
      );
      check(b.summary?.trim(), "خلاصه کوتاه محصول را وارد کنید");
      check(b.description?.trim(), "توضیحات محصول را وارد کنید");
      const p = z
        .object({
          name: str,
          slug: str.regex(/^[a-z0-9-]+$/),
          brand: str,
          categoryId: str,
          price: amount.positive(),
          summary: str,
          features: z.string().trim().max(300).default(""),
          fabric: z.string().max(200).optional(),
          length: z.string().max(200).optional(),
          weight: z.string().max(200).optional(),
          wash: z.string().max(300).optional(),
          sizeChart: z
            .string()
            .trim()
            .max(4000)
            .refine((value) => {
              if (!value) return true;
              const rows = value.split("\n").map((row) => row.split(","));
              return (
                rows.length >= 2 &&
                rows[0].length >= 2 &&
                rows.every(
                  (row) =>
                    row.length === rows[0].length &&
                    row.every((cell) => cell.trim()),
                )
              );
            }, "فرمت جدول سایزبندی معتبر نیست")
            .optional(),
          description: z.string().min(1).max(8000),
        })
        .parse(b);
      const duplicateSlug = await t.product.findFirst({
        where: { slug: p.slug, ...(id ? { NOT: { id } } : {}) },
        select: { id: true },
      });
      check(
        !duplicateSlug,
        "این نشانی (کد محصول) قبلاً برای کالای دیگری ثبت شده است",
      );
      if (b.sale)
        check(
          Number(b.sale) > 0 && Number(b.sale) < p.price,
          "قیمت ویژه باید کمتر از قیمت اصلی باشد",
        );
      const sale = b.sale ? amount.positive().lt(p.price).parse(b.sale) : null;
      const rawImages = (b.images || "").trim().split(/\r?\n/).filter(Boolean);
      check(rawImages.length >= 1, "حداقل یک تصویر برای محصول اضافه کنید");
      check(rawImages.length <= 12, "حداکثر ۱۲ تصویر مجاز است");
      const images = z
        .array(str.regex(/^(https:\/\/[^\s]+|\/(?!\/)(?!.*\.\.)[\w./-]+)$/))
        .min(1)
        .max(12)
        .parse(rawImages)
        .map((url, position) => ({
          url,
          position,
          color: (b.imageColors || "").split(",")[position]?.trim() || "",
        }));
      const rawVariants = (b.variants || "")
        .trim()
        .split(/\r?\n/)
        .filter(Boolean);
      check(
        rawVariants.length >= 1,
        "حداقل یک تنوع سایز و رنگ برای محصول ثبت کنید",
      );
      const seenVariant = new Set<string>();
      const variants = rawVariants.map((line) => {
        const [size, color, stock] = z
          .tuple([str, str, amount])
          .parse(line.split(","));
        const key = `${size}:::${color}`;
        check(!seenVariant.has(key), "ترکیب سایز و رنگ تکراری است");
        seenVariant.add(key);
        return { size, color, stock };
      });
      const data = {
        ...p,
        sale,
        active: b.active === "on",
        images: { create: images },
      };
      if (!id)
        await t.product.create({
          data: { ...data, variants: { create: variants } },
        });
      else {
        const prev = await t.product.findUniqueOrThrow({ where: { id } });
        if (prev.slug !== p.slug) {
          await t.content.updateMany({
            where: { link: "/product/" + prev.slug },
            data: { link: "/product/" + p.slug },
          });
          for (const c of await t.content.findMany({
            where: { codes: { contains: prev.slug } },
          }))
            await t.content.update({
              where: { id: c.id },
              data: {
                codes: c.codes
                  .split(/[,،\s]+/)
                  .map((x) => (x === prev.slug ? p.slug : x))
                  .join(" "),
              },
            });
        }
        if (!data.active)
          await t.content.updateMany({
            where: { link: "/product/" + p.slug },
            data: { active: false },
          });
        await t.productImage.deleteMany({ where: { productId: id } });
        const old = await t.productVariant.findMany({
          where: { productId: id },
        });
        const restock = variants.some(
          (v) =>
            v.stock > 0 &&
            old.some(
              (o) => o.size === v.size && o.color === v.color && !o.stock,
            ),
        );
        await t.product.update({
          where: { id },
          data: { ...data, ...(restock ? { restocked: new Date() } : {}) },
        });
        await t.productVariant.updateMany({
          where: { productId: id },
          data: { stock: 0 },
        });
        for (const v of variants)
          await t.productVariant.upsert({
            where: {
              productId_size_color: {
                productId: id,
                size: v.size,
                color: v.color,
              },
            },
            create: { productId: id, ...v },
            update: { stock: v.stock },
          });
      }
    } else if (op === "delete") {
      const p = await t.product.findUniqueOrThrow({ where: { id } });
      check(
        !(await t.content.count({ where: { link: "/product/" + p.slug } })),
      );
      await t.product.delete({ where: { id } });
    } else if (op === "category") {
      check(b.name?.trim(), "نام دسته‌بندی را وارد کنید");
      const name = str.parse(b.name),
        parentId = b.parentId ? str.parse(b.parentId) : null;
      const dup = await t.category.findFirst({
        where: { name, ...(id ? { NOT: { id } } : {}) },
        select: { id: true },
      });
      check(!dup, "این نام دسته‌بندی قبلاً ثبت شده است");
      if (parentId) {
        check(parentId !== id, "دسته نمی‌تواند والد خودش باشد");
        const allCats = await t.category.findMany({
          select: { id: true, parentId: true },
        });
        const byId = new Map(allCats.map((c) => [c.id, c]));
        check(byId.has(parentId), "دسته والد انتخاب‌شده معتبر نیست");
        let cursor: string | null = parentId;
        let depth = 0;
        const visited = new Set<string>();
        while (cursor) {
          check(
            cursor !== id,
            "دسته نمی‌تواند زیرمجموعه خودش یا یکی از زیردسته‌هایش باشد",
          );
          check(!visited.has(cursor), "ساختار درخت دسته‌بندی نامعتبر است");
          visited.add(cursor);
          depth++;
          check(depth <= 12, "حداکثر ۱۲ سطح زیرمجموعه مجاز است");
          cursor = byId.get(cursor)?.parentId || null;
        }
      }
      if (id)
        await t.category.update({ where: { id }, data: { name, parentId } });
      else await t.category.create({ data: { name, parentId } });
    } else if (op === "dropCategory") {
      check(
        !(await t.product.count({ where: { categoryId: id } })),
        "این دسته‌بندی دارای محصول است و نمی‌توان آن را حذف کرد",
      );
      check(
        !(await t.category.count({ where: { parentId: id } })),
        "ابتدا زیردسته‌های این دسته‌بندی را حذف یا جابه‌جا کنید",
      );
      check(
        !(await t.content.count({ where: { link: "/category/" + id } })),
        "این دسته‌بندی در بنر یا محتوای ویترین استفاده شده است",
      );
      await t.category.delete({ where: { id } });
    } else if (op === "order") {
      const o = await t.order.findUniqueOrThrow({ where: { id } });
      const n = states.indexOf(o.status);
      shipped = n === 2 && b.status === states[3];
      check(
        (n === 0 &&
          b.status === states[5] &&
          o.createdAt.getTime() <= Date.now() - 1200000) ||
          (n >= 1 &&
            n <= 4 &&
            (b.status === o.status || (n < 4 && states[n + 1] === b.status))),
      );
      await t.order.update({
        where: { id, status: o.status },
        data: {
          status: b.status,
          events:
            b.status === o.status
              ? undefined
              : { create: { status: b.status } },
          tracking: z.string().max(80).parse(b.tracking),
        },
      });
    } else if (op === "review")
      await t.productReview.update({
        where: { id },
        data: {
          approved: b.active === "on",
          answer: z.string().trim().max(1500).optional().parse(b.answer),
        },
      });
    else if (op === "customer")
      await t.user.update({ where: { id }, data: { name: str.parse(b.name) } });
    else if (op === "dropCoupon") await t.coupon.delete({ where: { id } });
    else if (op === "shipping") {
      const shippingId = str.min(2).max(60).parse(id);
      const fee = amount.parse(b.fee);
      const eta = z.string().trim().max(80).default("").parse(b.eta ?? "");
      const description = z
        .string()
        .trim()
        .max(300)
        .default("")
        .parse(b.description ?? "");
      const cities = z
        .string()
        .trim()
        .max(300)
        .default("")
        .parse(b.cities ?? "");
      const active = b.active === "off" ? false : true;
      const freeEligible = b.freeEligible === "off" ? false : true;
      const freeOver =
        b.freeOver !== undefined && String(b.freeOver).trim() !== ""
          ? amount.positive().parse(b.freeOver)
          : null;
      const sortOrder = z.coerce
        .number()
        .int()
        .min(0)
        .max(999)
        .default(0)
        .parse(b.sortOrder ?? 0);
      if (!active) {
        const otherActive = await t.shippingMethod.count({
          where: { active: true, NOT: { id: shippingId } },
        });
        check(
          otherActive > 0,
          "دست‌کم یک روش ارسال فعال باید در فروشگاه باقی بماند",
        );
      }
      const data = {
        fee,
        eta,
        description,
        cities,
        active,
        freeEligible,
        freeOver,
        sortOrder,
      };
      await t.shippingMethod.upsert({
        where: { id: shippingId },
        create: { id: shippingId, ...data },
        update: data,
      });
    } else if (op === "dropShipping") {
      check(
        (await t.shippingMethod.count({
          where: { active: true, NOT: { id } },
        })) > 0,
        "دست‌کم یک روش ارسال فعال باید باقی بماند",
      );
      await t.shippingMethod.delete({ where: { id } });
    }
    else if (op === "trialVisibility") {
      check(a.role === "SUPER_ADMIN");
      const batch = "trial-balerin-100",
        where = { id: "private.trialHidden" };
      const trial = await t.content.findUniqueOrThrow({ where: { id: batch } });
      const ids = Array.from(
        { length: 100 },
        (_, i) => batch + "-" + String(i + 1).padStart(3, "0"),
      );
      if (b.mode === "delete") {
        check(b.confirmation === "حذف 100");
        const marker = { id: "private.balerin.catalog.v1" };
        check((await t.setting.findUnique({where:marker}))?.value === "installed");
        const only = {
          id: { in: ids },
          slug: { startsWith: batch + "-" },
          summary: { startsWith: "نمونه آزمایشی" },
          likes: { none: {} }, reviews: { none: {} },
          variants: { none: { OR: [
            {items:{some:{}}}, {carts:{some:{}}}, {watches:{some:{}}}
          ] } }
        };
        const samples = await t.product.findMany({where:only,select:{id:true,slug:true}});
        check(samples.length===100 && samples.every(p=>p.id===p.slug));
        const groups = [batch,"city-tailoring","soft-layers","weekend-edit","evening-details","skirt-story"];
        const linked = await t.content.findMany();
        for (const item of linked) {
          const codes = item.codes.trim().split(/\s+/).filter(Boolean);
          if (groups.includes(item.id)) {
            check(item.kind==="collection" && codes.length>0 && codes.every(code=>ids.includes(code)));
          } else {
            check(!codes.some(code=>ids.includes(code)) && !item.link.includes(batch) &&
              !groups.some(key=>item.link.includes("/collection/"+key)));
          }
        }
        await t.content.deleteMany({where:{id:{in:groups}}});
        check((await t.product.deleteMany({where:only})).count===100);
        await t.setting.deleteMany({where});
        await t.setting.update({where:marker,data:{value:"removed"}});
      } else if (b.mode === "hide") {
        const active = await t.product.findMany({
          where: { id: { in: ids }, active: true },
          select: { id: true },
        });
        await t.setting.create({
          data: {
            ...where,
            value: JSON.stringify({
              ids: active.map((p) => p.id),
              active: trial.active,
            }),
          },
        });
        await t.product.updateMany({
          where: { id: { in: ids } },
          data: { active: false },
        });
        await t.content.update({
          where: { id: batch },
          data: { active: false },
        });
      } else {
        check(b.mode === "restore");
        const state = JSON.parse(
          (await t.setting.findUniqueOrThrow({ where })).value,
        );
        await t.product.updateMany({
          where: { id: { in: ids.filter((key) => state.ids.includes(key)) } },
          data: { active: true },
        });
        await t.content.update({
          where: { id: batch },
          data: { active: state.active },
        });
        await t.setting.delete({ where });
      }
    } else if (op === "interior" || op === "resetInterior") {
      const [prefix, page, key, ...tail] = id.split(".");
      check(
        prefix === "inside" &&
          Object.hasOwn(pages, page) &&
          !tail.length &&
          key !== "",
      );
      if (key) {
        if (page === "product")
          await t.product.findUniqueOrThrow({ where: { id: key } });
        else if (page === "category")
          await t.category.findUniqueOrThrow({ where: { id: key } });
        else {
          check(page === "collection");
          await t.content.findFirstOrThrow({
            where: { id: key, kind: { in: ["collection", "campaign"] } },
          });
        }
      }
      const last = await t.setting.findUnique({ where: { id } });
      check((last?.value || "") === b.previous);
      if (op === "resetInterior") await t.setting.delete({ where: { id } });
      else {
        const root = key
          ? (await t.setting.findUnique({ where: { id: "inside." + page } }))
              ?.value || ""
          : "";
        if (key) check(root === b.parent);
        const base = defaults(page),
          inherited = { ...base, ...JSON.parse(root || "{}") },
          patch: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(base)) {
          const x =
            typeof v === "boolean"
              ? b[k] === "on"
              : typeof v === "number"
                ? z.coerce
                    .number()
                    .int()
                    .min(k === "columns" ? 2 : k === "limit" ? 1 : 0)
                    .max(k === "columns" ? 4 : k === "limit" ? 12 : 60)
                    .parse(b[k])
                : z
                    .string()
                    .trim()
                    .max(
                      [
                        "steps",
                        "questions",
                        "after",
                        "intro",
                        "outfitIds",
                        "similarIds",
                      ].includes(k)
                        ? 5000
                        : 500,
                    )
                    .parse(b[k]);
          if (typeof x === "string") {
            if (k === "sort")
              check(
                sorts.includes(x) ||
                  (page === "collection" && x === "ترتیب مجموعه"),
              );
            if (x && ["image", "mobile"].includes(k)) check(imagePath.test(x));
            if (x && k === "link") check(destination.test(x));
            if (
              [
                "buy",
                "pick",
                "sizeText",
                "prev",
                "next",
                "pay",
                "submit",
                "guide",
              ].includes(k)
            )
              check(x);
            if (x && ["outfitIds", "similarIds"].includes(k)) {
              const ids = x.split(" ");
              check(
                ids.length ===
                  (await t.product.count({ where: { id: { in: ids } } })),
              );
            }
          }
          if (x !== inherited[k]) patch[k] = x;
        }
        const value = JSON.stringify(patch);
        await t.setting.upsert({
          where: { id },
          create: { id, value },
          update: { value },
        });
      }
    } else if (op === "homepage") {
      const value = JSON.stringify(validateHome(b.value));
      const prior = await t.setting.findUnique({ where: { id: "homepage" } });
      check(
        (prior?.value || "") === b.previous,
        "تنظیمات همزمان تغییر کرده است. صفحه را تازه کنید.",
      );
      await t.setting.upsert({
        where: { id: "homepage" },
        create: { id: "homepage", value },
        update: { value },
      });
    } else if (op === "showcase") {
      const rows = z
        .array(
          z.object({
            key: z.string().min(1).max(160),
            title: z.string().trim().min(1).max(500),
            visible: z.boolean(),
            menu: z.boolean(),
            cover: z.boolean(),
            limit: z.number().int().min(1).max(32),
            cta: z.string().trim().min(1).max(48),
          }),
        )
        .parse(JSON.parse(z.string().max(300000).parse(b.rows)));
      const keys = new Set([
        "پرفروش",
        "تخفیف",
        "شارژ",
        "بازدید",
        ...(
          await t.content.findMany({
            where: { kind: { in: ["collection", "campaign"] } },
            select: { id: true },
          })
        ).map((c) => c.id),
      ]);
      check(
        rows.length === keys.size && rows.every((r) => keys.delete(r.key)),
        "فهرست تغییر کرده است. صفحه را تازه کنید.",
      );
      const value = JSON.stringify(rows);
      await t.setting.upsert({
        where: { id: "showcase" },
        create: { id: "showcase", value },
        update: { value },
      });
    } else if (op === "setting") {
      check(
        !id.startsWith("inside.") && id !== "showcase" && id !== "homepage",
      );
      check(!id.startsWith("private.") && id !== "theme");
      let value = z.string().min(1).max(5000).parse(b.value);
      if (id === "free") amount.parse(value);
      if (id === "postal") {
        value = normalizePostal(value);
        check(isValidPostal(value), "کد پستی فروشگاه باید دقیقاً ۱۰ رقم باشد");
      }
      if (id === "sections")
        check(
          value
            .split(/[,،]/)
            .map((x) => x.trim())
            .sort()
            .join(",") ===
            ["کالکشن", "پرفروش", "تخفیف", "شارژ"].sort().join(","),
        );
      await t.setting.upsert({
        where: { id: str.parse(id) },
        create: { id, value },
        update: { value },
      });
    } else if (op === "content") {
      const data = z
        .object({
          mobile: z
            .string()
            .regex(/^(|https:\/\/[^\s]+|\/(?!\/)(?!.*\.\.)[\w./-]+)$/)
            .default(""),
          topic: z.string().max(120).default(""),
          priority: z.coerce.number().int().min(0).max(9999).default(0),
          kind: z.enum(["post", "collection", "campaign", "banner"]),
          title: str,
          body: z.string().max(10000).default(""),
          image: z
            .string()
            .max(500)
            .regex(/^(|https:\/\/[^\s]+|\/(?!\/)(?!.*\.\.)[\w./-]+)$/)
            .default(""),
          link: z
            .string()
            .max(400)
            .regex(/^(|\/[\w#?=&/-]*)$/)
            .default(""),
          codes: z.string().max(12000).default(""),
          percent: z.coerce.number().int().min(0).max(99).default(0),
        })
        .parse(b);
      const starts = b.starts ? new Date(b.starts + "+03:30") : null,
        ends = b.ends ? new Date(b.ends + "+03:30") : null;
      check(!data.link.startsWith("//"));
      if (id)
        await t.content.findFirstOrThrow({ where: { id, kind: data.kind } });
      check(
        (!starts || Number.isFinite(+starts)) &&
          (!ends || Number.isFinite(+ends)) &&
          (!starts || !ends || starts < ends),
        "زمان پایان باید بعد از شروع باشد",
      );
      if (data.kind === "banner") {
        const [base, section, key, more] = data.link.split("/");
        check(!base && !more);
        if (section === "product")
          await t.product.findFirstOrThrow({
            where: { slug: str.parse(key), active: true },
          });
        else if (section === "category")
          await t.category.findUniqueOrThrow({ where: { id: str.parse(key) } });
        else if (section === "collection")
          await t.content.findFirstOrThrow({
            where: { id: str.parse(key), kind: "collection" },
          });
        else
          check(
            ["/shop", "/blog", "/shop?sale=1", "/about", "/guide"].includes(
              data.link,
            ),
          );
      }
      if (["campaign", "collection"].includes(data.kind)) {
        const slugs = Array.from(
          new Set(data.codes.split(/[,،\s]+/).filter(Boolean)),
        );
        check(
          (slugs.length || data.kind === "campaign") &&
            (await t.product.count({ where: { slug: { in: slugs } } })) ===
              slugs.length,
        );
        data.codes = slugs.join(" ");
      }
      if (data.kind === "campaign")
        check(starts && ends && starts < ends && data.percent > 0);
      if (data.kind === "banner") check(data.image && data.link);
      const record = { ...data, starts, ends, active: b.active === "on" };
      if (id) await t.content.update({ where: { id }, data: record });
      else {
        const created = await t.content.create({ data: record });
        if (data.kind === "collection" && b.makeBanner === "on") {
          check(data.image, "برای ساخت بنر تصویر اصلی را انتخاب کنید");
          await t.content.create({
            data: {
              ...record,
              kind: "banner",
              title: str.parse(b.bannerTitle || data.title),
              body: z
                .string()
                .max(250)
                .parse(b.bannerBody || ""),
              codes: "",
              link: "/collection/" + created.id,
            },
          });
        }
      }
    } else if (op === "erase") {
      check(
        !(await t.content.count({
          where: { kind: "banner", link: "/collection/" + id },
        })),
        "ابتدا مقصد بنرهای متصل به این کالکشن را تغییر دهید.",
      );
      await t.content.delete({ where: { id } });
    } else if (op === "handled")
      await t.inbox.update({ where: { id }, data: { done: true } });
    else if (op === "manager") {
      check(a.role === "SUPER_ADMIN");
      const role = z.enum(["ADMIN", "SUPER_ADMIN", "SUPPORT"]).parse(b.role);
      const rawPassword = str.min(14).max(72).parse(b.password);
      check(!bcrypt.truncates(rawPassword), "رمز بیش از حد طولانی است");
      const password = await bcrypt.hash(rawPassword, 12);
      check(a.login !== id);
      const m = await t.adminUser.upsert({
        where: { login: str.parse(id) },
        create: { login: id, password, role },
        update: { password, role },
      });
      await t.session.deleteMany({ where: { adminId: m.id } });
    } else check(false);
    await t.auditLog.create({
      data: {
        actor: a.login,
        action: op,
        target:
          op === "mailSettings"
            ? "smtp"
            : op === "smsSettings"
              ? b.provider
              : id || b.slug || b.name || op,
      },
    });
  }, {timeout: op==="trialVisibility" ? 90000 : 5000});
  if (op === "theme") return { value: themeValue };
  if (op === "homepage")
    return { value: JSON.stringify(validateHome(b.value)) };
  if (op === "batchOrders")
    for (const oid of z.array(str).parse(b.ids))
      await notify(oid, b.status === states[3] ? "shipped" : undefined).catch(
        () => {},
      );
  for (const key of new Set(changed)) await stockAlerts(key);
  if (op === "product" && id) await stockAlerts(id);
  if (op === "order") await notify(id, shipped ? "shipped" : undefined);
}
export async function POST(req: Request) {
  try {
    return Response.json((await run(await req.json())) ?? {});
  } catch (e) {
    return Response.json(
      {
        error:
          e instanceof Error && /^[آ-ی]/.test(e.message)
            ? e.message
            : "درخواست رد شد. دسترسی، اطلاعات یا وابستگی رکورد را بررسی کنید.",
      },
      { status: 400 },
    );
  }
}
