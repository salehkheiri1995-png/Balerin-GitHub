import { layout } from "./showcase";
import { coupons } from "./panel-service";
import { emailTemplate } from "./email-config";
import { template } from "./sms-events";
import { paymentOptions } from "./gateway";
import { loadSandbox } from "./sandbox-config";
import { effective } from "./offers";
import { db, identity } from "./lib";

export async function loadStore(
  uid?: string | null,
  page = "",
  route = "",
  query: Record<string, string> = {},
) {
  const needsCatalogStats = [
    "",
    "shop",
    "category",
    "collection",
    "product",
    "favorites",
    "compare",
  ].includes(page);
  const needsFullUser = page === "account" || Boolean(query.paid);
  const needsAuthFlags = !uid || page === "account" || page === "checkout";
  const needsGateways = page === "checkout";
  const needsAccountExtras = Boolean(uid) && page === "account";
  const needsShipping = ["cart", "checkout", "product", "shipping"].includes(page);
  const needsAllProductImages = Boolean(query.color);
  const needsProductDetails = page === "product" || page === "compare";

  const [
    products,
    focusedProductImages,
    focusedReviews,
    categories,
    user,
    shipping,
    settings,
    sales,
    content,
    purchases,
    managerSession,
    userCoupons,
    userTickets,
    mailSpec,
    smsSpec,
    gateways,
    payOrder,
    unverifiedFlag,
    sandbox,
  ] = await Promise.all([
    db.product.findMany({
      where: { active: true },
      select: {
        id: true,
        name: true,
        slug: true,
        brand: true,
        categoryId: true,
        price: true,
        sale: true,
        summary: true,
        features: true,
        fabric: needsProductDetails,
        length: needsProductDetails,
        weight: needsProductDetails,
        wash: needsProductDetails,
        sizeChart: needsProductDetails,
        description: needsProductDetails,
        views: true,
        active: true,
        restocked: true,
        createdAt: true,
        images: {
          orderBy: { position: "asc" },
          ...(needsAllProductImages
            ? {}
            : { take: needsCatalogStats ? 2 : 1 }),
        },
        variants: true,
        category: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    page === "product" && route
      ? db.productImage.findMany({
          where: { product: { slug: route, active: true } },
          orderBy: { position: "asc" },
        })
      : [],
    page === "product" && route
      ? db.productReview.findMany({
          where: { product: { slug: route, active: true }, approved: true },
          orderBy: { id: "desc" },
        })
      : [],
    db.category.findMany({ orderBy: { id: "asc" } }),
    uid
      ? db.user.findUnique({
          where: { id: uid },
          include: {
            cart: { include: { items: true } },
            addresses: { orderBy: [{ primary: "desc" }, { id: "desc" }] },
            likes: true,
            ...(needsFullUser
              ? {
                  notices: { orderBy: { createdAt: "desc" }, take: 40 },
                  reviews: {
                    include: {
                      product: { select: { name: true, slug: true } },
                    },
                  },
                  watches: {
                    include: {
                      variant: {
                        include: {
                          product: { select: { name: true, slug: true } },
                        },
                      },
                    },
                  },
                  orders: {
                    include: {
                      events: { orderBy: { createdAt: "asc" } },
                      items: true,
                      returns: true,
                      payment: { select: { reference: true } },
                    },
                    orderBy: { createdAt: "desc" },
                  },
                }
              : {}),
          },
        })
      : null,
    needsShipping
      ? db.shippingMethod.findMany({
          where: { active: true },
          orderBy: [{ sortOrder: "asc" }, { fee: "asc" }],
        })
      : [],
    db.setting.findMany({ where: { NOT: { id: { startsWith: "private." } } } }),
    needsCatalogStats
      ? db.orderItem.groupBy({
          by: ["variantId"],
          where: {
            order: {
              status: {
                in: ["پرداخت‌شده", "در حال آماده‌سازی", "ارسال‌شده", "تحویل‌شده"],
              },
              payment: { reference: { not: null } },
            },
          },
          _sum: { qty: true },
        })
      : [],
    db.content.findMany({
      where: { active: true },
      orderBy: [{ priority: "asc" }, { created: "asc" }],
    }),
    page === "product" && route
      ? db.orderItem.findMany({
          where: {
            variant: { product: { slug: route } },
            order: {
              payment: { reference: { not: null } },
              status: {
                in: ["پرداخت‌شده", "در حال آماده‌سازی", "ارسال‌شده", "تحویل‌شده"],
              },
            },
          },
          select: {
            variant: { select: { productId: true } },
            order: { select: { userId: true } },
          },
        })
      : [],
    identity(true),
    needsAccountExtras && uid ? coupons(uid) : [],
    needsAccountExtras && uid
      ? db.inbox.findMany({
          where: {
            contact: uid,
            OR: [
              { kind: { startsWith: "follow:" } },
              { kind: "ticket" },
              { kind: { startsWith: "reply:" } },
            ],
          },
          orderBy: { created: "desc" },
        })
      : [],
    needsAuthFlags ? emailTemplate("login") : null,
    needsAuthFlags ? template("login") : null,
    needsGateways ? paymentOptions() : [],
    uid && page === "pay" && route
      ? db.payment.findFirst({
          where: { authority: route, order: { userId: uid } },
          select: {
            amount: true,
            order: {
              select: {
                id: true,
                publicCode: true,
                recipient: true,
                total: true,
              },
            },
          },
        })
      : null,
    uid
      ? db.setting.findUnique({ where: { id: "private.unverified." + uid } })
      : null,
    loadSandbox(),
  ]);

  const buyers = new Map<string, Set<string>>();
  for (const x of purchases) {
    const id = x.variant.productId;
    const ids = buyers.get(id) || new Set<string>();
    ids.add(x.order.userId);
    buyers.set(id, ids);
  }
  const sold = new Map(sales.map((x) => [x.variantId, x._sum.qty || 0]));
  const counts = new Map(
    products.map((p) => [
      p.id,
      p.variants.reduce((s, v) => s + (sold.get(v.id) || 0), 0),
    ]),
  );
  const rank = (metric: typeof counts) =>
    new Map(
      [...new Set(metric.values())]
        .sort((a, b) => a - b)
        .map((value, i) => [value, i]),
    );
  const ranks = rank(counts);
  const visibleSlugs = new Set(products.map((p) => p.slug));
  const availableContent = content.filter((c) => {
    if (c.kind !== "collection" || !c.codes.trim()) return true;
    const codes = c.codes.trim().split(/\s+/);
    return (
      !codes.every((code) => code.startsWith("trial-balerin-100-")) ||
      codes.some((code) => visibleSlugs.has(code))
    );
  });
  const published = availableContent.filter((c) => {
    const now = Date.now();
    const current = (item: typeof c) =>
      (!item.starts || +item.starts <= now) && (!item.ends || +item.ends > now);
    return (
      current(c) &&
      (c.kind !== "banner" ||
        !c.link.startsWith("/collection/") ||
        availableContent.some(
          (x) =>
            x.kind === "collection" &&
            "/collection/" + x.id === c.link &&
            current(x),
        ))
    );
  });
  const display = Object.fromEntries(settings.map((s) => [s.id, s.value]));
  if (display.showcase)
    display.showcase = JSON.stringify(layout(display, published));

  type FullOrder = {
    id: string;
    userId: string;
    recipient: string;
    phone: string;
    province: string;
    city: string;
    postal: string;
    address: string;
    shipping: string;
    fee: number;
    discount: number;
    total: number;
    status: string;
    tracking: string;
    publicCode: string | null;
    couponCode: string | null;
    memo: string;
    createdAt: Date;
    events: { id: string; orderId: string; status: string; createdAt: Date }[];
    items: {
      id: string;
      orderId: string;
      variantId: string;
      name: string;
      price: number;
      qty: number;
    }[];
    returns: {
      id: string;
      orderId: string;
      reason: string;
      method: string;
      status: string;
      note: string;
      created: Date;
      updated: Date;
    }[];
    payment: { reference: string | null } | null;
  };
  type FullReview = {
    id: string;
    productId: string;
    userId: string;
    body: string;
    approved: boolean;
    question: boolean;
    answer: string;
    photo: string;
    rating: number | null;
    product: { name: string; slug: string };
  };
  type FullWatch = {
    id: string;
    variantId: string;
    userId: string;
    variant: {
      id: string;
      size: string;
      color: string;
      stock: number;
      product: { name: string; slug: string };
    };
  };
  type FullNotice = {
    id: string;
    userId: string;
    body: string;
    seen: boolean;
    createdAt: Date;
  };

  const userExtras = user as unknown as {
    notices?: FullNotice[];
    reviews?: FullReview[];
    watches?: FullWatch[];
    orders?: FullOrder[];
  };

  const accountMobile = user
    ? /^09\d{9}$/.test(user.phone)
      ? user.phone
      : user.alternate && /^09\d{9}$/.test(user.alternate)
        ? user.alternate
        : ""
    : "";
  const accountEmail = user
    ? user.phone.includes("@")
      ? user.phone
      : user.alternate && user.alternate.includes("@")
        ? user.alternate
        : ""
    : "";

  const normalizedUser = user
    ? {
        ...user,
        accountMobile,
        accountEmail,
        phoneVerified: Boolean(accountMobile) && !unverifiedFlag,
        notices: userExtras.notices || [],
        reviews: userExtras.reviews || [],
        watches: userExtras.watches || [],
        orders: (userExtras.orders || []).map(({ memo: _memo, ...o }) => o),
      }
    : null;

  return {
    manager: Boolean(managerSession?.adminId),
    sandbox,
    coupons: userCoupons,
    tickets: userTickets,
    mailLogin: mailSpec ? mailSpec.enabled : true,
    smsLogin: smsSpec ? smsSpec.enabled : true,
    gateways,
    payOrder: payOrder?.order || null,
    content: published,
    products: products.map((p) => {
      const isFocused = page === "product" && p.slug === route;
      const revs = isFocused ? focusedReviews : [];
      return {
        ...p,
        fabric: (p as { fabric?: string }).fabric || "",
        length: (p as { length?: string }).length || "",
        weight: (p as { weight?: string }).weight || "",
        wash: (p as { wash?: string }).wash || "",
        sizeChart: (p as { sizeChart?: string }).sizeChart || "",
        description: (p as { description?: string }).description || "",
        images: isFocused && focusedProductImages.length ? focusedProductImages : p.images,
        reviews: revs.map(({ userId: _uid, ...review }) => ({
          ...review,
          verified: buyers.get(p.id)?.has(_uid) ?? false,
        })),
        buyers: buyers.get(p.id)?.size || 0,
        sale: effective(p, content) < p.price ? effective(p, content) : null,
        units: counts.get(p.id) || 0,
        salesRank: ranks.get(counts.get(p.id)!) || 0,
      };
    }),
    categories,
    user: normalizedUser,
    shipping,
    settings: display as Record<string, string>,
  };
}
export type StoreData = Awaited<ReturnType<typeof loadStore>> & {
  page: string;
  route: string;
  query: Record<string, string>;
};
