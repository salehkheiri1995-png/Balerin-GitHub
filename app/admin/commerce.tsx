"use client";
import { useState } from "react";
import { fa, money, states } from "../../money";
import { Export, Invoice, printCard } from "../panel-shared";
import { send } from "../action";
import Form from "./form";
import type {
  Order,
  OrderItem,
  OrderEvent,
  Product,
  ProductImage,
  ProductVariant,
  Coupon,
} from "@prisma/client";
type Purchase = Order & {
  items: OrderItem[];
  events: OrderEvent[];
  payment: { reference: string | null } | null;
  buyer: string;
  provider: string;
};
const when = (d: Date) =>
  new Date(d).toLocaleString("fa-IR", { timeZone: "Asia/Tehran" });
export function Orders({
  orders,
  initial,
  search,
  focus,
  allowBatch,
}: {
  orders: Purchase[];
  initial: string;
  search: string;
  focus?: string;
  allowBatch: boolean;
}) {
  const [q, Q] = useState(search),
    [stage, S] = useState(initial),
    [pay, P] = useState(""),
    [shipFilter, setShipFilter] = useState(""),
    [since, D] = useState(""),
    [until, U] = useState(""),
    [picked, pick] = useState<string[]>([]),
    [next, N] = useState(states[2]),
    [limit, L] = useState(25);
  const all = orders.filter(
    (o) =>
      (!focus || o.id === focus) &&
      (!pay || pay === o.provider) &&
      (!shipFilter || shipFilter === o.shipping) &&
      (!since ||
        +new Date(o.createdAt) >= Date.parse(since + "T00:00:00+03:30")) &&
      (!until ||
        +new Date(o.createdAt) <= Date.parse(until + "T23:59:59.999+03:30")) &&
      [
        o.id,
        o.publicCode,
        o.buyer,
        o.recipient,
        o.phone,
        o.province,
        o.city,
        o.postal,
        o.address,
        o.shipping,
        o.tracking,
        o.payment?.reference,
        ...o.items.map((i) => i.name),
      ].some((v) => v?.toLowerCase().includes(q.trim().toLowerCase())),
  );
  const rows = all.filter(
    (o) =>
      !stage ||
      (stage === "processing"
        ? states.slice(1, 3).includes(o.status)
        : stage === o.status),
  );
  const paid = rows.filter((o) => o.payment?.reference),
    total = paid.reduce((n, o) => n + o.total, 0);
  const ids = rows.filter((o) => picked.includes(o.id)).map((o) => o.id);
  async function apply(selected: string[], status: string) {
    if (
      !selected.length ||
      !confirm(
        "تغییر وضعیت " + fa(selected.length) + " سفارش به " + status + "؟",
      )
    )
      return;
    await send("batchOrders", { ids: selected, status }, true);
    location.reload();
  }
  const expired = rows.filter(
    (o) =>
      o.status === states[0] &&
      Date.now() - +new Date(o.createdAt) >= 1200000 &&
      !o.payment?.reference,
  );
  return (
    <div className="workPane">
      {!focus ? (
        <>
          <div className="orderTabs">
            {["", ...states].map((s) => (
              <button key={s} aria-pressed={s === stage} onClick={() => S(s)}>
                {s || "همه"}{" "}
                <b>{fa(all.filter((o) => !s || o.status === s).length)}</b>
              </button>
            ))}
          </div>
          <div className="filtersPro">
            <input
              placeholder="مشتری، کالا، سفارش یا مرجع"
              value={q}
              onChange={(e) => Q(e.target.value)}
            />
            <select
              aria-label="درگاه"
              value={pay}
              onChange={(e) => P(e.target.value)}
            >
              <option value="">همه درگاه‌ها</option>
              {Array.from(new Set(orders.map((o) => o.provider))).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <select
              aria-label="روش ارسال"
              value={shipFilter}
              onChange={(e) => setShipFilter(e.target.value)}
            >
              <option value="">همه روش‌های ارسال</option>
              {Array.from(new Set(orders.map((o) => o.shipping))).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <label>
              از
              <input
                type="date"
                value={since}
                onChange={(e) => D(e.target.value)}
              />
            </label>
            <label>
              تا
              <input
                type="date"
                value={until}
                onChange={(e) => U(e.target.value)}
              />
            </label>
            <a href="?tab=1">پاک‌کردن</a>
          </div>
          <div className="metricStrip">
            <div>
              سفارش‌های فیلترشده<b>{fa(rows.length)}</b>
            </div>
            <div>
              مجموع پرداخت موفق<b>{money(total)}</b>
            </div>
            <div>
              میانگین پرداخت موفق
              <b>{money(Math.round(total / (paid.length || 1)))}</b>
            </div>
          </div>
          <div className="toolLine">
            <Export
              file="balerin-orders"
              rows={[
                [
                  "کد",
                  "مشتری",
                  "گیرنده",
                  "موبایل تحویل",
                  "استان",
                  "شهر",
                  "کد پستی",
                  "تاریخ",
                  "وضعیت",
                  "تومان",
                  "درگاه",
                  "مرجع",
                  "مرسوله",
                  "ارسال",
                  "نشانی",
                  "کالا",
                ],
                ...rows.map((o) => [
                  o.publicCode || o.id,
                  o.buyer,
                  o.recipient || "",
                  o.phone || "",
                  o.province || "",
                  o.city || "",
                  o.postal || "",
                  when(o.createdAt),
                  o.status,
                  o.total,
                  o.provider,
                  o.payment?.reference || "",
                  o.tracking,
                  o.shipping,
                  o.address,
                  o.items.map((x) => x.name + " × " + x.qty).join(" / "),
                ]),
              ]}
            />
            {!!rows.length && (
              <a
                className="outline"
                target="_blank"
                href={
                  "/admin/labels?ids=" +
                  (ids.length
                    ? ids
                    : rows.slice(0, 100).map((o) => o.id)
                  ).join(",")
                }
              >
                چاپ برچسب پستی (
                {fa(ids.length || Math.min(100, rows.length))} سفارش)
              </a>
            )}
            {allowBatch && (
              <>
                <button
                  disabled={!expired.length}
                  onClick={() =>
                    apply(
                      expired.slice(0, 100).map((o) => o.id),
                      states[5],
                    )
                  }
                >
                  لغو معلق‌های منقضی ({fa(Math.min(100, expired.length))})
                </button>
                <button
                  onClick={() =>
                    pick(ids.length ? [] : rows.slice(0, 100).map((o) => o.id))
                  }
                >
                  {ids.length ? "لغو انتخاب" : "انتخاب تا ۱۰۰ سفارش"}
                </button>
                {!!ids.length && (
                  <>
                    <select value={next} onChange={(e) => N(e.target.value)}>
                      {states.slice(2).map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                    <button
                      className="primary"
                      onClick={() => apply(ids, next)}
                    >
                      اعمال روی {fa(ids.length)} سفارش
                    </button>
                    <small>
                      هر سفارش باید در مرحله قبلی وضعیت انتخاب‌شده باشد.
                    </small>
                  </>
                )}
              </>
            )}
          </div>
        </>
      ) : (
        <a href="?tab=1">← همه سفارش‌ها</a>
      )}
      {!rows.length && <p className="emptyList">سفارشی پیدا نشد.</p>}
      {rows.slice(0, limit).map((o) => (
        <div className="orderWrap" key={o.id}>
          {allowBatch && !focus && (
            <input
              aria-label="انتخاب سفارش"
              type="checkbox"
              checked={ids.includes(o.id)}
              onChange={(e) =>
                pick(
                  e.target.checked
                    ? [...ids, o.id]
                    : ids.filter((i) => i !== o.id),
                )
              }
            />
          )}
          <details className="listRow" open={!!focus || rows.length === 1}>
            <summary>
              <span className="orderSummary">
                <span>
                  {o.buyer}
                  <small>
                    {o.provider} • {o.shipping} •{" "}
                    {o.phone ? o.phone + " • " : ""}
                    {(o.publicCode || o.id).slice(-8)}
                  </small>
                </span>
                <span>{when(o.createdAt)}</span>
                <strong>{money(o.total)}</strong>
                <em data-state={states.indexOf(o.status)}>{o.status}</em>
              </span>
              ⌄
            </summary>
            <div className="toolLine">
              <a href={"?tab=1&focus=" + o.id}>صفحه سفارش ←</a>
              <a
                className="primary"
                target="_blank"
                href={"/admin/labels?id=" + o.id}
              >
                چاپ برچسب پستی
              </a>
              <a
                className="outline"
                target="_blank"
                href={"/invoice/" + o.id}
              >
                مشاهده و چاپ فاکتور
              </a>
            </div>
            <Invoice o={o} />
            <Form op="order">
              <input type="hidden" name="id" value={o.id} />
              <label>
                وضعیت
                <select name="status" defaultValue={o.status}>
                  {states
                    .filter(
                      (v, i) =>
                        v === o.status ||
                        (i === 5 && o.status === states[0]) ||
                        (i >= 2 && i <= 4 && states[i - 1] === o.status),
                    )
                    .map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                </select>
              </label>
              <label>
                رهگیری مرسوله
                <input name="tracking" defaultValue={o.tracking} />
              </label>
            </Form>
            <Form op="orderNote" label="ثبت یادداشت">
              <input type="hidden" name="id" value={o.id} />
              <textarea
                name="memo"
                placeholder="یادداشت داخلی مدیریت"
                defaultValue={o.memo}
              />
            </Form>
          </details>
        </div>
      ))}
      {limit < rows.length && (
        <button className="outline" onClick={() => L(limit + 25)}>
          نمایش بیشتر
        </button>
      )}
    </div>
  );
}
type Good = Product & { images: ProductImage[]; variants: ProductVariant[] };
export function Inventory({ items }: { items: Good[] }) {
  const [term, T] = useState(""),
    [level, S] = useState("همه"),
    [size, Z] = useState(""),
    [color, C] = useState("");
  const vs = items.flatMap((p) => p.variants),
    visible = (v: ProductVariant) =>
      (!size || size === v.size) &&
      (!color || color === v.color) &&
      (level === "همه" ||
        (level === "ناموجود" && v.stock === 0) ||
        (level === "کم‌موجود" && v.stock > 0 && v.stock <= 3));
  const list = items.filter(
    (p) =>
      (p.name + p.slug).toLowerCase().includes(term.toLowerCase()) &&
      p.variants.some(visible),
  );
  return (
    <div className="workPane">
      <div className="filtersPro">
        <input
          placeholder="نام یا شناسه کالا"
          onChange={(e) => T(e.target.value)}
        />
        <select onChange={(e) => S(e.target.value)}>
          {["همه", "ناموجود", "کم‌موجود"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select onChange={(e) => Z(e.target.value)}>
          <option value="">تمام سایزها</option>
          {Array.from(new Set(vs.map((v) => v.size))).map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select onChange={(e) => C(e.target.value)}>
          <option value="">تمام رنگ‌ها</option>
          {Array.from(new Set(vs.map((v) => v.color))).map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      <div className="toolLine">
        <b>{fa(list.length)} کالا</b>
        <a href="?tab=23">اکسل و تغییر گروهی ←</a>
        <Export
          file="stock"
          rows={[
            ["محصول", "سایز", "رنگ", "موجودی", "قیمت"],
            ...list.flatMap((p) =>
              p.variants
                .filter(visible)
                .map((v) => [
                  p.name,
                  v.size,
                  v.color,
                  v.stock,
                  p.sale ?? p.price,
                ]),
            ),
          ]}
        />
      </div>
      {list.map((p) => (
        <div key={p.id} className="pcard invCard">
          <Form op="inventory" label="ذخیره این کالا">
            <div className="stockLine">
              <img src={p.images[0]?.url || "/brand.webp"} alt="" />
              <a href={"?tab=3&focus=" + p.id}>
                <strong>{p.name}</strong>
                <small>{p.slug}</small>
              </a>
            </div>
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="original" value={p.price} />
            <input type="hidden" name="originalSale" value={p.sale ?? ""} />
            <div className="formGrid">
              <label>
                قیمت (تومان)
                <input
                  required
                  name="price"
                  type="number"
                  min={1}
                  defaultValue={p.price}
                />
              </label>
              <label>
                قیمت ویژه
                <input
                  name="sale"
                  type="number"
                  min={1}
                  defaultValue={p.sale ?? ""}
                />
              </label>
            </div>
            <div className="sizeGrid">
              {p.variants.map((v) => (
                <div key={v.id} hidden={!visible(v)}>
                  <label
                    data-stock={
                      v.stock === 0 ? "out" : v.stock <= 3 ? "low" : "ok"
                    }
                  >
                    {v.color} • {v.size}
                    <input name={"old-" + v.id} type="hidden" value={v.stock} />
                    <input
                      name={"qty-" + v.id}
                      type="number"
                      min={0}
                      required
                      defaultValue={v.stock}
                    />
                  </label>
                </div>
              ))}
            </div>
          </Form>
        </div>
      ))}
      {!list.length && <p className="emptyList">تنوعی پیدا نشد.</p>}
    </div>
  );
}
export function CouponEditor({
  c,
  users,
}: {
  c?: Coupon;
  users: { id: string; phone: string }[];
}) {
  const [code, C] = useState(c?.id || "");
  const iso = (v?: Date | null) =>
    v ? new Date(+new Date(v) + 12600000).toISOString().slice(0, 16) : "";
  return (
    <Form op="coupon" label="ذخیره کد تخفیف">
      <div className="formGrid">
        <label>
          کد
          <input
            required
            name="id"
            value={code}
            readOnly={!!c}
            onChange={(e) => C(e.target.value)}
          />
          {!c && (
            <button
              type="button"
              onClick={() =>
                C("BL-" + crypto.randomUUID().slice(0, 8).toUpperCase())
              }
            >
              تولید خودکار
            </button>
          )}
        </label>
        <label>
          درصد
          <input
            name="percent"
            type="number"
            min={1}
            max={99}
            required
            defaultValue={c?.percent}
          />
        </label>
        <label>
          شروع به وقت ایران
          <input
            name="starts"
            type="datetime-local"
            defaultValue={iso(c?.starts)}
          />
        </label>
        <label>
          انقضا به وقت ایران
          <input
            name="ends"
            type="datetime-local"
            defaultValue={iso(c?.ends)}
          />
        </label>
        <label>
          سقف مصرف کل
          <input name="cap" type="number" min={1} defaultValue={c?.cap ?? ""} />
        </label>
        <label>
          سقف هر نفر
          <input
            name="perPerson"
            type="number"
            min={1}
            defaultValue={c?.perPerson ?? ""}
          />
        </label>
        <label>
          مخاطب
          <select name="target" defaultValue={c?.target || ""}>
            <option value="">همه مشتریان</option>
            {users.map((x) => (
              <option key={x.id} value={x.id}>
                {x.phone}
              </option>
            ))}
          </select>
        </label>
        <label>
          وضعیت
          <select
            name="active"
            defaultValue={c?.active === false ? "off" : "on"}
          >
            <option value="on">فعال</option>
            <option value="off">غیرفعال</option>
          </select>
        </label>
        <label>
          <input type="checkbox" name="visible" defaultChecked={c?.visible} />{" "}
          نمایش کد عمومی در حساب مشتری
        </label>
      </div>
    </Form>
  );
}
export function Analytics({
  sales,
}: {
  sales: {
    createdAt: Date;
    total: number;
    items: { name: string; qty: number; price: number }[];
  }[];
}) {
  const [days, D] = useState(30),
    now = Date.now(),
    span = days * 86400000;
  const group = (n: number) =>
    sales.filter(
      (o) =>
        +new Date(o.createdAt) > now - (n + 1) * span &&
        +new Date(o.createdAt) <= now - n * span,
    );
  const rows = group(0),
    sum = (a: typeof sales) => a.reduce((n, o) => n + o.total, 0),
    before = sum(group(1)),
    current = sum(rows);
  const sizes = new Map<string, number>();
  for (const o of rows)
    for (const x of o.items)
      sizes.set(x.name, (sizes.get(x.name) || 0) + x.qty);
  const pairs = [...sizes.entries()].sort((a, b) => b[1] - a[1]);
  return (
    <div className="pcard analytics">
      <div className="toolLine">
        <h3>تحلیل فروش پوشاک</h3>
        <select value={days} onChange={(e) => D(+e.target.value)}>
          {[7, 30, 90, 365].map((d) => (
            <option key={d} value={d}>
              {fa(d)} روز اخیر
            </option>
          ))}
        </select>
        <button
          onClick={(e) => printCard(e.currentTarget.closest(".analytics")!)}
        >
          چاپ گزارش
        </button>
        <Export file="sales" rows={[["کالا و تنوع", "تعداد"], ...pairs]} />
      </div>
      <div className="metricStrip">
        <div>
          فروش این دوره<b>{money(current)}</b>
        </div>
        <div>
          دوره قبل<b>{money(before)}</b>
        </div>
        <div>
          تغییر
          <b>
            {before
              ? fa(Math.round((current / before - 1) * 100)) + "٪"
              : "بدون مبنای مقایسه"}
          </b>
        </div>
      </div>
      <h3>فروش به تفکیک رنگ و سایز</h3>
      {pairs.map(([name, qty]) => (
        <div className="memberRow" key={name}>
          <span>{name}</span>
          <progress value={qty} max={pairs[0][1]} />
          {fa(qty)} عدد
        </div>
      ))}
    </div>
  );
}
