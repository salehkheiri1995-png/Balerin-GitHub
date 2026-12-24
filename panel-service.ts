import { looks } from "./presets";
import { tones, structures } from "./theme-controls";
import type { Coupon, Prisma } from "@prisma/client";
import { db, check, str, limit, dev } from "./lib";
import { states } from "./money";
import { z } from "zod";
import { randomInt } from "crypto";
import bcrypt from "bcryptjs";
import { eventSms } from "./sms-events";
import { eventEmail } from "./email-config";
import { identifier, normalizeDigits } from "./identifier";
import { validateAddressInput } from "./shipping-address";
type Tx = Prisma.TransactionClient;
export async function usable(t: Tx, c: Coupon, userId: string) {
  const now = new Date();
  if (
    !c.active ||
    (c.target && c.target !== userId) ||
    (c.starts && c.starts > now) ||
    (c.ends && c.ends <= now)
  )
    return false;
  const where = { couponCode: c.id, status: { not: states[5] } };
  if (c.cap && (await t.order.count({ where })) >= c.cap) return false;
  if (
    c.perPerson &&
    (await t.order.count({ where: { ...where, userId } })) >= c.perPerson
  )
    return false;
  return true;
}
export async function coupons(userId: string) {
  const codes = await db.coupon.findMany({
    where: {
      active: true,
      OR: [{ visible: true, target: null }, { target: userId }],
    },
  });
  const out = [];
  for (const c of codes)
    if (await usable(db, c, userId))
      out.push({ id: c.id, percent: c.percent, ends: c.ends });
  return out;
}
export async function customerAction(
  op: string,
  userId: string,
  b: Record<string, string>,
) {
  const id = b.id ? str.parse(b.id) : "";
  if (op === "notices") {
    const where = { userId, ...(id ? { id } : {}) };
    if (b.action === "clear")
      await db.notification.deleteMany({ where: { ...where, seen: true } });
    else await db.notification.updateMany({ where, data: { seen: true } });
  } else if (op === "preferences") {
    const u = await db.user.findUniqueOrThrow({ where: { id: userId } });
    await db.user.update({
      where: { id: userId },
      data: {
        news: b.news === "on",
        orderAlerts: b.orderAlerts === "on",
        restockAlerts: b.restockAlerts === "on",
        useAlternate: !!u.alternate && b.useAlternate === "on",
      },
    });
  } else if (op === "contactCode" || op === "confirmContact") {
    const u = await db.user.findUniqueOrThrow({ where: { id: userId } });
    const to = identifier(str.parse(b.contact));
    const isOwnPrimaryMobile = /^09\d{9}$/.test(u.phone) && to === u.phone;
    if (!isOwnPrimaryMobile) {
      if (u.phone.includes("@"))
        check(/^09\d{9}$/.test(to), "شماره موبایل معتبر وارد کنید");
      else
        check(
          z.string().email().max(180).safeParse(to).success,
          "نشانی ایمیل معتبر وارد کنید",
        );
      const conflict = await db.user.findFirst({
        where: {
          NOT: { id: userId },
          OR: [{ phone: to }, { alternate: to }],
        },
        select: { id: true },
      });
      check(
        !conflict,
        "این شماره موبایل یا ایمیل قبلاً در حساب دیگری ثبت شده است",
      );
    }
    const phone = "contact:" + userId + ":" + to;
    if (op === "contactCode") {
      await limit("alt:" + userId, 6, 3600);
      await limit("alt-to:" + to, 1, 60);
      const code = String(randomInt(100000, 1000000)),
        data = {
          hash: await bcrypt.hash(code, 10),
          expires: new Date(Date.now() + 120000),
        };
      await db.otp.upsert({
        where: { phone },
        create: { phone, ...data },
        update: data,
      });
      const result = await (to.includes("@") ? eventEmail : eventSms)(
        to,
        "login",
        { code },
      );
      check(result.success, "ارسال کد انجام نشد. وضعیت سرویس پیامک/ایمیل را بررسی کنید.");
      return {
        code: result.simulated ? code : undefined,
        simulated: result.simulated,
      };
    }
    await limit("alt-check:" + userId, 6, 120);
    const token = await db.otp.findUnique({ where: { phone } });
    check(
      token &&
        token.expires > new Date() &&
        (await bcrypt.compare(
          z
            .string()
            .regex(/^\d{6}$/)
            .parse(normalizeDigits(str.parse(b.code))),
          token.hash,
        )),
      "کد اشتباه یا منقضی شده است",
    );
    const isMobile = /^09\d{9}$/.test(to);
    await db.$transaction(async (t) => {
      await t.otp.delete({ where: { phone, hash: token.hash } });
      if (!isOwnPrimaryMobile) {
        await t.user.update({
          where: { id: userId },
          data: { alternate: to, useAlternate: false },
        });
      }
      if (isMobile) {
        await t.setting.deleteMany({
          where: { id: "private.unverified." + userId },
        });
        await t.setting.upsert({
          where: { id: "private.vphone." + userId },
          create: { id: "private.vphone." + userId, value: to },
          update: { value: to },
        });
      }
    });
    return { verified: true };
  } else if (
    ["primaryAddress", "editAddress", "address", "remove"].includes(op)
  ) {
    let savedAddressId: string | undefined;
    await db.$transaction(
      async (t) => {
        const owned = { id, userId };
        if (op === "remove") {
          const a = await t.address.delete({ where: owned });
          if (a.primary) {
            const next = await t.address.findFirst({ where: { userId } });
            if (next)
              await t.address.update({
                where: { id: next.id },
                data: { primary: true },
              });
          }
          return;
        }
        if (op === "primaryAddress") {
          await t.address.updateMany({
            where: { userId },
            data: { primary: false },
          });
          await t.address.update({ where: owned, data: { primary: true } });
          return;
        }
        const validated = validateAddressInput(b);
        if (op === "editAddress") {
          await t.address.update({ where: owned, data: validated });
          savedAddressId = id;
        } else {
          check(
            (await t.address.count({ where: { userId } })) < 15,
            "حداکثر ۱۵ نشانی می‌توانید ذخیره کنید",
          );
          const created = await t.address.create({
            data: {
              ...validated,
              userId,
              primary: !(await t.address.count({
                where: { userId, primary: true },
              })),
            },
          });
          savedAddressId = created.id;
        }
      },
      { isolationLevel: "Serializable" },
    );
    if (savedAddressId) return { id: savedAddressId };
  } else if (op === "followUp" || op === "ticket") {
    await limit("ticket" + userId, 12, 3600);
    const body = z.string().trim().min(2).max(1400).parse(b.body);
    if (op === "followUp") {
      await db.$transaction(async (t) => {
        await t.inbox.update({
          where: { id, contact: userId, kind: "ticket" },
          data: { done: false },
        });
        await t.inbox.create({
          data: { kind: "follow:" + id, contact: userId, body },
        });
      });
    } else {
      const orderCode = b.orderCode || "";
      if (orderCode)
        await db.order.findFirstOrThrow({
          where: { userId, publicCode: orderCode },
        });
      await db.inbox.create({
        data: {
          kind: "ticket",
          contact: userId,
          subject: z
            .string()
            .max(100)
            .parse(b.subject || ""),
          department: z
            .string()
            .max(40)
            .parse(b.department || "عمومی"),
          orderCode,
          body,
        },
      });
    }
  }
  return {};
}
export async function adminAction(
  t: Tx,
  op: string,
  id: string,
  b: Record<string, string>,
  changed: string[],
) {
  if (op === "block") {
    const blocked = b.blocked === "on";
    await t.user.update({ where: { id }, data: { blocked } });
    if (blocked) await t.session.deleteMany({ where: { userId: id } });
  } else if (op === "broadcast") {
    const body = z.string().trim().min(2).max(800).parse(b.body);
    const recipients = await t.user.findMany({
      where: {
        blocked: false,
        ...(id
          ? { id }
          : {
              news: true,
              ...(b.audience === "buyers"
                ? {
                    orders: { some: { payment: { reference: { not: null } } } },
                  }
                : b.audience === "watch"
                  ? { watches: { some: {} } }
                  : {}),
            }),
      },
      select: { id: true },
    });
    check(recipients.length, "مخاطبی پیدا نشد");
    await t.notification.createMany({
      data: recipients.map((x) => ({ userId: x.id, body })),
    });
  } else if (op === "inventory") {
    const price = z.coerce
      .number()
      .int()
      .positive()
      .max(1000000000)
      .parse(b.price);
    const sale = b.sale
      ? z.coerce.number().int().positive().lt(price).parse(b.sale)
      : null;
    const p = await t.product.findUniqueOrThrow({
      where: { id },
      include: { variants: true },
    });
    check(
      String(p.price) === b.original && String(p.sale ?? "") === b.originalSale,
    );
    await t.product.update({
      where: { id, price: p.price, sale: p.sale },
      data: { price, sale },
    });
    for (const v of p.variants) {
      const stock = z.coerce
        .number()
        .int()
        .min(0)
        .max(1000000)
        .parse(str.parse(b["qty-" + v.id]));
      if (stock === Number(b["old-" + v.id])) continue;
      await t.productVariant.update({
        where: { id: v.id, stock: Number(b["old-" + v.id]) },
        data: { stock },
      });
      if (!v.stock && stock) changed.push(id);
    }
  } else if (op === "coupon") {
    const date = (s: string) =>
      s ? z.coerce.date().parse(s.length === 16 ? s + ":00+03:30" : s) : null;
    const starts = date(b.starts),
      ends = date(b.ends);
    check(!starts || !ends || starts < ends);
    const num = (s: string) =>
      s ? z.coerce.number().int().positive().parse(s) : null;
    const data = {
      percent: z.coerce.number().int().min(1).max(99).parse(b.percent),
      starts,
      ends,
      cap: num(b.cap),
      perPerson: num(b.perPerson),
      target: b.target || null,
      active: b.active !== "off",
      visible: b.visible === "on",
    };
    if (data.target)
      await t.user.findUniqueOrThrow({ where: { id: data.target } });
    await t.coupon.upsert({
      where: { id: str.parse(id) },
      create: { id, ...data },
      update: data,
    });
  } else if (op === "orderNote") {
    await t.order.update({
      where: { id },
      data: { memo: z.string().max(2000).parse(b.memo) },
    });
  } else if (op === "batchOrders") {
    const ids = z.array(str).min(1).max(100).parse(b.ids);
    for (const oid of ids) {
      const order = await t.order.findUniqueOrThrow({ where: { id: oid } });
      const from = states.indexOf(order.status),
        to = states.indexOf(b.status);
      check(
        (from === 0 && to === 5 && +order.createdAt <= Date.now() - 1200000) ||
          (from >= 1 && from <= 3 && to === from + 1),
      );
      await t.order.update({
        where: { id: oid, status: order.status },
        data: { status: b.status, events: { create: { status: b.status } } },
      });
    }
  } else if (op === "theme") {
    const custom = z
        .record(z.string(), z.string().regex(/^#[0-9a-f]{6}$/i))
        .parse(JSON.parse(b.tones || "{}")),
      structure = z
        .record(z.string(), z.string().regex(/^[0-2]$/))
        .parse(JSON.parse(b.structure || "{}"));
    check(
      Object.keys(custom).every((k) => Object.hasOwn(tones, k)) &&
        Object.entries(structure).every(
          ([k, n]) =>
            Object.hasOwn(structures, k) && +n < structures[k].length - 1,
        ),
    );
    const preset = b.preset || "classic";
    check(Object.hasOwn(looks, preset));
    const previous = await t.setting.findUnique({ where: { id: "theme" } });
    if (b.previous !== undefined) check(b.previous === (previous?.value || ""));
    if (previous) {
      const oldKey =
        "private.skin." + (JSON.parse(previous.value).preset || "classic");
      await t.setting.upsert({
        where: { id: oldKey },
        create: { id: oldKey, value: previous.value },
        update: { value: previous.value },
      });
    }
    const value = JSON.stringify({
      preset,
      tones: custom,
      structure,
      ...z
        .object({
          color: z.string().regex(/^#[0-9a-f]{6}$/i),
          font: z.enum(["Vazirmatn", "Tahoma", "Arial"]),
          radius: z.enum(["4", "14", "24"]),
          layout: z.enum(["compact", "classic", "wide"]),
          brand: str.max(60),
          tagline: z.string().max(130),
        })
        .parse(b),
    });
    const key = "private.skin." + preset;
    await t.setting.upsert({
      where: { id: key },
      create: { id: key, value },
      update: { value },
    });
    await t.setting.upsert({
      where: { id: "theme" },
      create: { id: "theme", value },
      update: { value },
    });
    return value;
  } else check(false);
}
