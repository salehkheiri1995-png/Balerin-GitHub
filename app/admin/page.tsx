import Link from "next/link";
import dynamic from "next/dynamic";
import { Overview, Sidebar } from "./overview";
import { Store, Bell, Search, ChevronDown } from "lucide-react";
import { redirect } from "next/navigation";
import { mailPanel, emailTemplate } from "../../email-config";
import { events } from "../../sms-templates";
import { template } from "../../sms-events";
import { smsPanel } from "../../sms-config";
import { adminPayment } from "../../payment-config";
import { loadSandbox } from "../../sandbox-config";
import { providerName, paymentOptions } from "../../gateway";
import { db, identity } from "../../lib";
import { states, fa } from "../../money";
import Form from "./form";
import { layout } from "../../showcase";

const Orders = dynamic(() => import("./commerce").then((m) => m.Orders));
const Studio = dynamic(() => import("./studio").then((m) => m.Studio));
const ProductEditor = dynamic(() => import("./product-editor"));
const BulkAndExcelManager = dynamic(() =>
  import("./catalog-hub").then((m) => m.BulkAndExcelManager),
);
const CategoryManager = dynamic(() =>
  import("./catalog-hub").then((m) => m.CategoryManager),
);
const ProductCatalog = dynamic(() =>
  import("./catalog-hub").then((m) => m.ProductCatalog),
);
const QuickInventory = dynamic(() =>
  import("./catalog-hub").then((m) => m.QuickInventory),
);
const ReviewsManager = dynamic(() =>
  import("./catalog-hub").then((m) => m.ReviewsManager),
);
const WatchlistManager = dynamic(() =>
  import("./catalog-hub").then((m) => m.WatchlistManager),
);
const AlertCenter = dynamic(() =>
  import("./ops-hub").then((m) => m.AlertCenter),
);
const MessagesManager = dynamic(() =>
  import("./ops-hub").then((m) => m.MessagesManager),
);
const PaymentsLedger = dynamic(() =>
  import("./ops-hub").then((m) => m.PaymentsLedger),
);
const ReturnsManager = dynamic(() =>
  import("./ops-hub").then((m) => m.ReturnsManager),
);
const TicketsManager = dynamic(() =>
  import("./ops-hub").then((m) => m.TicketsManager),
);
const AbandonedCartsManager = dynamic(() =>
  import("./growth-hub").then((m) => m.AbandonedCartsManager),
);
const CampaignsManager = dynamic(() =>
  import("./growth-hub").then((m) => m.CampaignsManager),
);
const CouponsManager = dynamic(() =>
  import("./growth-hub").then((m) => m.CouponsManager),
);
const CustomerProfileView = dynamic(() =>
  import("./growth-hub").then((m) => m.CustomerProfileView),
);
const CustomersManager = dynamic(() =>
  import("./growth-hub").then((m) => m.CustomersManager),
);
const NewsletterManager = dynamic(() =>
  import("./growth-hub").then((m) => m.NewsletterManager),
);
const BannersManager = dynamic(() =>
  import("./content-hub").then((m) => m.BannersManager),
);
const CollectionsManager = dynamic(() =>
  import("./content-hub").then((m) => m.CollectionsManager),
);
const JournalManager = dynamic(() =>
  import("./content-hub").then((m) => m.JournalManager),
);
const AuditLogHub = dynamic(() =>
  import("./reports-hub").then((m) => m.AuditLogHub),
);
const DispatchLogHub = dynamic(() =>
  import("./reports-hub").then((m) => m.DispatchLogHub),
);
const ProductReportHub = dynamic(() =>
  import("./reports-hub").then((m) => m.ProductReportHub),
);
const SalesReportHub = dynamic(() =>
  import("./reports-hub").then((m) => m.SalesReportHub),
);
const GeneralSettingsHub = dynamic(() =>
  import("./settings-hub").then((m) => m.GeneralSettingsHub),
);
const ManagersHub = dynamic(() =>
  import("./settings-hub").then((m) => m.ManagersHub),
);
const ShippingManager = dynamic(() =>
  import("./settings-hub").then((m) => m.ShippingManager),
);
const MailPanel = dynamic(() => import("./mail-panel"));
const SmsEditor = dynamic(() => import("./sms-editor"));
const SmsPanel = dynamic(() => import("./sms-panel"));
const GatewayPanel = dynamic(() => import("./gateway-panel"));
const HomeEditor = dynamic(() => import("./home-editor"));
const Interior = dynamic(() => import("./interior"));
const Showcase = dynamic(() => import("./showcase"));
const tabs = [
  "داشبورد",
  "سفارش‌ها",
  "نظرات",
  "محصولات",
  "دسته‌بندی",
  "مشتریان",
  "تخفیف",
  "ارسال",
  "تنظیمات",
  "پرداخت‌ها",
  "پیامک",
  "فعالیت مدیران",
  "دسترسی‌ها",
  "بنرها",
  "کالکشن‌ها",
  "مجله",
  "کمپین‌ها",
  "گزارش کالا",
  "سبدهای رهاشده",
  "پیام‌ها",
  "خبرنامه",
  "درخواست موجودی",
  "مرجوعی‌ها",
  "اکسل و ویرایش گروهی",
  "نمودار فروش",
  "تنظیمات درگاه پرداخت",
  "تنظیمات پنل پیامک",
  "تنظیمات ایمیل",
  "گزارش ایمیل‌ها",
  "تیکت‌های پشتیبانی",
  "موجودی و قیمت سریع",
  "ظاهر و پوسته",
  "مرکز اعلان‌ها",
  "ویترین صفحه اصلی",
  "مدیریت صفحه اصلی",
  "صفحات داخلی",
];
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{
    focus?: string;
    cat?: string;
    publication?: string;
    stage?: string;
    low?: string;
    pending?: string;
    new?: string;
    saved?: string;
    tab?: string;
    q?: string;
    n?: string;
  }>;
}) {
  const a = (await identity(true))?.admin;
  if (!a) {
    const requested = (await searchParams).tab;
    redirect(
      "/account?manage=1" +
        (requested && /^\d+$/.test(requested) ? "&tab=" + requested : ""),
    );
  }
  const {
    focus,
    cat,
    publication,
    stage,
    low,
    pending,
    new: create,
    saved,
    tab,
    q = "",
    n,
  } = await searchParams;
  const allowed = tabs.map((t, i) =>
    (a.role === "SUPPORT" && i > 2 && i !== 29) ||
    ([12, 25, 26, 27, 28].includes(i) && a.role !== "SUPER_ADMIN")
      ? ""
      : t,
  );
  const i = allowed[Number(tab)] ? Number(tab) : 0;
  const needsCats = [3, 4, 13, 34].includes(i);
  const [tickets, reviews, processing, cats] = await Promise.all([
    db.inbox.count({ where: { kind: "ticket", done: false } }),
    db.productReview.count({ where: { approved: false } }),
    db.order.count({ where: { status: { in: states.slice(1, 3) } } }),
    needsCats ? db.category.findMany() : Promise.resolve([]),
  ]);
  const productSummaries = async () => {
    const list = await db.product.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        brand: true,
        price: true,
        sale: true,
        active: true,
        categoryId: true,
        category: { select: { name: true } },
        images: { orderBy: { position: "asc" }, take: 1, select: { url: true } },
        variants: { select: { id: true, size: true, color: true, stock: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return list.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      brand: p.brand,
      price: p.price,
      sale: p.sale,
      active: p.active,
      categoryId: p.categoryId,
      categoryName: p.category.name,
      image: p.images[0]?.url || "/brand.webp",
      variants: p.variants,
    }));
  };
  const rows: {
    title: string;
    preview?: React.ReactNode;
    body: React.ReactNode;
  }[] = [];
  const date = (d: Date) => d.toLocaleString("fa-IR");
  let top: React.ReactNode;
  if (i === 0) top = <Overview support={a.role === "SUPPORT"} />;
  if (i === 1)
    top = (
      <Orders
        focus={focus}
        allowBatch={a.role !== "SUPPORT"}
        initial={stage || ""}
        search={q}
        orders={(
          await db.order.findMany({
            where: focus ? { id: focus } : undefined,
            orderBy: { createdAt: "desc" },
            take: 300,
            include: {
              items: true,
              user: true,
              payment: true,
              events: { orderBy: { createdAt: "asc" } },
            },
          })
        ).map(({ user, payment, ...o }) => ({
          ...o,
          buyer: [user.name, user.phone].join(" "),
          provider: payment ? providerName(payment.authority) : "بدون درگاه",
          payment: payment ? { reference: payment.reference } : null,
        }))}
      />
    );
  if (i === 30) top = <QuickInventory items={await productSummaries()} />;
  if (i === 31) {
    const [skins, themeSetting, sampleProduct] = await Promise.all([
      db.setting.findMany({ where: { id: { startsWith: "private.skin." } } }),
      db.setting.findUnique({ where: { id: "theme" } }),
      db.product.findFirst({ where: { active: true }, select: { slug: true } }),
    ]);
    top = (
      <Studio
        library={Object.fromEntries(
          skins.map((x) => [x.id.slice("private.skin.".length), x.value]),
        )}
        value={themeSetting?.value || ""}
        example={sampleProduct?.slug}
      />
    );
  }
  if (i === 34) {
    const [prefs, links, goods] = await Promise.all([
      db.setting.findMany({ where: { id: { in: ["homepage", "eta"] } } }),
      db.content.findMany({
        where: {
          kind: { in: ["collection", "campaign", "post"] },
          active: true,
        },
      }),
      db.product.findMany({
        where: { active: true },
        select: {
          name: true,
          slug: true,
          categoryId: true,
          images: { orderBy: { position: "asc" }, take: 1, select: { url: true } },
        },
      }),
    ]);
    top = (
      <HomeEditor
        settings={Object.fromEntries(prefs.map((x) => [x.id, x.value]))}
        options={[
          ...cats.map((x) => ({
            title: x.name,
            value: "/category/" + x.id,
            image: goods.find((g) => g.categoryId === x.id)?.images[0]?.url,
          })),
          ...links.map((x) => ({
            title: x.title,
            value: (x.kind === "post" ? "/blog/" : "/collection/") + x.id,
            image: x.image,
          })),
          ...goods.map((x) => ({
            title: x.name,
            value: "/product/" + x.slug,
            image: x.images[0]?.url,
          })),
        ]}
      />
    );
  }
  if (i === 35) top = <Interior kind={stage || "product"} focus={focus} />;
  if (i === 33) {
    const [cards, s] = await Promise.all([
      db.content.findMany({
        where: { kind: { in: ["collection", "banner", "campaign"] } },
        orderBy: [{ priority: "asc" }, { created: "asc" }],
      }),
      db.setting.findMany({
        where: { id: { in: ["sections", "showcase"] } },
      }),
    ]);
    top = (
      <Showcase
        initial={layout(
          Object.fromEntries(s.map((x) => [x.id, x.value])),
          cards,
        )}
        cards={cards}
        now={Date.now()}
      />
    );
  }
  if (i === 32) {
    const [waiting, stock, requests, feedback] = await Promise.all([
      db.order.count({ where: { status: states[0] } }),
      db.productVariant.count({ where: { stock: { lte: 3 } } }),
      db.returnCase.count({ where: { status: "ثبت شده" } }),
      db.inbox.count({ where: { kind: "feedback", done: false } }),
    ]);
    top = (
      <AlertCenter
        tiles={[
          { key: "orders", label: "سفارش در انتظار پرداخت", count: waiting, tab: 1, tone: "warn" },
          { key: "returns", label: "درخواست مرجوعی", count: requests, tab: 22, tone: "danger" },
          { key: "stock", label: "تنوع کم‌موجود", count: stock, tab: 30, tone: "warn" },
          { key: "tickets", label: "تیکت پشتیبانی باز", count: tickets, tab: 29, tone: "danger" },
          { key: "feedback", label: "پیام بررسی‌نشده", count: feedback, tab: 19, tone: "info" },
          { key: "reviews", label: "نظر در انتظار تأیید", count: reviews, tab: 2, tone: "info" },
        ]}
      />
    );
  }
  if (i === 2) {
    const revList = await db.productReview.findMany({
      include: {
        product: {
          include: { images: { orderBy: { position: "asc" }, take: 1 } },
        },
      },
      orderBy: [{ approved: "asc" }, { id: "desc" }],
    });
    top = (
      <ReviewsManager
        initialPending={Boolean(pending)}
        items={revList.map((r) => ({
          id: r.id,
          productId: r.productId,
          productName: r.product.name,
          productSlug: r.product.slug,
          productImage: r.product.images[0]?.url || "/brand.webp",
          question: r.question,
          rating: r.rating,
          body: r.body,
          photo: r.photo,
          answer: r.answer,
          approved: r.approved,
        }))}
      />
    );
  }
  if (i === 3 && (focus || create)) {
    const p = focus
      ? await db.product.findUnique({
          where: { id: focus },
          include: {
            images: { orderBy: { position: "asc" } },
            variants: true,
          },
        })
      : undefined;
    top =
      !focus || p ? (
        <ProductEditor
          product={p || undefined}
          categories={cats.map((c) => ({
            id: c.id,
            name: c.name,
            parentId: c.parentId,
          }))}
        />
      ) : (
        <div className="pcard">
          <div className="phead">
            <h3>محصول پیدا نشد</h3>
            <Link href="/admin?tab=3" prefetch={false}>
              فهرست محصولات ←
            </Link>
          </div>
          <p>این کالا پیدا نشد یا حذف شده است.</p>
        </div>
      );
  } else if (i === 3) {
    const [trial, paused, items] = await Promise.all([
      a.role === "SUPER_ADMIN"
        ? db.content.findUnique({ where: { id: "trial-balerin-100" } })
        : Promise.resolve(null),
      a.role === "SUPER_ADMIN"
        ? db.setting.findUnique({ where: { id: "private.trialHidden" } })
        : Promise.resolve(null),
      productSummaries(),
    ]);
    const showDeleteTrial =
      Boolean(trial && paused) &&
      (await db.setting.findUnique({
        where: { id: "private.balerin.catalog.v1" },
      }))?.value === "installed";
    top = (
      <>
        {trial && (
          <div className="pcard">
            <h3>کالاهای آزمایشی بالرین</h3>
            <p>
              این گروه برای تست فروشگاه است. با مخفی کردن، کالکشن آزمایشی و
              کالاهای آن از فروشگاه کنار می‌روند و سوابق و محصولات اصلی باقی
              می‌مانند.
            </p>
            {trial.active && (
              <a href="/collection/trial-balerin-100" target="_blank">
                دیدن مجموعه ↗
              </a>
            )}
            <Form
              op="trialVisibility"
              label={
                paused ? "بازگرداندن نمونه‌های قبلی" : "مخفی کردن نمونه‌ها"
              }
            >
              <input
                type="hidden"
                name="mode"
                value={paused ? "restore" : "hide"}
              />
            </Form>
            {showDeleteTrial && (
              <details>
                <summary>حذف دائمی ۱۰۰ نمونه</summary>
                <p>۶ کالکشن وابسته هم حذف می‌شوند. اگر نمونه‌ای سفارش، سبد، نظر، علاقه‌مندی یا درخواست موجودی داشته باشد عملیات لغو می‌شود. پیش از حذف پشتیبان بگیرید.</p>
                <Form op="trialVisibility" label="حذف دائمی گروه نمونه">
                  <input type="hidden" name="mode" value="delete" />
                  <label>برای تأیید عبارت «حذف 100» را وارد کنید
                    <input name="confirmation" required pattern="حذف 100" autoComplete="off" />
                  </label>
                </Form>
              </details>
            )}
          </div>
        )}
        <ProductCatalog
          items={items}
          categories={cats.map((c) => ({
            id: c.id,
            name: c.name,
            parentId: c.parentId,
          }))}
          initialCat={cat || ""}
          initialPub={publication || ""}
          initialLow={Boolean(low)}
        />
      </>
    );
  }
  if (i === 4) {
    const counts = await db.product.groupBy({
      by: ["categoryId"],
      _count: { id: true },
    });
    const countMap = new Map(counts.map((x) => [x.categoryId, x._count.id]));
    top = (
      <CategoryManager
        categories={cats.map((c) => ({
          id: c.id,
          name: c.name,
          parentId: c.parentId,
          productCount: countMap.get(c.id) || 0,
        }))}
      />
    );
  }
  if (i === 5) {
    const list = await db.user.findMany({
      where: focus ? { id: focus } : undefined,
      orderBy: { createdAt: "desc" },
      include: {
        orders: { include: { payment: true }, orderBy: { createdAt: "desc" } },
        addresses: { orderBy: [{ primary: "desc" }, { id: "desc" }] },
      },
    });
    if (focus) {
      const u = list[0];
      if (u) {
        const paid = u.orders.filter((o) => o.payment?.reference);
        top = (
          <CustomerProfileView
            customer={{
              id: u.id,
              name: u.name,
              phone: u.phone,
              alternate: u.alternate || "",
              blocked: u.blocked,
              joined: date(u.createdAt),
              orderCount: u.orders.length,
              paidCount: paid.length,
              totalSpent: paid.reduce((n, o) => n + o.total, 0),
              orders: u.orders.map((o) => ({
                id: o.id,
                code: o.publicCode || o.id,
                date: date(o.createdAt),
                total: o.total,
                status: o.status,
                paid: Boolean(o.payment?.reference),
              })),
              addresses: u.addresses.map((x) => ({
                id: x.id,
                detail: x.detail,
                primary: x.primary,
              })),
            }}
          />
        );
      } else {
        top = (
          <div className="pcard">
            <div className="phead">
              <h3>مشتری پیدا نشد</h3>
              <a href="?tab=5">فهرست مشتریان ←</a>
            </div>
          </div>
        );
      }
    } else {
      top = (
        <CustomersManager
          customers={list.map((u) => {
            const paid = u.orders.filter((o) => o.payment?.reference);
            return {
              id: u.id,
              name: u.name,
              phone: u.phone,
              alternate: u.alternate || "",
              blocked: u.blocked,
              joined: date(u.createdAt),
              orderCount: u.orders.length,
              paidCount: paid.length,
              totalSpent: paid.reduce((n, o) => n + o.total, 0),
            };
          })}
        />
      );
    }
  }
  if (i === 6) {
    const [users, couponList] = await Promise.all([
      db.user.findMany({ select: { id: true, phone: true } }),
      db.coupon.findMany(),
    ]);
    const tehranIso = (d?: Date | null) =>
      d ? new Date(+d + 12600000).toISOString().slice(0, 16) : "";
    const now = new Date();
    top = (
      <CouponsManager
        users={users}
        coupons={couponList.map((c) => ({
          id: c.id,
          percent: c.percent,
          starts: tehranIso(c.starts),
          ends: tehranIso(c.ends),
          cap: c.cap,
          perPerson: c.perPerson,
          target: c.target,
          active: c.active,
          visible: c.visible,
          expired: Boolean(c.ends && c.ends <= now),
        }))}
      />
    );
  }
  if (i === 7) {
    const [methods, freeSetting, usage] = await Promise.all([
      db.shippingMethod.findMany({
        orderBy: [{ sortOrder: "asc" }, { fee: "asc" }],
      }),
      db.setting.findUnique({ where: { id: "free" } }),
      db.order.groupBy({ by: ["shipping"], _count: { id: true } }),
    ]);
    const usageMap = new Map(usage.map((u) => [u.shipping, u._count.id]));
    top = (
      <ShippingManager
        freeThreshold={Number(freeSetting?.value || 0)}
        methods={methods.map((s) => ({
          id: s.id,
          fee: s.fee,
          eta: s.eta,
          description: s.description,
          cities: s.cities,
          active: s.active,
          freeEligible: s.freeEligible,
          freeOver: s.freeOver,
          sortOrder: s.sortOrder,
          ordersCount: usageMap.get(s.id) || 0,
        }))}
      />
    );
  }
  if (i === 8) {
    const keys = [
      "free",
      "eta",
      "address",
      "postal",
      "hours",
      "social",
      "image_about",
      "image_guide",
      "image_contact",
      "image_faq",
      "image_shipping",
      "contact",
      "about",
      "guide",
      "faq",
      "shipping",
      "banner",
      "terms",
      "privacy",
      "returns",
    ];
    const [found, sandbox] = await Promise.all([
      db.setting.findMany({ where: { id: { in: keys } } }),
      loadSandbox(),
    ]);
    top = (
      <GeneralSettingsHub
        values={Object.fromEntries(found.map((x) => [x.id, x.value]))}
        sandbox={sandbox}
        canSandbox={a.role === "SUPER_ADMIN"}
        allowedTabs={allowed
          .map((t, idx) => (t ? idx : -1))
          .filter((idx) => idx >= 0)}
      />
    );
  }
  if (i === 9) {
    const [gateways, pays] = await Promise.all([
      paymentOptions(),
      db.payment.findMany({
        orderBy: { createdAt: "desc" },
        take: 500,
        include: { order: { select: { publicCode: true } } },
      }),
    ]);
    top = (
      <PaymentsLedger
        activeGateways={gateways.map((x) => x.label)}
        canConfigure={a.role === "SUPER_ADMIN"}
        payments={pays.map((p) => ({
          id: p.authority,
          orderId: p.orderId,
          orderCode: p.order.publicCode || p.orderId,
          provider: providerName(p.authority),
          amount: p.amount,
          reference: p.reference,
          date: date(p.createdAt),
        }))}
      />
    );
  }
  if (i === 10 || i === 28) {
    const logs = await db.smsLog.findMany({
      where:
        i === 28
          ? { phone: { contains: "@" } }
          : { NOT: { phone: { contains: "@" } } },
      orderBy: { createdAt: "desc" },
      take: 500,
    });
    top = (
      <DispatchLogHub
        channel={i === 28 ? "email" : "sms"}
        canConfigure={a.role === "SUPER_ADMIN"}
        logs={logs.map((s) => ({
          id: s.id,
          recipient: s.phone,
          kind: s.kind,
          success: s.success,
          date: date(s.createdAt),
        }))}
      />
    );
  }
  if (i === 11) {
    const auditLogs = await db.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 500,
    });
    const todayStr = new Date().toLocaleDateString("fa-IR", {
      timeZone: "Asia/Tehran",
    });
    top = (
      <AuditLogHub
        logs={auditLogs.map((l) => ({
          id: l.id,
          actor: l.actor,
          action: l.action,
          target: l.target,
          date: date(l.createdAt),
          today:
            l.createdAt.toLocaleDateString("fa-IR", {
              timeZone: "Asia/Tehran",
            }) === todayStr,
        }))}
      />
    );
  }
  if (i === 12) {
    const managers = await db.adminUser.findMany({
      orderBy: { login: "asc" },
    });
    top = (
      <ManagersHub
        currentLogin={a.login}
        managers={managers.map((m) => ({
          id: m.id,
          login: m.login,
          role: m.role,
        }))}
      />
    );
  }
  if (i === 16) {
    const [campList, prods] = await Promise.all([
      db.content.findMany({
        where: { kind: "campaign" },
        orderBy: { created: "desc" },
      }),
      db.product.findMany({
        include: { images: { orderBy: { position: "asc" }, take: 1 } },
        orderBy: { createdAt: "desc" },
      }),
    ]);
    const tehranIso = (d?: Date | null) =>
      d ? new Date(+d + 12600000).toISOString().slice(0, 16) : "";
    top = (
      <CampaignsManager
        initialCreate={Boolean(create)}
        initialFocus={focus || ""}
        products={prods.map((p) => ({
          slug: p.slug,
          name: p.name,
          image: p.images[0]?.url || "/brand.webp",
        }))}
        campaigns={campList.map((c) => ({
          id: c.id,
          title: c.title,
          body: c.body,
          image: c.image,
          mobile: c.mobile,
          codes: c.codes,
          percent: c.percent,
          priority: c.priority,
          starts: tehranIso(c.starts),
          ends: tehranIso(c.ends),
          active: c.active,
        }))}
      />
    );
  }
  if (i >= 13 && i <= 15) {
    const kind = ["banner", "collection", "post"][i - 13];
    const [list, availableProds, collections] = await Promise.all([
      db.content.findMany({
        where: { kind },
        orderBy: [{ priority: "asc" }, { created: "desc" }],
      }),
      i === 15
        ? Promise.resolve([])
        : db.product.findMany({
            include: { images: { orderBy: { position: "asc" }, take: 1 } },
            orderBy: { createdAt: "desc" },
          }),
      i === 13
        ? db.content.findMany({
            where: { kind: "collection" },
            select: { id: true, title: true },
          })
        : Promise.resolve([]),
    ]);
    const tehranIso = (d?: Date | null) =>
      d ? new Date(+d + 12600000).toISOString().slice(0, 16) : "";
    const mapped = list.map((x) => ({
      id: x.id,
      title: x.title,
      body: x.body,
      image: x.image,
      mobile: x.mobile,
      link: x.link,
      topic: x.topic,
      codes: x.codes,
      priority: x.priority,
      starts: tehranIso(x.starts),
      ends: tehranIso(x.ends),
      active: x.active,
    }));
    const prodOpts = availableProds.map((p) => ({
      slug: p.slug,
      name: p.name,
      image: p.images[0]?.url || "/brand.webp",
    }));
    if (i === 13)
      top = (
        <BannersManager
          items={mapped}
          collections={collections}
          categories={cats.map((c) => ({ id: c.id, name: c.name }))}
          products={prodOpts}
          initialCreate={Boolean(create)}
          initialFocus={focus || ""}
        />
      );
    else if (i === 14)
      top = (
        <CollectionsManager
          items={mapped}
          products={prodOpts}
          initialCreate={Boolean(create)}
          initialFocus={focus || ""}
        />
      );
    else
      top = (
        <JournalManager
          items={mapped}
          initialCreate={Boolean(create)}
          initialFocus={focus || ""}
        />
      );
  }
  if (i === 17) {
    const ps = await db.product.findMany({
      include: {
        category: { select: { name: true } },
        images: { orderBy: { position: "asc" }, take: 1 },
        variants: {
          include: {
            items: {
              where: {
                order: {
                  payment: { reference: { not: null } },
                  status: { in: states.slice(1, 5) },
                },
              },
            },
          },
        },
      },
    });
    top = (
      <ProductReportHub
        items={ps.map((p) => {
          const allItems = p.variants.flatMap((v) => v.items);
          return {
            id: p.id,
            name: p.name,
            slug: p.slug,
            image: p.images[0]?.url || "/brand.webp",
            category: p.category.name,
            price: p.price,
            sale: p.sale,
            views: p.views,
            units: allItems.reduce((n, x) => n + x.qty, 0),
            revenue: allItems.reduce((n, x) => n + x.qty * x.price, 0),
            stock: p.variants.reduce((n, v) => n + v.stock, 0),
            active: p.active,
          };
        })}
      />
    );
  }
  if (i === 18) {
    const abandoned = await db.cart.findMany({
      where: {
        touched: { lt: new Date(Date.now() - 86400000) },
        items: { some: {} },
      },
      include: {
        user: true,
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: {
                    images: { orderBy: { position: "asc" }, take: 1 },
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { touched: "desc" },
    });
    top = (
      <AbandonedCartsManager
        carts={abandoned.map((c) => {
          const items = c.items.map((x) => {
            const unitPrice =
              x.variant.product.sale ?? x.variant.product.price;
            return {
              variantId: x.variantId,
              productName: x.variant.product.name,
              productSlug: x.variant.product.slug,
              image: x.variant.product.images[0]?.url || "/brand.webp",
              size: x.variant.size,
              color: x.variant.color,
              qty: x.qty,
              unitPrice,
            };
          });
          return {
            id: c.id,
            userId: c.userId,
            userPhone: c.user.phone,
            userName: c.user.name,
            touched: date(c.touched),
            totalValue: items.reduce((s, it) => s + it.qty * it.unitPrice, 0),
            items,
          };
        })}
      />
    );
  }
  if (i === 19) {
    const msgs = await db.inbox.findMany({
      where: { kind: "feedback" },
      orderBy: [{ done: "asc" }, { created: "desc" }],
    });
    top = (
      <MessagesManager
        items={msgs.map((m) => ({
          id: m.id,
          contact: m.contact,
          body: m.body,
          date: date(m.created),
          done: m.done,
        }))}
      />
    );
  }
  if (i === 20) {
    const members = await db.inbox.findMany({
      where: { kind: "newsletter" },
      orderBy: { created: "desc" },
    });
    top = (
      <NewsletterManager
        subscribers={members.map((m) => ({
          id: m.id,
          contact: m.contact,
          date: date(m.created),
          isEmail: m.contact.includes("@"),
        }))}
      />
    );
  }
  if (i === 21) {
    const watches = await db.watch.findMany({
      include: {
        user: true,
        variant: {
          include: {
            product: {
              include: { images: { orderBy: { position: "asc" }, take: 1 } },
            },
          },
        },
      },
    });
    top = (
      <WatchlistManager
        rows={watches.map((x) => ({
          id: x.variantId + ":" + x.userId,
          userId: x.userId,
          userPhone: x.user.phone,
          userName: x.user.name,
          variantId: x.variantId,
          size: x.variant.size,
          color: x.variant.color,
          stock: x.variant.stock,
          productId: x.variant.productId,
          productName: x.variant.product.name,
          productSlug: x.variant.product.slug,
          productImage: x.variant.product.images[0]?.url || "/brand.webp",
        }))}
      />
    );
  }
  if (i === 22) {
    const cases = await db.returnCase.findMany({
      include: { order: { include: { user: true, items: true } } },
      orderBy: { created: "desc" },
    });
    top = (
      <ReturnsManager
        items={cases.map((r) => ({
          id: r.id,
          orderId: r.orderId,
          orderCode: r.order.publicCode || r.orderId,
          userId: r.order.userId,
          phone: r.order.user.phone,
          status: r.status,
          reason: r.reason,
          method: r.method,
          note: r.note,
          total: r.order.total,
          items: r.order.items.map((x) => x.name),
          date: date(r.created),
        }))}
      />
    );
  }
  if (i === 23) {
    const bulkItems = await db.product.findMany({
      select: {
        id: true,
        name: true,
        price: true,
        images: { orderBy: { position: "asc" }, take: 1 },
      },
      orderBy: { createdAt: "desc" },
    });
    top = (
      <BulkAndExcelManager
        items={bulkItems.map((x) => ({
          id: x.id,
          name: x.name,
          price: x.price,
          image: x.images[0]?.url || "/brand.webp",
        }))}
      />
    );
  }
  if (i === 24) {
    const paidOrders = await db.order.findMany({
      where: {
        payment: { reference: { not: null } },
        status: { in: states.slice(1, 5) },
      },
      select: {
        createdAt: true,
        total: true,
        items: { select: { name: true, qty: true, price: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    top = (
      <SalesReportHub
        sales={paidOrders.map((o) => ({
          createdAt: o.createdAt.toISOString(),
          jalaliDate: o.createdAt.toLocaleDateString("fa-IR-u-nu-latn", {
            timeZone: "Asia/Tehran",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          }),
          total: o.total,
          items: o.items,
        }))}
      />
    );
  }
  if (i === 29) {
    const threads = await db.inbox.findMany({
      where: { kind: "ticket" },
      orderBy: [{ done: "asc" }, { created: "desc" }],
    });
    const customers = await db.user.findMany({
      where: { id: { in: threads.map((m) => m.contact) } },
      select: { id: true, phone: true },
    });
    const replies = await db.inbox.findMany({
      where: {
        OR: [
          { kind: { startsWith: "reply:" } },
          { kind: { startsWith: "follow:" } },
        ],
      },
      orderBy: { created: "asc" },
    });
    top = (
      <TicketsManager
        items={threads.map((m) => ({
          id: m.id,
          userId: m.contact,
          phone: customers.find((c) => c.id === m.contact)?.phone || "",
          department: m.department,
          subject: m.subject,
          orderCode: m.orderCode,
          date: date(m.created),
          done: m.done,
          body: m.body,
          replies: replies
            .filter(
              (x) =>
                x.kind === "reply:" + m.id || x.kind === "follow:" + m.id,
            )
            .map((x) => ({
              id: x.id,
              body: x.body,
              fromAdmin: x.done,
              date: date(x.created),
            })),
        }))}
      />
    );
  }
  const filterParams = new URLSearchParams({
    ...(cat ? { cat } : {}),
    ...(publication ? { publication } : {}),
    ...(stage ? { stage } : {}),
    ...(low ? { low } : {}),
    ...(pending ? { pending } : {}),
  });
  const filtered = rows.filter((r) =>
      r.title.toLowerCase().includes(q.trim().toLowerCase()),
    ),
    offset = (Number(n) || 0) * 20;
  return (
    <main className="admin console">
      <div className="opsBar">
        <div>
          <Link href="/admin" prefetch={false}>
            <img src="/brand.webp" alt="" />
            پنل مدیریت بالرین
          </Link>
          <Link
            href={a.role === "SUPPORT" ? "/admin?tab=29" : "/admin?tab=32"}
            prefetch={false}
            aria-label="اعلان‌ها"
          >
            <Bell size={18} />
            {tickets > 0 && fa(tickets)}
          </Link>
          <Link href="/" prefetch={false}>
            <Store size={17} />
            <span>مشاهده فروشگاه</span>
          </Link>
          <Form op="exit" label="خروج">
            <span>{a.login}</span>
          </Form>
        </div>
      </div>
      <div className="management">
        <Sidebar
          allowed={allowed}
          i={i}
          counts={{ 1: processing, 2: reviews, 29: tickets }}
        />
        <section className="opsBody">
          {i !== 0 && (
            <div className="opsTitle">
              <h1>{tabs[i]}</h1>
              <Link href="/admin" prefetch={false}>
                بازگشت به داشبورد ←
              </Link>
            </div>
          )}
          {(low || pending || stage === "processing") && (
            <Link className="outline" href={"/admin?tab=" + i} prefetch={false}>
              حذف فیلتر ×
            </Link>
          )}
          {[0, 3, 4, 14, 16, 33, 34].includes(i) && allowed[35] && (
            <Link
              className="outline"
              prefetch={false}
              href={
                "/admin?tab=35&stage=" +
                (i === 4
                  ? "category"
                  : [14, 16].includes(i)
                    ? "collection"
                    : "product")
              }
            >
              مدیریت صفحات داخلی ←
            </Link>
          )}
          {[0, 31, 33].includes(i) && allowed[34] && (
            <Link className="outline" href="/admin?tab=34" prefetch={false}>
              مدیریت کامل صفحه اصلی ←
            </Link>
          )}
          {[0, 13, 14, 16].includes(i) && allowed[33] && (
            <Link className="outline" href="/admin?tab=33" prefetch={false}>
              مدیریت ویترین صفحه اصلی و کالکشن فصل ←
            </Link>
          )}
          {i === 27 && (
            <>
              <MailPanel config={await mailPanel()} saved={saved === "1"} />
              <section id="templates">
                <h2>موضوع و متن ایمیل‌ها</h2>
                <p>
                  تغییرات هر ایمیل را جدا ذخیره کنید. دکمه‌های زیر متن، اطلاعات
                  سفارش یا محصول را در محل نشانگر درج می‌کنند.
                </p>
                {await Promise.all(
                  events.map(async (event) => (
                    <SmsEditor
                      key={event}
                      event={event}
                      email
                      initial={await emailTemplate(event)}
                    />
                  )),
                )}
              </section>
            </>
          )}
          {i === 26 && (
            <>
              <a href="#templates" className="outline">
                ویرایش متن و وضعیت پیامک‌ها ↓
              </a>
              <SmsPanel config={await smsPanel()} saved={saved === "1"} />
              <section id="templates">
                <h2>متن و وضعیت پیامک‌ها</h2>
                <p>
                  هر پیامک را جداگانه ذخیره کنید. برای درج اطلاعات مشتری یا
                  سفارش، روی دکمه‌های زیر متن بزنید.
                </p>
                {await Promise.all(
                  events.map(async (event) => (
                    <SmsEditor
                      key={event}
                      event={event}
                      initial={await template(event)}
                    />
                  )),
                )}
              </section>
            </>
          )}
          {i === 25 && saved === "1" && (
            <p role="status">تنظیمات درگاه ذخیره شد.</p>
          )}
          {i === 25 && (
            <GatewayPanel
              config={await adminPayment()}
              active={await paymentOptions()}
            />
          )}
          {top}
          {(!!rows.length || !!q) && (
            <form className="pSearch">
              <Search size={18} />
              {Array.from(filterParams).map(([key, v]) => (
                <input type="hidden" name={key} key={key} value={v} />
              ))}
              <input type="hidden" name="tab" value={i} />
              <input
                name="q"
                defaultValue={q}
                placeholder={"جستجو در " + tabs[i]}
              />
              <small>{fa(filtered.length)} مورد</small>
              <button>جستجو</button>
            </form>
          )}
          {filtered.slice(offset, offset + 20).map((r, j) => (
            <details
              key={j}
              className="listRow"
              open={!!(focus || q) && filtered.length === 1}
            >
              <summary>
                {r.preview || <span>{r.title}</span>}
                <ChevronDown size={17} />
              </summary>
              {r.body}
            </details>
          ))}
          {!top &&
            ![0, 25, 26, 27].includes(i) &&
            !filtered.length && (
              <div className="pcard emptyList">
                موردی برای نمایش وجود ندارد.
              </div>
            )}
          {filtered.length > 20 &&
            Array.from({ length: Math.ceil(filtered.length / 20) }, (_, j) => (
              <a
                className="outline"
                key={j}
                href={
                  "?tab=" +
                  i +
                  "&q=" +
                  encodeURIComponent(q) +
                  "&n=" +
                  j +
                  "&" +
                  filterParams
                }
              >
                {fa(j + 1)}
              </a>
            ))}
        </section>
      </div>
    </main>
  );
}
