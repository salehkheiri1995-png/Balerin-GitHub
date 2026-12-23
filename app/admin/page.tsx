import { Analytics, Inventory, Orders, CouponEditor } from "./commerce";
import { Gallery, Studio } from "./studio";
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
      include: { images: { orderBy: { position: "asc" } }, variants: true },
      orderBy: { createdAt: "desc" },
    });
  function product(p?: Awaited<ReturnType<typeof products>>[number]) {
    return (
      <>
        <Form op="product">
          {hidden(p?.id || "")}
          {field("name", "نام", p?.name)}
          {field("slug", "نشانی لاتین با خط تیره", p?.slug)}
          {field("brand", "برند", p?.brand || "Balerin")}دسته{" "}
          {catSelect("categoryId", p?.categoryId)}
          {field("price", "تومان", p?.price + "", "number")}
          {field("sale", "قیمت ویژه", String(p?.sale || ""), "number")}
          {field("summary", "خلاصه", p?.summary)}
          {field("fabric", "جنس", p?.fabric)}
          {field("length", "قد", p?.length)}
          {field("weight", "ضخامت", p?.weight)}
          {field("wash", "نحوه شست‌وشو", p?.wash)}
          {field("features", "ویژگی‌ها", p?.features)}
          <label>
            جدول سایزبندی به سانتی‌متر، هر سطر با ویرگول انگلیسی جدا شود
            <textarea
              name="sizeChart"
              rows={5}
              placeholder={"سایز,دور سینه,قد\nM,۹۶,۷۰"}
              defaultValue={p?.sizeChart}
            />
          </label>
          <label>
            شرح
            <textarea name="description" defaultValue={p?.description} />
          </label>
          <Gallery images={p?.images || []} variants={p?.variants || []} />
          <label>
            <input
              name="active"
              type="checkbox"
              defaultChecked={p?.active ?? true}
            />
            فعال
          </label>
        </Form>
        {p && remove("delete", p.id)}
      </>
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
  if (i === 30) top = <Inventory items={await products()} />;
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
      <>
        <div className="alertGrid">
          {(
            [
              ["سفارش در انتظار پرداخت", waiting, 1],
              ["درخواست مرجوعی", requests, 22],
              ["تنوع کم‌موجود", stock, 30],
              ["پشتیبانی", tickets, 29],
              ["پیام بررسی‌نشده", feedback, 19],
              ["نظر بررسی‌نشده", reviews, 2],
            ] as const
          ).map(([name, count, k]) => (
            <a className="pcard" key={name} href={"?tab=" + k}>
              {name}
              <b>{fa(count)}</b>
            </a>
          ))}
        </div>
        <Form op="broadcast" label="ارسال اعلان داخلی">
          <h3>پیام به حساب مشتریان</h3>
          <p>فقط برای مشتریانی که دریافت اطلاعیه فروشگاه را فعال کرده‌اند.</p>
          <select name="audience">
            <option value="all">همه مشترکان</option>
            <option value="buyers">خریداران</option>
            <option value="watch">منتظران موجودی</option>
          </select>
          <textarea required name="body" minLength={2} maxLength={800} />
        </Form>
      </>
    );
  }
  if (i === 2)
    for (const r of await db.productReview.findMany({
      where: pending ? { approved: false } : undefined,
      include: { product: true },
      orderBy: [{ approved: "asc" }, { id: "desc" }],
    }))
      add(
        (r.question ? "پرسش • " : "نظر • ") +
          r.product.name +
          " ★ " +
          (r.rating || "—") +
          " • " +
          r.body,
        <Form op="review">
          {r.photo && <img src={r.photo} width="170" alt="تصویر نظر" />}
          {hidden(r.id)}
          <label>
            پاسخ فروشگاه
            <textarea name="answer" maxLength={1500} defaultValue={r.answer} />
          </label>
          <input type="checkbox" name="active" defaultChecked={r.approved} />
          انتشار
        </Form>,
      );
  if (i === 3 && (focus || create)) {
    const p = focus
      ? (await products()).find((p) => p.id === focus)
      : undefined;
    top = (
      <div className="pcard editProduct">
        <div className="phead">
          <h3>{focus ? p?.name : "افزودن پوشاک و اکسسوری"}</h3>
          <a href="?tab=3">فهرست محصولات ←</a>
        </div>
        {!focus || p ? product(p) : "این کالا پیدا نشد."}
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
        <div className="toolLine">
          <a className="primary" href="?tab=3&new=1">
            + افزودن محصول
          </a>
          <a className="outline" href="?tab=30">
            مدیریت موجودی
          </a>
          <a className="outline" href="?tab=23">
            ویرایش گروهی
          </a>
        </div>
        <form className="filtersPro">
          <input type="hidden" name="tab" value="3" />
          <select name="cat" defaultValue={cat}>
            <option value="">همه دسته‌ها</option>
            {cats.map((c) => (
              <option value={c.id} key={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select name="publication" defaultValue={publication}>
            <option value="">همه وضعیت‌ها</option>
            <option value="yes">فعال</option>
            <option value="no">غیرفعال</option>
          </select>
          <button>اعمال فیلتر</button>
          <a href="?tab=3">پاک کردن</a>
        </form>
      </>
    );
    for (const p of await products())
      if (
        (!cat || p.categoryId === cat) &&
        (!publication || p.active === (publication === "yes")) &&
        (!low || (p.active && p.variants.some((v) => v.stock <= 3)))
      )
        add(
          p.name + " • " + money(p.price) + (p.active ? "" : " • غیرفعال"),
          <div className="toolLine">
            <a className="primary" href={"?tab=3&focus=" + p.id}>
              ویرایش محصول
            </a>
            <a href={"/product/" + p.slug}>نمایش کالا</a>
            <a href={"?tab=35&stage=product&focus=" + p.id}>
              تنظیم صفحه این کالا
            </a>
          </div>,
          <span className="productSummary">
            <img src={p.images[0]?.url || "/brand.webp"} alt="" />
            <strong>{p.name}</strong>
            <span>{money(p.sale ?? p.price)}</span>
            <span>{fa(p.variants.reduce((n, v) => n + v.stock, 0))} عدد</span>
            <em data-state={p.active ? 4 : 5}>
              {p.active ? "فعال" : "غیرفعال"}
            </em>
          </span>,
        );
  }
  if (i === 4) {
    top = category();
    for (const c of cats) add(c.name, category(c));
  }
  if (i === 5) {
    const list = await db.user.findMany({
      where: focus ? { id: focus } : undefined,
      orderBy: { createdAt: "desc" },
      include: {
        orders: { include: { payment: true }, orderBy: { createdAt: "desc" } },
        addresses: true,
      },
    });
    for (const u of list) {
      const paid = u.orders.filter((o) => o.payment?.reference);
      const profile = (
        <div className="pcard">
          <div className="phead">
            <h3>
              {u.phone} • {u.name}
            </h3>
            <a href="?tab=5">همه مشتریان</a>
          </div>
          <p>
            {u.alternate} • عضویت {date(u.createdAt)}
          </p>
          <div className="metricStrip">
            <div>
              سفارش<b>{fa(u.orders.length)}</b>
            </div>
            <div>
              پرداخت موفق<b>{fa(paid.length)}</b>
            </div>
            <div>
              جمع خرید<b>{money(paid.reduce((n, o) => n + o.total, 0))}</b>
            </div>
          </div>
          {u.orders.map((o) => (
            <a className="memberRow" key={o.id} href={"?tab=1&focus=" + o.id}>
              {date(o.createdAt)} • {money(o.total)} • {o.status}
            </a>
          ))}
          {u.addresses.map((x) => (
            <p key={x.id}>{x.detail}</p>
          ))}
          <Form op="customer">
            {hidden(u.id)}
            {field("name", "نام", u.name)}
          </Form>
          <Form op="broadcast" label="ارسال اعلان به این مشتری">
            {hidden(u.id)}
            <textarea required minLength={2} maxLength={800} name="body" />
          </Form>
          <Form
            op="block"
            label={u.blocked ? "رفع مسدودی" : "مسدودسازی و خروج از دستگاه‌ها"}
          >
            {hidden(u.id)}
            <input
              type="hidden"
              name="blocked"
              value={u.blocked ? "off" : "on"}
            />
          </Form>
        </div>
      );
      if (focus) top = profile;
      else
        add(
          [
            u.name,
            u.phone,
            fa(u.orders.length) + " سفارش",
            money(paid.reduce((n, o) => n + o.total, 0)),
            u.blocked ? "مسدود" : "فعال",
          ].join(" • "),
          <a className="primary" href={"?tab=5&focus=" + u.id}>
            پرونده مشتری
          </a>,
        );
    }
  }
  if (i === 6) {
    const users = await db.user.findMany({ select: { id: true, phone: true } });
    top = (
      <details>
        <summary>+ ساخت کد تخفیف</summary>
        <CouponEditor users={users} />
      </details>
    );
    for (const c of await db.coupon.findMany())
      add(
        c.id + " • " + fa(c.percent) + "٪ • " + (c.active ? "فعال" : "غیرفعال"),
        <>
          <CouponEditor users={users} c={c} />
          {remove("dropCoupon", c.id)}
        </>,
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
  if (i === 9)
    add(
      "درگاه‌های فعال",
      (await paymentOptions()).map((x) => x.label).join("، ") ||
        "درگاهی تنظیم نشده است",
    );
  if (i === 9)
    for (const p of await db.payment.findMany({
      orderBy: { createdAt: "desc" },
      take: 500,
    }))
      add(
        p.orderId +
          " • " +
          providerName(p.authority) +
          " • " +
          money(p.amount) +
          " • " +
          (p.reference || "در انتظار"),
        <a href={"?tab=1&focus=" + p.orderId}>
          {date(p.createdAt)} • جزئیات سفارش ←
        </a>,
      );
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
  if (i >= 13 && i <= 16) {
    const kind = ["banner", "collection", "post", "campaign"][i - 13];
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
    top = <p>سبدهای غیرخالی کاربران واردشده با حداقل ۲۴ ساعت بدون تغییر</p>;
    for (const c of await db.cart.findMany({
      where: {
        touched: { lt: new Date(Date.now() - 86400000) },
        items: { some: {} },
      },
      include: {
        user: true,
        items: { include: { variant: { include: { product: true } } } },
      },
    }))
      add(
        c.user.phone + " • " + date(c.touched),
        c.items.map((x) => (
          <p key={x.variantId}>
            {x.variant.product.name} • {x.variant.size} • {x.qty}
          </p>
        )),
      );
  }
  if (i === 19 || i === 20)
    for (const m of await db.inbox.findMany({
      where: { kind: i === 19 ? "feedback" : "newsletter" },
      orderBy: { created: "desc" },
    }))
      add(
        m.contact + " • " + date(m.created) + (m.done ? " • بررسی شد" : ""),
        <>
          {m.body}
          {i === 20 && remove("dropMember", m.id)}
          {!m.done && i === 19 && (
            <Form op="handled" label="بررسی شد">
              {hidden(m.id)}
            </Form>
          )}
        </>,
      );
  if (i === 21)
    for (const x of await db.watch.findMany({
      include: { user: true, variant: { include: { product: true } } },
    }))
      add(
        x.variant.product.name +
          " • " +
          x.variant.color +
          " • " +
          x.variant.size,
        x.user.phone,
      );
  if (i === 22)
    for (const r of await db.returnCase.findMany({
      include: { order: { include: { user: true, items: true } } },
      orderBy: { created: "desc" },
    }))
      add(
        r.orderId + " • " + r.order.user.phone + " • " + r.status,
        <>
          <p>
            {r.reason} • {r.method}
          </p>
          <p>
            {r.order.items.map((x) => x.name).join("، ")} •{" "}
            {money(r.order.total)}
          </p>
          <p>{r.note}</p>
          {!["رد شده", "بازپرداخت ثبت شد"].includes(r.status) && (
            <Form op="return">
              {hidden(r.id)}
              <select name="status">
                <option>
                  {r.status === "ثبت شده"
                    ? "تأیید اولیه"
                    : r.status === "تأیید اولیه"
                      ? "دریافت کالا"
                      : "بازپرداخت ثبت شد"}
                </option>
                <option>رد شده</option>
              </select>
              <textarea
                name="note"
                required
                placeholder="توضیح برای مشتری یا مرجع تسویه دستی"
              />
              <p>ثبت وضعیت به‌تنهایی وجهی منتقل نمی‌کند.</p>
            </Form>
          )}
        </>,
      );
  if (i === 23)
    top = (
      <>
        <Sheet />
        <Bulk
          items={await db.product.findMany({
            select: { id: true, name: true },
          })}
        />
      </>
    );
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
    for (const m of threads)
      add(
        [
          customers.find((c) => c.id === m.contact)?.phone,
          m.department,
          m.subject,
          m.orderCode,
          date(m.created),
          m.done ? "پاسخ داده شد" : "منتظر پاسخ",
          m.body.slice(0, 65),
        ].join(" • "),
        <>
          <div className="thread">
            <p>{m.body}</p>
            {replies
              .filter(
                (x) =>
                  x.kind === "reply:" + m.id || x.kind === "follow:" + m.id,
              )
              .map((x) => (
                <p key={x.id} className={x.done ? "answer" : ""}>
                  <small>
                    {x.done ? "مدیریت" : "مشتری"} • {date(x.created)}
                  </small>
                  {x.body}
                </p>
              ))}
          </div>
          {!m.done && (
            <Form op="answerTicket" label="ارسال پاسخ">
              {hidden(m.id)}
              <textarea
                required
                name="reply"
                placeholder="پاسخ به مشتری"
                minLength={2}
                maxLength={1600}
              />
            </Form>
          )}
        </>,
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
          {i === 9 && a.role === "SUPER_ADMIN" && (
            <a className="outline" href="?tab=25">
              تنظیمات درگاه پرداخت
            </a>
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
          {i !== 35 &&
            i !== 1 &&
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
