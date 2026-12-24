import { Analytics, Inventory, Orders, CouponEditor } from "./commerce";
import { Gallery, Studio } from "./studio";
import ProductEditor from "./product-editor";
import {
  BulkAndExcelManager,
  CategoryManager,
  ProductCatalog,
  QuickInventory,
  ReviewsManager,
  WatchlistManager,
} from "./catalog-hub";
import {
  AlertCenter,
  MessagesManager,
  PaymentsLedger,
  ReturnsManager,
  TicketsManager,
} from "./ops-hub";
import {
  AbandonedCartsManager,
  CampaignsManager,
  CouponsManager,
  CustomerProfileView,
  CustomersManager,
  NewsletterManager,
} from "./growth-hub";
import { Overview, Sidebar } from "./overview";
import { Store, Bell, Search, ChevronDown } from "lucide-react";
import { redirect } from "next/navigation";
import { mailPanel, emailTemplate } from "../../email-config";
import MailPanel from "./mail-panel";
import SmsEditor from "./sms-editor";
import { events } from "../../sms-templates";
import { template } from "../../sms-events";
import { smsPanel } from "../../sms-config";
import SmsPanel from "./sms-panel";
import { adminPayment } from "../../payment-config";
import GatewayPanel from "./gateway-panel";
import { providerName, paymentOptions } from "../../gateway";
import { db, identity } from "../../lib";
import { states, money, fa } from "../../money";
import { Picker, Upload, Sheet, Bulk, Sales } from "./controls";
import Form from "./form";
import HomeEditor from "./home-editor";
import Interior from "./interior";
import Showcase from "./showcase";
import { layout } from "../../showcase";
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
function field(name: string, title: string, value = "", type = "text") {
  return (
    <label>
      {title}
      <input name={name} type={type} defaultValue={value} />
    </label>
  );
}
function hidden(id: string) {
  return <input type="hidden" name="id" value={id} />;
}
function remove(op: string, id: string) {
  return (
    <Form op={op} label="حذف">
      {hidden(id)}
    </Form>
  );
}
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
  const [tickets, reviews, processing] = await Promise.all([
    db.inbox.count({ where: { kind: "ticket", done: false } }),
    db.productReview.count({ where: { approved: false } }),
    db.order.count({ where: { status: { in: states.slice(1, 3) } } }),
  ]);
  const cats = await db.category.findMany();
  const catSelect = (key: string, val?: string | null) => (
    <select name={key} defaultValue={val || ""}>
      <option value="">بدون والد</option>
      {cats.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </select>
  );
  const products = () =>
    db.product.findMany({
      include: {
        images: { orderBy: { position: "asc" } },
        variants: true,
        category: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  const toSummary = (list: Awaited<ReturnType<typeof products>>) =>
    list.map((p) => ({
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
      variants: p.variants.map((v) => ({
        id: v.id,
        size: v.size,
        color: v.color,
        stock: v.stock,
      })),
    }));
  function product(p?: Awaited<ReturnType<typeof products>>[number]) {
    return (
      <ProductEditor
        product={p}
        categories={cats.map((c) => ({
          id: c.id,
          name: c.name,
          parentId: c.parentId,
        }))}
      />
    );
  }
  function category(c?: (typeof cats)[number]) {
    return (
      <>
        <Form op="category">
          {hidden(c?.id || "")}
          {field("name", "نام دسته", c?.name)}والد{" "}
          {catSelect("parentId", c?.parentId)}
        </Form>
        {c && remove("dropCategory", c.id)}
      </>
    );
  }
  const rows: {
    title: string;
    preview?: React.ReactNode;
    body: React.ReactNode;
  }[] = [];
  const add = (
    title: string,
    body: React.ReactNode,
    preview?: React.ReactNode,
  ) => rows.push({ title, body, preview });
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
            orderBy: { createdAt: "desc" },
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
  if (i === 30) top = <QuickInventory items={toSummary(await products())} />;
  if (i === 31)
    top = (
      <Studio
        library={Object.fromEntries(
          (
            await db.setting.findMany({
              where: { id: { startsWith: "private.skin." } },
            })
          ).map((x) => [x.id.slice("private.skin.".length), x.value]),
        )}
        value={
          (await db.setting.findUnique({ where: { id: "theme" } }))?.value || ""
        }
        example={(await products()).find((p) => p.active)?.slug}
      />
    );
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
        include: { images: true },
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
    const cards = await db.content.findMany({
      where: { kind: { in: ["collection", "banner", "campaign"] } },
      orderBy: [{ priority: "asc" }, { created: "asc" }],
    });
    const s = await db.setting.findMany({
      where: { id: { in: ["sections", "showcase"] } },
    });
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
      ? (await products()).find((p) => p.id === focus)
      : undefined;
    top =
      !focus || p ? (
        product(p)
      ) : (
        <div className="pcard">
          <div className="phead">
            <h3>محصول پیدا نشد</h3>
            <a href="?tab=3">فهرست محصولات ←</a>
          </div>
          <p>این کالا پیدا نشد یا حذف شده است.</p>
        </div>
      );
  } else if (i === 3) {
    const trial =
      a.role === "SUPER_ADMIN"
        ? await db.content.findUnique({ where: { id: "trial-balerin-100" } })
        : null;
    const paused =
      trial &&
      (await db.setting.findUnique({ where: { id: "private.trialHidden" } }));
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
            {paused && (await db.setting.findUnique({where:{id:"private.balerin.catalog.v1"}}))?.value==="installed" && (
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
          items={toSummary(await products())}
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
    const shippingForm = (s?: (typeof methods)[number]) => (
      <Form op="shipping" label={s ? "ذخیره تغییرات روش ارسال" : "افزودن روش ارسال"}>
        <div className="formGrid">
          <label>
            عنوان روش ارسال *
            <input
              name="id"
              required
              minLength={2}
              maxLength={60}
              readOnly={Boolean(s)}
              defaultValue={s?.id || ""}
              placeholder="مثلاً پست پیشتاز، تیپاکس، پیک موتوری تهران"
            />
          </label>
          <label>
            هزینه ارسال (تومان؛ ۰ برای رایگان) *
            <input
              name="fee"
              type="number"
              min={0}
              required
              defaultValue={s ? String(s.fee) : "85000"}
            />
          </label>
          <label>
            زمان تحویل تقریبی
            <input
              name="eta"
              maxLength={80}
              defaultValue={s?.eta || ""}
              placeholder="مثلاً ۲ تا ۴ روز کاری"
            />
          </label>
          <label>
            محدودیت استان یا شهر (اختیاری)
            <input
              name="cities"
              maxLength={300}
              defaultValue={s?.cities || ""}
              placeholder="خالی = سراسر کشور (مثلاً تهران، البرز)"
            />
          </label>
          <label>
            سقف ارسال رایگان اختصاصی (اختیاری)
            <input
              name="freeOver"
              type="number"
              min={1}
              defaultValue={s?.freeOver ? String(s.freeOver) : ""}
              placeholder="خالی = سقف عمومی فروشگاه"
            />
          </label>
          <label>
            ترتیب نمایش (عدد کوچک‌تر ابتدا)
            <input
              name="sortOrder"
              type="number"
              min={0}
              max={999}
              defaultValue={String(s?.sortOrder ?? methods.length)}
            />
          </label>
          <label>
            وضعیت روش ارسال
            <select name="active" defaultValue={s?.active === false ? "off" : "on"}>
              <option value="on">فعال (نمایش در تسویه حساب)</option>
              <option value="off">غیرفعال</option>
            </select>
          </label>
          <label>
            مشمول ارسال رایگان بالای سقف خرید
            <select
              name="freeEligible"
              defaultValue={s?.freeEligible === false ? "off" : "on"}
            >
              <option value="on">بله، مشمول ارسال رایگان باشد</option>
              <option value="off">خیر، همیشه هزینه دریافت شود</option>
            </select>
          </label>
        </div>
        <label>
          توضیح کوتاه برای مشتری
          <textarea
            name="description"
            rows={2}
            maxLength={300}
            defaultValue={s?.description || ""}
            placeholder="مثلاً ارسال با کد رهگیری پستی به سراسر کشور"
          />
        </label>
      </Form>
    );
    top = (
      <div className="workPane">
        <div className="pcard">
          <h3>سقف ارسال رایگان عمومی فروشگاه</h3>
          <p>
            برای روش‌هایی که «مشمول ارسال رایگان» هستند و سقف اختصاصی ندارند،
            بالای این مبلغ (پیش از کد تخفیف) هزینه ارسال رایگان می‌شود. عدد ۰ این
            قابلیت را غیرفعال می‌کند.
          </p>
          <Form op="setting" label="ذخیره سقف ارسال رایگان">
            {hidden("free")}
            <input
              name="value"
              type="number"
              min={0}
              required
              defaultValue={freeSetting?.value || "0"}
            />
          </Form>
        </div>
        <details open={!methods.length}>
          <summary>+ افزودن روش ارسال جدید</summary>
          {shippingForm()}
        </details>
      </div>
    );
    for (const s of methods)
      add(
        [
          s.id,
          s.fee ? money(s.fee) : "رایگان",
          s.eta || "بدون زمان تحویل",
          s.cities ? "محدود به " + s.cities : "سراسر کشور",
          s.active ? "فعال" : "غیرفعال",
          fa(usageMap.get(s.id) || 0) + " سفارش",
        ].join(" • "),
        <>
          {shippingForm(s)}
          {remove("dropShipping", s.id)}
        </>,
      );
  }
  if (i === 8)
    for (const [id, title] of Object.entries({
      free: "حد ارسال رایگان (تومان، صفر برای غیرفعال)",
      eta: "زمان آماده‌سازی",
      address: "آدرس فروشگاه (فرستنده برچسب پستی)",
      postal: "کد پستی فروشگاه (برای برچسب پستی)",
      hours: "ساعت پاسخگویی",

      social: "شبکه‌های اجتماعی",
      image_about: "تصویر درباره ما",
      image_guide: "تصویر راهنما",
      image_contact: "تصویر تماس",
      image_faq: "تصویر پرسش‌ها",
      image_shipping: "تصویر ارسال",
      contact: "راه تماس",
      about: "درباره ما",
      guide: "راهنمای خرید",
      faq: "پرسش‌های متداول",
      shipping: "توضیح ارسال",
      banner: "نوار بالای فروشگاه",
      terms: "قوانین",
      privacy: "حریم خصوصی",
      returns: "بازگشت",
    }))
      add(
        title,
        <Form op="setting">
          {id.startsWith("image_") && <Upload field="value" />}
          {hidden(id)}
          <textarea
            name="value"
            defaultValue={
              (await db.setting.findUnique({ where: { id } }))?.value
            }
          />
        </Form>,
      );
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
  if (i === 10 || i === 28)
    for (const s of await db.smsLog.findMany({
      where:
        i === 28
          ? { phone: { contains: "@" } }
          : { NOT: { phone: { contains: "@" } } },
      orderBy: { createdAt: "desc" },
    }))
      add(
        s.phone + " • " + s.kind + (s.success ? " موفق" : " ناموفق"),
        date(s.createdAt),
      );
  if (i === 11)
    for (const l of await db.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 500,
    }))
      add([l.actor, l.action, l.target].join(" • "), date(l.createdAt));
  if (i === 12) {
    top = (
      <Form op="manager">
        {field("id", "نام کاربری جدید یا موجود")}
        {field("password", "رمز جدید حداقل ۱۴ حرف", "", "password")}
        <select name="role">
          <option>SUPPORT</option>
          <option>ADMIN</option>
          <option>SUPER_ADMIN</option>
        </select>
      </Form>
    );
    for (const m of await db.adminUser.findMany()) add(m.login, m.role);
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
    const list = await db.content.findMany({
      where: { kind, ...(focus ? { id: focus } : {}) },
      orderBy: { created: "desc" },
    });
    const available = (
      await db.product.findMany({ include: { images: true } })
    ).map((x) => ({
      name: x.name,
      slug: x.slug,
      image: x.images[0]?.url || "",
    }));
    const collections = await db.content.findMany({
      where: { kind: "collection" },
    });
    function local(d?: Date | null) {
      return d ? new Date(+d + 12600000).toISOString().slice(0, 16) : "";
    }
    function editor(x?: (typeof list)[number]) {
      return (
        <>
          <Form op="content" upload={true}>
            {hidden(x?.id || "")}
            <input type="hidden" name="kind" value={kind} />
            {field("title", "عنوان", x?.title)}
            <label>
              متن
              <textarea name="body" rows={5} defaultValue={x?.body} />
            </label>
            {
              <label>
                نشانی تصویر
                <textarea dir="ltr" name="image" defaultValue={x?.image} />
              </label>
            }
            {field(
              "priority",
              kind === "collection" || kind === "campaign"
                ? "اولویت اولیه (چیدمان ذخیره‌شده ویترین مقدم است)"
                : "اولویت نمایش (عدد کوچک‌تر ابتدا)",
              String(x?.priority || 0),
              "number",
            )}
            {kind === "collection" && !x && (
              <fieldset>
                <label>
                  <input type="checkbox" name="makeBanner" /> ساخت همزمان بنر
                  متصل به این کالکشن
                </label>
                <p>
                  تصاویر و زمان انتشار از کالکشن گرفته می‌شود. بعداً می‌توانید
                  بنر را جداگانه تغییر دهید.
                </p>
                {field("bannerTitle", "عنوان بنر (اختیاری)")}
                {field("bannerBody", "زیرعنوان بنر")}
              </fieldset>
            )}
            {kind === "banner" &&
              field("topic", "متن دکمه بنر", x?.topic || "مشاهده مجموعه")}
            {kind === "post" && field("topic", "دسته نوشته", x?.topic)}
            {["collection", "banner", "campaign"].includes(kind) && (
              <>
                {field("mobile", "تصویر موبایل", x?.mobile)}
                <Upload field="mobile" />
              </>
            )}
            {kind === "banner" && (
              <label>
                مقصد بنر
                <select required name="link" defaultValue={x?.link || ""}>
                  <option value="">انتخاب مقصد</option>
                  <option value="/shop">فروشگاه</option>
                  <option value="/shop?sale=1">تخفیف‌ها</option>
                  <option value="/blog">مجله</option>
                  <option value="/about">درباره ما</option>
                  <option value="/guide">راهنما</option>
                  <optgroup label="کالکشن">
                    {collections.map((c) => (
                      <option key={c.id} value={"/collection/" + c.id}>
                        {c.title}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="دسته">
                    {cats.map((c) => (
                      <option key={c.id} value={"/category/" + c.id}>
                        {c.name}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="محصول">
                    {available.map((p) => (
                      <option key={p.slug} value={"/product/" + p.slug}>
                        {p.name}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </label>
            )}
            {["collection", "campaign"].includes(kind) && (
              <>
                <p>
                  محصولات را انتخاب کنید{" "}
                  {kind === "campaign" ? " • خالی یعنی همه محصولات" : ""}
                </p>
                <Picker items={available} codes={x?.codes || ""} />
              </>
            )}
            {kind !== "post" && (
              <>
                {kind === "campaign" &&
                  field(
                    "percent",
                    "درصد تخفیف",
                    String(x?.percent || 10),
                    "number",
                  )}
                {field(
                  "starts",
                  "شروع به وقت تهران",
                  local(x?.starts),
                  "datetime-local",
                )}
                {field(
                  "ends",
                  "پایان به وقت تهران",
                  local(x?.ends),
                  "datetime-local",
                )}
              </>
            )}
            <label>
              <input
                type="checkbox"
                name="active"
                defaultChecked={x?.active ?? true}
              />{" "}
              انتشار
            </label>
          </Form>
          {x && remove("erase", x.id)}
        </>
      );
    }
    top = (
      <>
        {!focus && (
          <details open={!!create}>
            <summary>افزودن مورد جدید</summary>
            {editor()}
          </details>
        )}
        {!focus && [14, 16].includes(i) && (
          <details>
            <summary>راهنمای کد محصولات</summary>
            {(await db.product.findMany()).map((p) => (
              <p key={p.id}>
                {p.name} • {p.slug}
              </p>
            ))}
          </details>
        )}
      </>
    );
    for (const x of list)
      add(x.title + (x.active ? "" : " • غیرفعال"), editor(x));
  }
  if (i === 17) {
    const ps = await db.product.findMany({
      include: {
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
    const report = ps.map((p) => ({
      p,
      units: p.variants.flatMap((v) => v.items).reduce((n, x) => n + x.qty, 0),
    }));
    top = (
      <div className="report">
        {["پربازدیدترین", "پرفروش‌ترین", "کم‌فروش‌ترین"].map((name, k) => (
          <section className="box" key={name}>
            <h3>{name}</h3>
            {[...report]
              .sort((a, b) =>
                k === 0
                  ? b.p.views - a.p.views
                  : k === 1
                    ? b.units - a.units
                    : a.units - b.units,
              )
              .slice(0, 5)
              .map(({ p, units }) => (
                <p key={p.id}>
                  {p.name} • {fa(k ? units : p.views)}
                </p>
              ))}
          </section>
        ))}
      </div>
    );
    for (const { p, units } of report)
      add(
        p.name + " • " + fa(p.views) + " بازدید • " + fa(units) + " فروش",
        p.slug,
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
  if (i === 24)
    top = (
      <>
        <Analytics
          sales={await db.order.findMany({
            where: {
              payment: { reference: { not: null } },
              status: { in: states.slice(1, 5) },
            },
            select: {
              createdAt: true,
              total: true,
              items: { select: { name: true, qty: true, price: true } },
            },
          })}
        />
        <Sales
          orders={(
            await db.order.findMany({
              where: {
                payment: { reference: { not: null } },
                status: { in: states.slice(1, 5) },
              },
            })
          ).map((o) => ({
            date: o.createdAt.toLocaleDateString("fa-IR-u-nu-latn", {
              timeZone: "Asia/Tehran",
              year: "numeric",
              month: "2-digit",
              day: "2-digit",
            }),
            total: o.total,
          }))}
        />
      </>
    );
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
          <a href="/admin">
            <img src="/brand.webp" alt="" />
            پنل مدیریت بالرین
          </a>
          <a
            href={a.role === "SUPPORT" ? "?tab=29" : "?tab=32"}
            aria-label="اعلان‌ها"
          >
            <Bell size={18} />
            {tickets > 0 && fa(tickets)}
          </a>
          <a href="/">
            <Store size={17} />
            <span>مشاهده فروشگاه</span>
          </a>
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
              <a href="/admin">بازگشت به داشبورد ←</a>
            </div>
          )}
          {(low || pending || stage === "processing") && (
            <a className="outline" href={"?tab=" + i}>
              حذف فیلتر ×
            </a>
          )}
          {[0, 3, 4, 14, 16, 33, 34].includes(i) && allowed[35] && (
            <a
              className="outline"
              href={
                "?tab=35&stage=" +
                (i === 4
                  ? "category"
                  : [14, 16].includes(i)
                    ? "collection"
                    : "product")
              }
            >
              مدیریت صفحات داخلی ←
            </a>
          )}
          {[0, 31, 33].includes(i) && allowed[34] && (
            <a className="outline" href="?tab=34">
              مدیریت کامل صفحه اصلی ←
            </a>
          )}
          {[0, 13, 14, 16].includes(i) && allowed[33] && (
            <a className="outline" href="?tab=33">
              مدیریت ویترین صفحه اصلی و کالکشن فصل ←
            </a>
          )}
          {i === 8 && (
            <div className="toolLine">
              {[34, 33, 31, 7, 25, 26, 27].map(
                (k) =>
                  allowed[k] && (
                    <a key={k} href={"?tab=" + k}>
                      {tabs[k]} ←
                    </a>
                  ),
              )}
            </div>
          )}
          {i === 10 && a.role === "SUPER_ADMIN" && (
            <a className="outline" href="?tab=26">
              تنظیمات پنل پیامک
            </a>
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
          {i === 28 && (
            <a className="outline" href="?tab=27">
              تنظیمات ایمیل
            </a>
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
          {![1, 2, 3, 4, 5, 6, 9, 16, 18, 19, 20, 21, 22, 23, 29, 30, 32, 35].includes(i) &&
            !filtered.length &&
            ((!top && ![0, 25, 26, 27].includes(i)) ||
              q ||
              stage ||
              low ||
              pending) && (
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
