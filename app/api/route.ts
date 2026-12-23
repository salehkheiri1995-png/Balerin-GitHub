import { usable, customerAction } from "../../panel-service";
import { identifier, normalizeDigits } from "../../identifier";
import { eventEmail, emailTemplate } from "../../email-config";
import { eventSms, template } from "../../sms-events";
import { notify } from "../../lib";
import {
  db,
  identity,
  guard,
  limit,
  login,
  dev,
  check,
  str,
  clientIp,
} from "../../lib";
import { loadPayment } from "../../payment-config";
import { selectGateway, settle } from "../../gateway";
import { effective } from "../../offers";
import {
  formatStreetAddress,
  isAddressComplete,
  resolveOrderPhone,
  shippingAllowedForAddress,
  shippingFeeFor,
} from "../../shipping-address";
import { quote } from "../../money";
import { publicTrack, requestReturn } from "../../services";
import { randomBytes, randomInt } from "crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
const phoneSchema = z.string().regex(/^09\d{9}$/);
const basket = z.record(str, z.number().int().min(1).max(50));
async function run(b: any) {
  const op = str.parse(b.op);
  await guard(op);
  if (op === "track") return publicTrack(str.parse(b.code));
  if (op === "article") {
    await db.content.updateMany({
      where: { id: str.parse(b.id), kind: "post", active: true },
      data: { views: { increment: 1 } },
    });
    return {};
  }
  if (op === "view") {
    await db.product.updateMany({
      where: { id: str.parse(b.id), active: true },
      data: { views: { increment: 1 } },
    });
    return {};
  }
  if (op === "logout") {
    await login();
    return {};
  }
  if (op === "otp" || op === "verify" || op === "customerLogin") {
    const phone = z
      .union([phoneSchema, z.string().email().max(180)])
      .parse(identifier(str.parse(b.phone)));
    if (op === "customerLogin") {
      await limit("password:" + phone, 6, 600);
      const password = z.string().min(1).max(72).parse(b.password);
      const u = await db.user.findUnique({
        where: { phone },
        select: { id: true, credential: true, blocked: true },
      });
      const ok = await bcrypt.compare(
        password,
        u?.credential?.digest ??
          "$2b$12$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy",
      );
      check(
        u?.credential && !u.blocked && ok && !bcrypt.truncates(password),
        "شناسه یا رمز درست نیست. می‌توانید با کد تأیید وارد شوید.",
      );
      await login(u.id);
      return {};
    }
    if (op === "otp") {
      const email = phone.includes("@");
      const mailSpec = email ? await emailTemplate("login") : undefined;
      const spec = email ? undefined : await template("login");
      check(!mailSpec || mailSpec.enabled, "ورود با ایمیل غیرفعال است.");
      check(!spec || spec.enabled, "ورود پیامکی غیرفعال است.");
      await limit(phone, 1, 60);
      await limit("hour" + phone, 5, 3600);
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
      const outcome = email
        ? await eventEmail(phone, "login", { code }, mailSpec)
        : await eventSms(phone, "login", { code }, spec);
      check(outcome.success, "ارسال کد ناموفق بود");
      return { code: dev && outcome.simulated ? code : undefined };
    }
    await limit("check" + phone, 6, 120);
    const otp = await db.otp.findUnique({ where: { phone } });
    check(
      otp &&
        otp.expires > new Date() &&
        (await bcrypt.compare(
          z
            .string()
            .regex(/^\d{6}$/)
            .parse(normalizeDigits(str.parse(b.code))),
          otp.hash,
        )),
      "کد اشتباه یا منقضی شده است",
    );
    const password =
      b.newPassword === undefined
        ? undefined
        : z.string().min(8).max(72).parse(b.newPassword);
    if (password)
      check(!bcrypt.truncates(password), "رمز بیش از حد طولانی است.");
    const digest = password ? await bcrypt.hash(password, 12) : undefined;
    const name = b.name ? z.string().trim().max(90).parse(b.name) : "";
    const user = await db.$transaction(async (t) => {
      await t.otp.delete({
        where: { phone, hash: otp.hash, expires: { gt: new Date() } },
      });
      const u = await t.user.upsert({
        where: { phone },
        create: { phone, name },
        update: {},
      });
      check(!u.blocked, "این حساب غیرفعال است");
      if (digest) {
        await t.customerPassword.upsert({
          where: { userId: u.id },
          create: { userId: u.id, digest },
          update: { digest },
        });
        await t.session.deleteMany({ where: { userId: u.id } });
      }
      return u;
    });
    await login(user.id);
    return {};
  }
  if (op === "newsletter" || op === "feedback") {
    await limit("inbox-ip:" + (await clientIp()), 10, 3600);
    await limit("messages" + str.parse(b.contact), 5, 3600);
    const contact =
      op === "newsletter"
        ? z
            .union([phoneSchema, z.string().email().max(200)])
            .parse(str.parse(b.contact).toLowerCase())
        : str.parse(b.contact);
    if (
      op === "feedback" ||
      !(await db.inbox.findFirst({ where: { kind: op, contact } }))
    )
      await db.inbox.create({
        data: {
          kind: op,
          contact,
          body: op === "feedback" ? str.parse(b.body) : "",
        },
      });
    return {};
  }
  const userId = (await identity())?.userId;
  check(userId, "ابتدا وارد شوید");
  if (
    [
      "ticket",
      "editAddress",
      "address",
      "remove",
      "followUp",
      "notices",
      "primaryAddress",
      "preferences",
      "contactCode",
      "confirmContact",
    ].includes(op)
  )
    return customerAction(op, userId, b);
  if (op === "return") return requestReturn(userId, b);
  if (op === "watch") {
    const variantId = str.parse(b.id);
    await db.productVariant.findFirstOrThrow({
      where: { id: variantId, stock: 0, product: { active: true } },
    });
    await db.watch.upsert({
      where: { variantId_userId: { variantId, userId } },
      create: { variantId, userId },
      update: {},
    });
    return {};
  }
  if (op === "mock") {
    const paymentConfig = await loadPayment();
    check(
      dev &&
        paymentConfig.simulate &&
        String(b.authority).startsWith("mock-"),
    );
    const authority = str.parse(b.authority);
    await db.payment.findFirstOrThrow({
      where: { authority, order: { userId } },
    });
    return { id: await settle(authority) };
  }
  if (op === "profile")
    await db.user.update({
      where: { id: userId },
      data: { name: str.parse(b.name) },
    });
  else if (op === "review") {
    await limit("review:" + userId, 10, 3600);
    const productId = str.parse(b.id);
    await db.product.findFirstOrThrow({
      where: { id: productId, active: true },
      select: { id: true },
    });
    await db.productReview.create({
      data: {
        userId,
        productId,
        photo: z
          .string()
          .regex(/^(|\/media\/[a-f0-9-]{36}\.webp)$/)
          .default("")
          .parse(b.photo),
        question: b.question === "on",
        rating:
          b.question === "on"
            ? null
            : z.coerce.number().int().min(1).max(5).parse(b.rating),
        body: z.string().trim().min(2).max(1000).parse(b.body),
      },
    });
  } else if (op === "like") {
    const productId = str.parse(b.id);
    if (z.boolean().parse(b.on))
      await db.wishlist.upsert({
        where: { userId_productId: { userId, productId } },
        create: { userId, productId },
        update: {},
      });
    else await db.wishlist.deleteMany({ where: { userId, productId } });
  } else if (op === "cart" || op === "checkout") {
    const cart = basket.parse(b.cart),
      ids = Object.keys(cart);
    check(ids.length <= 50);
    if (op === "cart") {
      const validIds = ids.length
        ? (
            await db.productVariant.findMany({
              where: { id: { in: ids }, product: { active: true } },
              select: { id: true },
            })
          ).map((v) => v.id)
        : [];
      const c = await db.cart.upsert({
        where: { userId },
        create: { userId },
        update: { touched: new Date() },
      });
      await db.$transaction([
        db.cartItem.deleteMany({ where: { cartId: c.id } }),
        ...(validIds.length
          ? [
              db.cartItem.createMany({
                data: validIds.map((variantId) => ({
                  cartId: c.id,
                  variantId,
                  qty: cart[variantId],
                })),
              }),
            ]
          : []),
      ]);
      return {};
    }
    const gateway = await selectGateway(b.gateway);
    await limit("order" + userId, 10, 600);
    const order = await db.$transaction(
      async (t) => {
        const user = await t.user.findUniqueOrThrow({
          where: { id: userId },
          select: { phone: true, alternate: true, blocked: true },
        });
        check(!user.blocked, "این حساب غیرفعال است");
        const address = await t.address.findFirstOrThrow({
          where: { userId, id: str.parse(b.address) },
        });
        check(
          isAddressComplete(address),
          "اطلاعات نشانی ناقص است. لطفاً نام گیرنده، موبایل، استان، شهر، نشانی و کد پستی ۱۰ رقمی را تکمیل کنید.",
        );
        const orderPhone = resolveOrderPhone({
          explicitPhone: typeof b.phone === "string" ? b.phone : undefined,
          addressPhone: address.phone,
          userPhone: user.phone,
          userAlternate: user.alternate,
        });
        const shipping = await t.shippingMethod.findUniqueOrThrow({
          where: { id: str.parse(b.shipping) },
        });
        check(shipping.active, "این روش ارسال در حال حاضر غیرفعال است");
        check(
          shippingAllowedForAddress(shipping, address),
          "این روش ارسال برای استان یا شهر انتخاب‌شده فعال نیست",
        );
        const couponCode =
          typeof b.coupon === "string" ? b.coupon.trim() : "";
        const coupon = couponCode
          ? await t.coupon.findUnique({ where: { id: str.parse(couponCode) } })
          : null;
        check(
          !couponCode || (coupon && (await usable(t, coupon, userId))),
          "کد تخفیف معتبر نیست",
        );
        const vs = await t.productVariant.findMany({
          where: { id: { in: ids }, product: { active: true } },
          include: { product: true },
        });
        check(vs.length && vs.length === ids.length);
        const cutoff = new Date(Date.now() - 20 * 60000);
        const reserved = await t.orderItem.findMany({
          where: {
            variantId: { in: ids },
            order: { status: "در انتظار پرداخت", createdAt: { gt: cutoff } },
          },
        });
        const offers = await t.content.findMany({
          where: { kind: "campaign", active: true },
        });
        const threshold = Number(
          (await t.setting.findUnique({ where: { id: "free" } }))?.value,
        );
        const items = vs.map((v) => {
          const qty = cart[v.id];
          check(
            qty <=
              v.stock -
                reserved
                  .filter((i) => i.variantId === v.id)
                  .reduce((s, i) => s + i.qty, 0),
            "موجودی کافی نیست",
          );
          return {
            qty,
            variantId: v.id,
            name: [v.product.name, v.color, v.size].join(" • "),
            price: effective(v.product, offers),
          };
        });
        const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0);
        const totals = quote(
          subtotal,
          shippingFeeFor(subtotal, shipping, threshold),
          coupon?.percent || 0,
        );
        if (b.total !== undefined)
          check(
            b.total === totals.total,
            "مبلغ تغییر کرده است. صفحه را تازه کنید",
          );
        check(totals.total > 0 && totals.total <= 2000000000);
        const addressText = formatStreetAddress(address) || address.detail;
        return t.order.create({
          data: {
            userId,
            recipient: address.recipient,
            phone: orderPhone,
            province: address.province,
            city: address.city,
            postal: address.postal,
            couponCode: coupon?.id,
            events: { create: { status: "در انتظار پرداخت" } },
            publicCode: randomBytes(12).toString("hex"),
            address: addressText,
            shipping: shipping.id,
            ...totals,
            items: { create: items },
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
    const { authority, url } = await gateway
      .start(order.total, order.id)
      .catch(async () => {
        await db.order.update({
          where: { id: order.id, status: "در انتظار پرداخت" },
          data: { status: "لغوشده", events: { create: { status: "لغوشده" } } },
        });
        throw Error(
          "اتصال به درگاه انجام نشد. دوباره تلاش کنید یا درگاه دیگری انتخاب کنید.",
        );
      });
    await db.payment.create({
      data: { authority, amount: order.total, orderId: order.id },
    });
    await notify(order.id, "order").catch(() =>
      console.error("Order registration notification failed"),
    );
    return { url };
  } else if (op === "coupon") {
    const code = str.parse(b.id).trim();
    const c = await db.coupon.findUnique({
      where: { id: code },
    });
    check(c, "کد تخفیف معتبر نیست");
    check(await usable(db, c, userId), "کد منقضی شده یا قابل استفاده نیست");
    return { id: c.id, percent: c.percent };
  } else check(false);
  return {};
}
export async function POST(req: Request) {
  try {
    return Response.json(await run(await req.json()));
  } catch (e) {
    return Response.json(
      {
        error:
          e instanceof Error && /^[آ-ی]/.test(e.message)
            ? e.message
            : "عملیات انجام نشد. اطلاعات را بررسی کنید.",
      },
      { status: 400 },
    );
  }
}
