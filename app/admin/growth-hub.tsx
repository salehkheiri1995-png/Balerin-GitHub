"use client";
import { useMemo, useRef, useState } from "react";
import {
  Ban,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Mail,
  MapPin,
  Megaphone,
  Pencil,
  Percent,
  Plus,
  Save,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sliders,
  Sparkles,
  Tag,
  Trash2,
  UploadCloud,
  UserRound,
  Users,
  Wand2,
} from "lucide-react";
import { fa, money } from "../../money";

export type CustomerSummary = {
  id: string;
  name: string;
  phone: string;
  alternate: string;
  blocked: boolean;
  joined: string;
  orderCount: number;
  paidCount: number;
  totalSpent: number;
};

export type CustomerProfileData = CustomerSummary & {
  orders: {
    id: string;
    code: string;
    date: string;
    total: number;
    status: string;
    paid: boolean;
  }[];
  addresses: { id: string; detail: string; primary: boolean }[];
};

export type CouponItem = {
  id: string;
  percent: number;
  starts: string;
  ends: string;
  cap: number | null;
  perPerson: number | null;
  target: string | null;
  active: boolean;
  visible: boolean;
  expired: boolean;
};

export type CampaignItem = {
  id: string;
  title: string;
  body: string;
  image: string;
  mobile: string;
  codes: string;
  percent: number;
  priority: number;
  starts: string;
  ends: string;
  active: boolean;
};

export type AbandonedCartItem = {
  id: string;
  userId: string;
  userPhone: string;
  userName: string;
  touched: string;
  totalValue: number;
  items: {
    variantId: string;
    productName: string;
    productSlug: string;
    image: string;
    size: string;
    color: string;
    qty: number;
    unitPrice: number;
  }[];
};

export type NewsletterItem = {
  id: string;
  contact: string;
  date: string;
  isEmail: boolean;
};

function exportCsvFile(filename: string, rows: (string | number)[][]) {
  const safe = (v: string | number) => {
    const s = String(v ?? "");
    return (
      '"' + (/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replaceAll('"', '""') + '"'
    );
  };
  const csv = "\ufeff" + rows.map((r) => r.map(safe).join(",")).join("\n");
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* =========================================================
   1. Modern Customers Directory & Profile (tab=5)
   ========================================================= */
export function CustomerProfileView({
  customer,
}: {
  customer: CustomerProfileData;
}) {
  const [name, setName] = useState(customer.name || "");
  const [blocked, setBlocked] = useState(customer.blocked);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [errMsg, setErrMsg] = useState("");

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy("name");
    setErrMsg("");
    setStatusMsg("");
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          op: "customer",
          id: customer.id,
          name: name.trim(),
        }),
      });
      if (!res.ok) throw new Error();
      setStatusMsg("نام مشتری ذخیره شد ✓");
    } catch {
      setErrMsg("ذخیره نام مشتری انجام نشد.");
    } finally {
      setBusy("");
    }
  }

  async function sendNotice(e: React.FormEvent) {
    e.preventDefault();
    if (notice.trim().length < 2 || busy) return;
    if (!confirm("این اعلان داخلی به حساب این مشتری ارسال شود؟")) return;
    setBusy("notice");
    setErrMsg("");
    setStatusMsg("");
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          op: "broadcast",
          id: customer.id,
          body: notice.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrMsg(data.error || "ارسال اعلان انجام نشد.");
        return;
      }
      setNotice("");
      setStatusMsg("اعلان به حساب مشتری ارسال شد ✓");
    } catch {
      setErrMsg("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy("");
    }
  }

  async function toggleBlock() {
    if (busy) return;
    const next = !blocked;
    if (
      !confirm(
        next
          ? "این مشتری مسدود شود و از تمام دستگاه‌ها خارج گردد؟"
          : "مسدودی این مشتری برطرف شود؟",
      )
    )
      return;
    setBusy("block");
    setErrMsg("");
    setStatusMsg("");
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          op: "block",
          id: customer.id,
          blocked: next ? "on" : "off",
        }),
      });
      if (!res.ok) throw new Error();
      setBlocked(next);
      setStatusMsg(next ? "حساب مشتری مسدود شد." : "مسدودی حساب برطرف شد ✓");
    } catch {
      setErrMsg("تغییر وضعیت مسدودی انجام نشد.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="catShell">
      <div className="peTopBar">
        <div className="grAvatarHead">
          <div className="grAvatar">
            {(name || customer.phone || "م").slice(0, 1)}
          </div>
          <div>
            <div className="opsTitleRow">
              <h2>{name || "مشتری بدون نام"}</h2>
              <span className={"catStockPill " + (blocked ? "out" : "ok")}>
                {blocked ? "مسدود" : "فعال"}
              </span>
            </div>
            <small className="opsSubMeta">
              <bdi dir="ltr">{customer.phone}</bdi>
              {customer.alternate && (
                <>
                  <span>•</span>
                  <bdi dir="ltr">{customer.alternate}</bdi>
                </>
              )}
              <span>•</span>
              <span>عضویت: {customer.joined}</span>
            </small>
          </div>
        </div>
        <a className="outline" href="?tab=5">
          فهرست همه مشتریان ←
        </a>
      </div>

      {statusMsg && (
        <div className="catSuccessInline" role="status">
          <CheckCircle2 size={15} />
          {statusMsg}
        </div>
      )}
      {errMsg && (
        <div className="peErrorBox" role="alert">
          {errMsg}
        </div>
      )}

      <div className="catStats">
        <div className="catStat">
          <span>کل سفارش‌ها</span>
          <strong>{fa(customer.orderCount)}</strong>
        </div>
        <div className="catStat good">
          <span>پرداخت‌های موفق</span>
          <strong>{fa(customer.paidCount)}</strong>
        </div>
        <div className="catStat good">
          <span>مجموع خرید موفق</span>
          <strong>{money(customer.totalSpent)}</strong>
        </div>
        <div className="catStat">
          <span>نشانی‌های ثبت‌شده</span>
          <strong>{fa(customer.addresses.length)}</strong>
        </div>
      </div>

      <div className="peLayout">
        <div className="peMain">
          <section className="peCard">
            <div className="peCardHead">
              <div className="peCardTitle">
                <ShoppingBag size={18} />
                <h3>سفارش‌های مشتری</h3>
              </div>
              <span className="peTag">{fa(customer.orders.length)} سفارش</span>
            </div>
            {customer.orders.length === 0 ? (
              <p className="peSub">هنوز سفارشی ثبت نشده است.</p>
            ) : (
              <div className="peTableScroll">
                <table className="opsPayTable">
                  <thead>
                    <tr>
                      <th>شماره سفارش</th>
                      <th>تاریخ</th>
                      <th>مبلغ</th>
                      <th>وضعیت</th>
                      <th>مشاهده</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customer.orders.map((o) => (
                      <tr key={o.id}>
                        <td>
                          <strong dir="ltr">
                            #{o.code.slice(-8).toUpperCase()}
                          </strong>
                        </td>
                        <td>
                          <small>{o.date}</small>
                        </td>
                        <td>
                          <strong>{money(o.total)}</strong>
                        </td>
                        <td>
                          <span
                            className={
                              "catStockPill " + (o.paid ? "ok" : "low")
                            }
                          >
                            {o.status}
                          </span>
                        </td>
                        <td>
                          <a
                            className="outline opsTinyBtn"
                            href={"?tab=1&focus=" + o.id}
                          >
                            جزئیات
                            <ExternalLink size={13} />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="peCard">
            <div className="peCardHead">
              <div className="peCardTitle">
                <MapPin size={18} />
                <h3>آدرس‌های ذخیره‌شده</h3>
              </div>
            </div>
            {customer.addresses.length === 0 ? (
              <p className="peSub">نشانی ثبت نشده است.</p>
            ) : (
              <div className="catRevList">
                {customer.addresses.map((a) => (
                  <div key={a.id} className="catRevQuote">
                    <div className="opsTitleRow">
                      {a.primary && <span className="peTag discount">پیش‌فرض</span>}
                      <p>{a.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="peSide">
          <div className="peMain">
            <form className="peCard" onSubmit={saveName}>
              <h3>ویرایش مشخصات</h3>
              <label className="peField">
                <span>
                  نام و نام خانوادگی <span className="peReq">*</span>
                </span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="نام مشتری"
                />
              </label>
              <button
                type="submit"
                className="primary peSaveBtn"
                disabled={busy === "name" || !name.trim()}
              >
                <Save size={16} />
                {busy === "name" ? "در حال ذخیره…" : "ذخیره نام"}
              </button>
            </form>

            <form className="peCard" onSubmit={sendNotice}>
              <h3>ارسال اعلان به این مشتری</h3>
              <label className="peField">
                <span>
                  متن پیام <span className="peReq">*</span>
                </span>
                <textarea
                  rows={3}
                  minLength={2}
                  maxLength={800}
                  value={notice}
                  onChange={(e) => setNotice(e.target.value)}
                  placeholder="پیام اختصاصی در بخش اعلان‌های حساب مشتری…"
                />
              </label>
              <button
                type="submit"
                className="primary peSaveBtn"
                disabled={busy === "notice" || notice.trim().length < 2}
              >
                <Send size={16} />
                {busy === "notice" ? "ارسال…" : "ارسال اعلان"}
              </button>
            </form>

            <div className="peCard">
              <h3>وضعیت دسترسی حساب</h3>
              <p className="peSub">
                {blocked
                  ? "این حساب در حال حاضر مسدود است و امکان ورود یا خرید ندارد."
                  : "با مسدودسازی، نشست‌های فعال این مشتری بلافاصله بسته می‌شوند."}
              </p>
              <button
                type="button"
                className={blocked ? "primary peSaveBtn" : "peDeleteBtn"}
                disabled={busy === "block"}
                onClick={toggleBlock}
              >
                {blocked ? <ShieldCheck size={16} /> : <Ban size={16} />}
                {blocked
                  ? "رفع مسدودی حساب"
                  : "مسدودسازی و خروج از دستگاه‌ها"}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function CustomersManager({
  customers,
}: {
  customers: CustomerSummary[];
}) {
  const [term, setTerm] = useState("");
  const [filter, setFilter] = useState<"all" | "buyers" | "noOrder" | "blocked">(
    "all",
  );
  const [sort, setSort] = useState<"newest" | "spent" | "orders">("newest");

  const buyersCount = customers.filter((c) => c.paidCount > 0).length;
  const blockedCount = customers.filter((c) => c.blocked).length;
  const totalRevenue = customers.reduce((s, c) => s + c.totalSpent, 0);

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    const list = customers.filter((c) => {
      if (filter === "buyers" && c.paidCount === 0) return false;
      if (filter === "noOrder" && c.orderCount > 0) return false;
      if (filter === "blocked" && !c.blocked) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.alternate.toLowerCase().includes(q)
      );
    });
    const copy = [...list];
    if (sort === "spent") copy.sort((a, b) => b.totalSpent - a.totalSpent);
    else if (sort === "orders")
      copy.sort((a, b) => b.orderCount - a.orderCount);
    return copy;
  }, [customers, term, filter, sort]);

  return (
    <div className="catShell">
      <div className="catHeaderBar">
        <div className="catStats">
          <button
            type="button"
            className={"catStat" + (filter === "all" ? " on" : "")}
            onClick={() => setFilter("all")}
          >
            <span>کل مشتریان</span>
            <strong>{fa(customers.length)}</strong>
          </button>
          <button
            type="button"
            className={"catStat good" + (filter === "buyers" ? " on" : "")}
            onClick={() => setFilter("buyers")}
          >
            <span>خریداران (پرداخت موفق)</span>
            <strong>{fa(buyersCount)}</strong>
          </button>
          <div className="catStat good">
            <span>مجموع خرید مشتریان</span>
            <strong>{money(totalRevenue)}</strong>
          </div>
          <button
            type="button"
            className={"catStat danger" + (filter === "blocked" ? " on" : "")}
            onClick={() => setFilter("blocked")}
          >
            <span>حساب‌های مسدود</span>
            <strong>{fa(blockedCount)}</strong>
          </button>
        </div>
        <div className="catQuickLinks">
          <button
            type="button"
            className="outline"
            onClick={() =>
              exportCsvFile("customers.csv", [
                ["نام", "شناسه/موبایل", "تماس دوم", "سفارش", "پرداخت موفق", "جمع خرید", "وضعیت", "عضویت"],
                ...filtered.map((c) => [
                  c.name,
                  c.phone,
                  c.alternate,
                  c.orderCount,
                  c.paidCount,
                  c.totalSpent,
                  c.blocked ? "مسدود" : "فعال",
                  c.joined,
                ]),
              ])
            }
          >
            <Download size={15} />
            خروجی CSV مشتریان
          </button>
        </div>
      </div>

      <div className="catToolbar">
        <label className="catSearch">
          <Search size={17} />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="جستجوی نام، شماره موبایل یا ایمیل مشتری…"
          />
        </label>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
        >
          <option value="newest">جدیدترین عضویت</option>
          <option value="spent">بیشترین مبلغ خرید</option>
          <option value="orders">بیشترین تعداد سفارش</option>
        </select>
        <div className="catPills">
          {(
            [
              ["all", "همه"],
              ["buyers", "خریداران"],
              ["noOrder", "بدون سفارش"],
              ["blocked", "مسدود"],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              className={"peChip" + (filter === k ? " on" : "")}
              onClick={() => setFilter(k)}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="peCard catEmpty">
          <Users size={32} />
          <strong>مشتری با این فیلتر پیدا نشد.</strong>
        </div>
      ) : (
        <div className="peCard opsTableCard">
          <div className="peTableScroll">
            <table className="opsPayTable">
              <thead>
                <tr>
                  <th>مشتری</th>
                  <th>شماره / ایمیل</th>
                  <th>سفارش‌ها</th>
                  <th>جمع خرید موفق</th>
                  <th>وضعیت</th>
                  <th>عضویت</th>
                  <th>پرونده</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div className="grCellUser">
                        <span className="grMiniAv">
                          {(c.name || c.phone || "م").slice(0, 1)}
                        </span>
                        <strong>{c.name || "بدون نام"}</strong>
                      </div>
                    </td>
                    <td>
                      <bdi dir="ltr">{c.phone}</bdi>
                    </td>
                    <td>
                      {fa(c.orderCount)} سفارش ({fa(c.paidCount)} موفق)
                    </td>
                    <td>
                      <strong>{money(c.totalSpent)}</strong>
                    </td>
                    <td>
                      <span
                        className={"catStockPill " + (c.blocked ? "out" : "ok")}
                      >
                        {c.blocked ? "مسدود" : "فعال"}
                      </span>
                    </td>
                    <td>
                      <small>{c.joined}</small>
                    </td>
                    <td>
                      <a
                        className="primary opsTinyBtn"
                        href={"?tab=5&focus=" + c.id}
                      >
                        پرونده
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   2. Modern Coupons Manager (tab=6)
   ========================================================= */
function CouponFormCard({
  coupon,
  users,
  onDone,
  onCancel,
}: {
  coupon?: CouponItem;
  users: { id: string; phone: string }[];
  onDone: () => void;
  onCancel?: () => void;
}) {
  const isEdit = Boolean(coupon);
  const [code, setCode] = useState(coupon?.id || "");
  const [percent, setPercent] = useState(
    coupon ? String(coupon.percent) : "10",
  );
  const [starts, setStarts] = useState(coupon?.starts || "");
  const [ends, setEnds] = useState(coupon?.ends || "");
  const [cap, setCap] = useState(coupon?.cap ? String(coupon.cap) : "");
  const [perPerson, setPerPerson] = useState(
    coupon?.perPerson ? String(coupon.perPerson) : "",
  );
  const [target, setTarget] = useState(coupon?.target || "");
  const [active, setActive] = useState(coupon ? coupon.active : true);
  const [visible, setVisible] = useState(coupon ? coupon.visible : false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!code.trim()) return setErr("کد تخفیف (*) را وارد کنید.");
    const pct = Number(percent);
    if (!pct || pct < 1 || pct > 99)
      return setErr("درصد تخفیف (*) باید بین ۱ تا ۹۹ باشد.");
    setErr("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          op: "coupon",
          id: code.trim().toUpperCase(),
          percent: String(Math.floor(pct)),
          starts,
          ends,
          cap,
          perPerson,
          target,
          active: active ? "on" : "off",
          visible: visible ? "on" : "off",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "ذخیره کد تخفیف انجام نشد. بازه زمانی و مقادیر را بررسی کنید.");
        setBusy(false);
        return;
      }
      onDone();
    } catch {
      setErr("ارتباط با سرور برقرار نشد.");
      setBusy(false);
    }
  }

  return (
    <form className="peCard" onSubmit={submit}>
      <div className="peCardHead">
        <div className="peCardTitle">
          <Percent size={18} />
          <h3>{isEdit ? `ویرایش کد ${coupon?.id}` : "ساخت کد تخفیف جدید"}</h3>
        </div>
        {onCancel && (
          <button type="button" className="outline" onClick={onCancel}>
            بستن ×
          </button>
        )}
      </div>

      {err && (
        <div className="peErrorBox" role="alert">
          {err}
        </div>
      )}

      <div className="peGrid2">
        <div className="peField">
          <span className="peLabelRow">
            <span>
              کد تخفیف <span className="peReq">*</span>
            </span>
            {!isEdit && (
              <button
                type="button"
                className="peMiniBtn"
                onClick={() =>
                  setCode(
                    "BL-" +
                      Math.random().toString(36).slice(2, 8).toUpperCase(),
                  )
                }
              >
                <Wand2 size={13} />
                تولید خودکار
              </button>
            )}
          </span>
          <input
            dir="ltr"
            readOnly={isEdit}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="مثلاً BALERIN20"
            required
          />
        </div>

        <div className="peField">
          <span>
            درصد تخفیف (۱ تا ۹۹) <span className="peReq">*</span>
          </span>
          <input
            type="number"
            dir="ltr"
            min={1}
            max={99}
            value={percent}
            onChange={(e) => setPercent(e.target.value)}
            required
          />
          <div className="peChips">
            {[5, 10, 15, 20, 25, 30, 50].map((n) => (
              <button
                key={n}
                type="button"
                className={"peChip" + (Number(percent) === n ? " on" : "")}
                onClick={() => setPercent(String(n))}
              >
                {fa(n)}٪
              </button>
            ))}
          </div>
        </div>

        <label className="peField">
          <span>
            شروع به وقت تهران <em className="peOpt">(اختیاری)</em>
          </span>
          <input
            type="datetime-local"
            dir="ltr"
            value={starts}
            onChange={(e) => setStarts(e.target.value)}
          />
        </label>

        <label className="peField">
          <span>
            انقضا به وقت تهران <em className="peOpt">(اختیاری)</em>
          </span>
          <input
            type="datetime-local"
            dir="ltr"
            value={ends}
            onChange={(e) => setEnds(e.target.value)}
          />
        </label>

        <label className="peField">
          <span>
            سقف مصرف کل <em className="peOpt">(اختیاری · خالی = نامحدود)</em>
          </span>
          <input
            type="number"
            dir="ltr"
            min={1}
            value={cap}
            onChange={(e) => setCap(e.target.value)}
            placeholder="مثلاً 100"
          />
        </label>

        <label className="peField">
          <span>
            سقف مصرف هر نفر <em className="peOpt">(اختیاری)</em>
          </span>
          <input
            type="number"
            dir="ltr"
            min={1}
            value={perPerson}
            onChange={(e) => setPerPerson(e.target.value)}
            placeholder="مثلاً 1"
          />
        </label>

        <label className="peField">
          <span>
            مخاطب کد <em className="peOpt">(اختیاری)</em>
          </span>
          <select value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="">همه مشتریان</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                اختصاصی: {u.phone}
              </option>
            ))}
          </select>
        </label>

        <label className="peField">
          <span>وضعیت کد</span>
          <select
            value={active ? "on" : "off"}
            onChange={(e) => setActive(e.target.value === "on")}
          >
            <option value="on">فعال</option>
            <option value="off">غیرفعال</option>
          </select>
        </label>
      </div>

      <label className="catRevToggle">
        <input
          type="checkbox"
          checked={visible}
          onChange={(e) => setVisible(e.target.checked)}
        />
        <span>نمایش این کد عمومی در بخش تخفیف‌های حساب کاربری مشتریان</span>
      </label>

      <div className="catBulkFoot">
        <button type="submit" className="primary" disabled={busy}>
          <Save size={16} />
          {busy ? "در حال ذخیره…" : isEdit ? "ذخیره تغییرات کد" : "ساخت کد تخفیف"}
        </button>
      </div>
    </form>
  );
}

export function CouponsManager({
  coupons,
  users,
}: {
  coupons: CouponItem[];
  users: { id: string; phone: string }[];
}) {
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "inactive">("all");
  const [term, setTerm] = useState("");
  const [err, setErr] = useState("");

  const activeCount = coupons.filter((c) => c.active && !c.expired).length;
  const publicCount = coupons.filter((c) => c.visible && c.active).length;

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    return coupons.filter((c) => {
      if (filter === "active" && (!c.active || c.expired)) return false;
      if (filter === "inactive" && c.active && !c.expired) return false;
      if (!q) return true;
      return c.id.toLowerCase().includes(q);
    });
  }, [coupons, filter, term]);

  async function removeCoupon(id: string) {
    if (!confirm(`کد تخفیف «${id}» حذف شود؟`)) return;
    setErr("");
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ op: "dropCoupon", id }),
      });
      if (!res.ok) throw new Error();
      location.reload();
    } catch {
      setErr("حذف کد تخفیف انجام نشد.");
    }
  }

  return (
    <div className="catShell">
      <div className="catHeaderBar">
        <div className="catStats">
          <button
            type="button"
            className={"catStat" + (filter === "all" ? " on" : "")}
            onClick={() => setFilter("all")}
          >
            <span>کل کدهای تخفیف</span>
            <strong>{fa(coupons.length)}</strong>
          </button>
          <button
            type="button"
            className={"catStat good" + (filter === "active" ? " on" : "")}
            onClick={() => setFilter("active")}
          >
            <span>فعال و معتبر</span>
            <strong>{fa(activeCount)}</strong>
          </button>
          <div className="catStat">
            <span>نمایش در حساب مشتری</span>
            <strong>{fa(publicCount)}</strong>
          </div>
          <button
            type="button"
            className={"catStat warn" + (filter === "inactive" ? " on" : "")}
            onClick={() => setFilter("inactive")}
          >
            <span>غیرفعال / منقضی</span>
            <strong>{fa(coupons.length - activeCount)}</strong>
          </button>
        </div>
        <div className="catQuickLinks">
          <button
            type="button"
            className="primary"
            onClick={() => {
              setCreating((v) => !v);
              setEditingId(null);
            }}
          >
            <Plus size={17} />
            {creating ? "بستن فرم ساخت" : "ساخت کد تخفیف جدید"}
          </button>
        </div>
      </div>

      {err && (
        <div className="peErrorBox" role="alert">
          {err}
        </div>
      )}

      {creating && (
        <CouponFormCard
          users={users}
          onDone={() => location.reload()}
          onCancel={() => setCreating(false)}
        />
      )}

      <div className="catToolbar">
        <label className="catSearch">
          <Search size={17} />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="جستجوی کد تخفیف…"
          />
        </label>
        <div className="catPills">
          {(
            [
              ["all", "همه"],
              ["active", "فعال"],
              ["inactive", "غیرفعال / منقضی"],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              className={"peChip" + (filter === k ? " on" : "")}
              onClick={() => setFilter(k)}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="peCard catEmpty">
          <Tag size={32} />
          <strong>کد تخفیفی برای نمایش وجود ندارد.</strong>
        </div>
      ) : (
        <div className="grCouponGrid">
          {filtered.map((c) => {
            if (editingId === c.id) {
              return (
                <div key={c.id} className="peSpan2">
                  <CouponFormCard
                    coupon={c}
                    users={users}
                    onDone={() => location.reload()}
                    onCancel={() => setEditingId(null)}
                  />
                </div>
              );
            }
            const targetPhone = c.target
              ? users.find((u) => u.id === c.target)?.phone || "مشتری خاص"
              : "همه مشتریان";
            return (
              <div key={c.id} className="peCard grCouponCard">
                <div className="invModernHead">
                  <div className="grCouponCode">
                    <strong dir="ltr">{c.id}</strong>
                    <button
                      type="button"
                      className="peMiniBtn"
                      onClick={() => {
                        navigator.clipboard?.writeText(c.id).catch(() => {});
                        setCopiedId(c.id);
                        setTimeout(() => setCopiedId(""), 1500);
                      }}
                    >
                      {copiedId === c.id ? <Check size={13} /> : <Copy size={13} />}
                      {copiedId === c.id ? "کپی شد" : "کپی"}
                    </button>
                  </div>
                  <span className="grPctBadge">{fa(c.percent)}٪</span>
                </div>

                <div className="peChips">
                  <span
                    className={
                      "catStockPill " +
                      (!c.active ? "out" : c.expired ? "low" : "ok")
                    }
                  >
                    {!c.active ? "غیرفعال" : c.expired ? "منقضی‌شده" : "فعال"}
                  </span>
                  <span className="peTag">{targetPhone}</span>
                  {c.visible && <span className="peTag discount">عمومی</span>}
                  {c.cap && <span className="peTag">سقف کل: {fa(c.cap)}</span>}
                  {c.perPerson && (
                    <span className="peTag">هر نفر: {fa(c.perPerson)}</span>
                  )}
                </div>

                {(c.starts || c.ends) && (
                  <small className="peHint">
                    <Calendar size={13} style={{ display: "inline", verticalAlign: "middle" }} />{" "}
                    {c.starts ? `شروع: ${c.starts.replace("T", " ")}` : ""}{" "}
                    {c.ends ? `• پایان: ${c.ends.replace("T", " ")}` : ""}
                  </small>
                )}

                <div className="catProdActions">
                  <button
                    type="button"
                    className="outline catEditBtn"
                    onClick={() => {
                      setEditingId(c.id);
                      setCreating(false);
                    }}
                  >
                    <Pencil size={14} />
                    ویرایش
                  </button>
                  <button
                    type="button"
                    className="peRowDel"
                    title="حذف کد تخفیف"
                    onClick={() => void removeCoupon(c.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   3. Modern Campaigns Manager (tab=16)
   ========================================================= */
function CampaignFormCard({
  campaign,
  products,
  onDone,
  onCancel,
}: {
  campaign?: CampaignItem;
  products: { slug: string; name: string; image: string }[];
  onDone: () => void;
  onCancel?: () => void;
}) {
  const isEdit = Boolean(campaign);
  const [title, setTitle] = useState(campaign?.title || "");
  const [body, setBody] = useState(campaign?.body || "");
  const [percent, setPercent] = useState(
    campaign ? String(campaign.percent) : "15",
  );
  const [image, setImage] = useState(campaign?.image || "");
  const [mobile, setMobile] = useState(campaign?.mobile || "");
  const [starts, setStarts] = useState(campaign?.starts || "");
  const [ends, setEnds] = useState(campaign?.ends || "");
  const [priority, setPriority] = useState(String(campaign?.priority || 0));
  const [active, setActive] = useState(campaign?.active ?? true);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() =>
    (campaign?.codes || "").split(/[,،\s]+/).filter(Boolean),
  );
  const [prodTerm, setProdTerm] = useState("");
  const [uploading, setUploading] = useState<"" | "desktop" | "mobile">("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const deskRef = useRef<HTMLInputElement>(null);
  const mobRef = useRef<HTMLInputElement>(null);

  const visibleProds = useMemo(() => {
    const q = prodTerm.trim().toLowerCase();
    return q
      ? products.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.slug.toLowerCase().includes(q),
        )
      : products;
  }, [products, prodTerm]);

  async function uploadPhoto(file: File, which: "desktop" | "mobile") {
    setUploading(which);
    setErr("");
    try {
      const r = await fetch("/api/admin/image", { method: "POST", body: file });
      if (!r.ok) throw new Error();
      const { url } = await r.json();
      if (which === "desktop") setImage(url);
      else setMobile(url);
    } catch {
      setErr("آپلود تصویر انجام نشد.");
    } finally {
      setUploading("");
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || uploading) return;
    if (!title.trim()) return setErr("عنوان کمپین (*) را وارد کنید.");
    const pct = Number(percent);
    if (pct < 0 || pct > 99)
      return setErr("درصد تخفیف باید بین ۰ تا ۹۹ باشد.");
    setErr("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          op: "content",
          id: campaign?.id || "",
          kind: "campaign",
          title: title.trim(),
          body: body.trim(),
          image: image.trim(),
          mobile: mobile.trim(),
          codes: selectedSlugs.join(" "),
          percent: String(Math.floor(pct)),
          priority: String(Math.max(0, Number(priority) || 0)),
          starts,
          ends,
          active: active ? "on" : "off",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "ذخیره کمپین انجام نشد. بازه زمانی و اطلاعات را بررسی کنید.");
        setBusy(false);
        return;
      }
      onDone();
    } catch {
      setErr("ارتباط با سرور برقرار نشد.");
      setBusy(false);
    }
  }

  return (
    <form className="peCard" onSubmit={submit}>
      <div className="peCardHead">
        <div className="peCardTitle">
          <Megaphone size={18} />
          <h3>{isEdit ? `ویرایش کمپین: ${campaign?.title}` : "ساخت کمپین فروش جدید"}</h3>
        </div>
        {onCancel && (
          <button type="button" className="outline" onClick={onCancel}>
            بستن ×
          </button>
        )}
      </div>

      {err && (
        <div className="peErrorBox" role="alert">
          {err}
        </div>
      )}

      <div className="peGrid2">
        <label className="peField">
          <span>
            عنوان کمپین <span className="peReq">*</span>
          </span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مثلاً حراج پایان فصل زمستان"
            required
          />
        </label>

        <div className="peField">
          <span>
            درصد تخفیف کمپین <span className="peReq">*</span>
          </span>
          <input
            type="number"
            dir="ltr"
            min={0}
            max={99}
            value={percent}
            onChange={(e) => setPercent(e.target.value)}
            required
          />
          <div className="peChips">
            {[10, 15, 20, 25, 30, 40, 50].map((n) => (
              <button
                key={n}
                type="button"
                className={"peChip" + (Number(percent) === n ? " on" : "")}
                onClick={() => setPercent(String(n))}
              >
                {fa(n)}٪
              </button>
            ))}
          </div>
        </div>

        <label className="peField peSpan2">
          <span>
            متن معرفی کمپین <em className="peOpt">(اختیاری)</em>
          </span>
          <textarea
            rows={2}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="توضیح کوتاه برای نمایش در صفحه کمپین…"
          />
        </label>

        <div className="peField">
          <span>
            تصویر دسکتاپ <em className="peOpt">(تبدیل خودکار به WebP)</em>
          </span>
          <div className="grImgRow">
            {image && <img src={image} alt="" />}
            <input
              dir="ltr"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="/media/… یا آپلود"
            />
            <button
              type="button"
              className="outline"
              disabled={uploading === "desktop"}
              onClick={() => deskRef.current?.click()}
            >
              <UploadCloud size={15} />
              {uploading === "desktop" ? "آپلود…" : "آپلود"}
            </button>
            <input
              ref={deskRef}
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) void uploadPhoto(f, "desktop");
              }}
            />
          </div>
        </div>

        <div className="peField">
          <span>
            تصویر موبایل <em className="peOpt">(اختیاری · WebP)</em>
          </span>
          <div className="grImgRow">
            {mobile && <img src={mobile} alt="" />}
            <input
              dir="ltr"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="/media/… یا آپلود"
            />
            <button
              type="button"
              className="outline"
              disabled={uploading === "mobile"}
              onClick={() => mobRef.current?.click()}
            >
              <UploadCloud size={15} />
              {uploading === "mobile" ? "آپلود…" : "آپلود"}
            </button>
            <input
              ref={mobRef}
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) void uploadPhoto(f, "mobile");
              }}
            />
          </div>
        </div>

        <label className="peField">
          <span>
            شروع به وقت تهران <em className="peOpt">(اختیاری)</em>
          </span>
          <input
            type="datetime-local"
            dir="ltr"
            value={starts}
            onChange={(e) => setStarts(e.target.value)}
          />
        </label>

        <label className="peField">
          <span>
            پایان به وقت تهران <em className="peOpt">(اختیاری)</em>
          </span>
          <input
            type="datetime-local"
            dir="ltr"
            value={ends}
            onChange={(e) => setEnds(e.target.value)}
          />
        </label>
      </div>

      <div className="peQuickBox">
        <div className="invModernHead">
          <div>
            <strong>محصولات مشمول کمپین</strong>
            <small className="peHint" style={{ display: "block" }}>
              {selectedSlugs.length === 0
                ? "خالی = این تخفیف روی همه محصولات فروشگاه اعمال می‌شود."
                : `${fa(selectedSlugs.length)} محصول انتخاب شده است.`}
            </small>
          </div>
          {selectedSlugs.length > 0 && (
            <button
              type="button"
              className="peMiniBtn"
              onClick={() => setSelectedSlugs([])}
            >
              اعمال روی همه محصولات (پاک‌کردن انتخاب)
            </button>
          )}
        </div>
        <label className="catSearch">
          <Search size={16} />
          <input
            value={prodTerm}
            onChange={(e) => setProdTerm(e.target.value)}
            placeholder="جستجوی محصول برای افزودن به کمپین…"
          />
        </label>
        <div className="catSelectGrid">
          {visibleProds.map((p) => {
            const on = selectedSlugs.includes(p.slug);
            return (
              <label key={p.slug} className={"catPickCard" + (on ? " on" : "")}>
                <input
                  type="checkbox"
                  checked={on}
                  onChange={(e) =>
                    setSelectedSlugs((prev) =>
                      e.target.checked
                        ? [...prev, p.slug]
                        : prev.filter((s) => s !== p.slug),
                    )
                  }
                />
                <img src={p.image || "/brand.webp"} alt="" />
                <div>
                  <strong>{p.name}</strong>
                  <small dir="ltr">{p.slug}</small>
                </div>
              </label>
            );
          })}
        </div>
      </div>

      <div className="catRevFoot">
        <label className="catRevToggle">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
          />
          <span>انتشار و فعال‌سازی کمپین در فروشگاه</span>
        </label>
        <button type="submit" className="primary" disabled={busy || Boolean(uploading)}>
          <Save size={16} />
          {busy ? "در حال ذخیره…" : isEdit ? "ذخیره تغییرات کمپین" : "ساخت و انتشار کمپین"}
        </button>
      </div>
    </form>
  );
}

export function CampaignsManager({
  campaigns,
  products,
  initialCreate = false,
  initialFocus = "",
}: {
  campaigns: CampaignItem[];
  products: { slug: string; name: string; image: string }[];
  initialCreate?: boolean;
  initialFocus?: string;
}) {
  const [creating, setCreating] = useState(initialCreate);
  const [editingId, setEditingId] = useState<string | null>(
    initialFocus || null,
  );
  const [err, setErr] = useState("");

  const activeCount = campaigns.filter((c) => c.active).length;

  async function eraseCampaign(c: CampaignItem) {
    if (!confirm(`کمپین «${c.title}» حذف شود؟`)) return;
    setErr("");
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ op: "erase", id: c.id }),
      });
      if (!res.ok) throw new Error();
      location.reload();
    } catch {
      setErr("حذف کمپین انجام نشد.");
    }
  }

  return (
    <div className="catShell">
      <div className="catHeaderBar">
        <div className="catStats">
          <div className="catStat">
            <span>کل کمپین‌ها</span>
            <strong>{fa(campaigns.length)}</strong>
          </div>
          <div className="catStat good">
            <span>کمپین‌های فعال</span>
            <strong>{fa(activeCount)}</strong>
          </div>
          <div className="catStat warn">
            <span>متوقف / پیش‌نویس</span>
            <strong>{fa(campaigns.length - activeCount)}</strong>
          </div>
        </div>
        <div className="catQuickLinks">
          <button
            type="button"
            className="primary"
            onClick={() => {
              setCreating((v) => !v);
              setEditingId(null);
            }}
          >
            <Plus size={17} />
            {creating ? "بستن فرم کمپین" : "ساخت کمپین جدید"}
          </button>
          <a className="outline" href="?tab=33">
            چیدمان ویترین صفحه اصلی ←
          </a>
        </div>
      </div>

      {err && (
        <div className="peErrorBox" role="alert">
          {err}
        </div>
      )}

      {creating && (
        <CampaignFormCard
          products={products}
          onDone={() => location.reload()}
          onCancel={() => setCreating(false)}
        />
      )}

      {campaigns.length === 0 && !creating ? (
        <div className="peCard catEmpty">
          <Megaphone size={32} />
          <strong>هنوز کمپین فروشی ساخته نشده است.</strong>
          <button
            type="button"
            className="primary"
            onClick={() => setCreating(true)}
          >
            + ساخت اولین کمپین
          </button>
        </div>
      ) : (
        <div className="catRevList">
          {campaigns.map((c) => {
            if (editingId === c.id) {
              return (
                <CampaignFormCard
                  key={c.id}
                  campaign={c}
                  products={products}
                  onDone={() => location.reload()}
                  onCancel={() => setEditingId(null)}
                />
              );
            }
            const prodCount = c.codes.split(/[,،\s]+/).filter(Boolean).length;
            return (
              <div key={c.id} className="peCard">
                <div className="invModernHead">
                  <div className="invProdInfo">
                    {c.image && <img src={c.image} alt={c.title} />}
                    <div>
                      <strong>{c.title}</strong>
                      <small>
                        تخفیف {fa(c.percent)}٪ •{" "}
                        {prodCount ? `${fa(prodCount)} محصول انتخابی` : "همه محصولات فروشگاه"}
                        {c.ends ? ` • پایان: ${c.ends.replace("T", " ")}` : ""}
                      </small>
                    </div>
                  </div>
                  <div className="invHeadActions">
                    <span className={"catPubBadge inline" + (c.active ? " on" : "")}>
                      {c.active ? "فعال" : "غیرفعال"}
                    </span>
                    <a
                      className="outline opsTinyBtn"
                      href={"/collection/" + c.id}
                      target="_blank"
                    >
                      صفحه کمپین
                      <ExternalLink size={13} />
                    </a>
                    <a
                      className="outline opsTinyBtn"
                      href={"?tab=35&stage=collection&focus=" + c.id}
                    >
                      <Sliders size={13} />
                      تنظیم صفحه
                    </a>
                    <button
                      type="button"
                      className="primary opsTinyBtn"
                      onClick={() => {
                        setEditingId(c.id);
                        setCreating(false);
                      }}
                    >
                      <Pencil size={13} />
                      ویرایش
                    </button>
                    <button
                      type="button"
                      className="peRowDel"
                      title="حذف کمپین"
                      onClick={() => void eraseCampaign(c)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
                {c.body && <p className="peSub">{c.body}</p>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   4. Modern Abandoned Carts Manager (tab=18)
   ========================================================= */
export function AbandonedCartsManager({
  carts,
}: {
  carts: AbandonedCartItem[];
}) {
  const [term, setTerm] = useState("");
  const [remindingId, setRemindingId] = useState<string | null>(null);
  const [reminderText, setReminderText] = useState(
    "کالاهای انتخابی شما هنوز در سبد خرید بالرین منتظرتان هستند؛ پیش از اتمام موجودی سفارش خود را تکمیل کنید.",
  );
  const [busy, setBusy] = useState(false);
  const [sentIds, setSentIds] = useState<string[]>([]);
  const [err, setErr] = useState("");

  const totalItems = carts.reduce(
    (s, c) => s + c.items.reduce((n, i) => n + i.qty, 0),
    0,
  );
  const totalValue = carts.reduce((s, c) => s + c.totalValue, 0);

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    if (!q) return carts;
    return carts.filter(
      (c) =>
        c.userPhone.toLowerCase().includes(q) ||
        c.userName.toLowerCase().includes(q) ||
        c.items.some((x) => x.productName.toLowerCase().includes(q)),
    );
  }, [carts, term]);

  async function sendReminder(cart: AbandonedCartItem) {
    if (busy || reminderText.trim().length < 2) return;
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          op: "broadcast",
          id: cart.userId,
          body: reminderText.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "ارسال یادآور انجام نشد.");
        return;
      }
      setSentIds((prev) => [...prev, cart.id]);
      setRemindingId(null);
    } catch {
      setErr("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="catShell">
      <div className="peTopBar">
        <div>
          <span className="peBadge">
            <ShoppingCart size={14} />
            بازیابی فروش
          </span>
          <h2>سبدهای خرید رهاشده (بیش از ۲۴ ساعت بدون تغییر)</h2>
          <p className="peSub">
            می‌توانید برای این مشتریان مستقیم یک اعلان یادآوری به حساب کاربریشان
            ارسال کنید.
          </p>
        </div>
      </div>

      <div className="catStats">
        <div className="catStat warn">
          <span>سبدهای رهاشده</span>
          <strong>{fa(carts.length)}</strong>
        </div>
        <div className="catStat">
          <span>تعداد کل اقلام</span>
          <strong>{fa(totalItems)} عدد</strong>
        </div>
        <div className="catStat good">
          <span>ارزش فروش بالقوه</span>
          <strong>{money(totalValue)}</strong>
        </div>
      </div>

      {err && (
        <div className="peErrorBox" role="alert">
          {err}
        </div>
      )}

      {carts.length > 0 && (
        <div className="catToolbar">
          <label className="catSearch">
            <Search size={17} />
            <input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="جستجوی مشتری یا نام کالای داخل سبد…"
            />
          </label>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="peCard catEmpty">
          <ShoppingCart size={32} />
          <strong>فعلاً سبد خرید رهاشده‌ای (بیش از ۲۴ ساعت) وجود ندارد.</strong>
        </div>
      ) : (
        <div className="catRevList">
          {filtered.map((c) => {
            const sent = sentIds.includes(c.id);
            return (
              <div key={c.id} className="peCard">
                <div className="invModernHead">
                  <div className="opsCardHeadInfo">
                    <div className="opsTitleRow">
                      <a href={"?tab=5&focus=" + c.userId} dir="ltr">
                        {c.userPhone}
                      </a>
                      {c.userName && <strong>({c.userName})</strong>}
                      <span className="peTag discount">
                        {money(c.totalValue)}
                      </span>
                    </div>
                    <small className="opsSubMeta">
                      آخرین تغییر سبد: {c.touched}
                    </small>
                  </div>
                  <div className="invHeadActions">
                    {sent ? (
                      <span className="catSuccessInline">
                        <CheckCircle2 size={14} /> یادآور ارسال شد
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="primary opsTinyBtn"
                        onClick={() =>
                          setRemindingId(remindingId === c.id ? null : c.id)
                        }
                      >
                        <Bell size={14} />
                        ارسال یادآور به مشتری
                      </button>
                    )}
                  </div>
                </div>

                <div className="grCartItems">
                  {c.items.map((item) => (
                    <a
                      key={item.variantId}
                      className="grCartChip"
                      href={"/product/" + item.productSlug}
                      target="_blank"
                    >
                      <img src={item.image || "/brand.webp"} alt="" />
                      <div>
                        <strong>{item.productName}</strong>
                        <small>
                          {item.color} • {item.size} × {fa(item.qty)}
                        </small>
                      </div>
                    </a>
                  ))}
                </div>

                {remindingId === c.id && (
                  <div className="opsReplyForm">
                    <label className="peField">
                      <span>متن یادآور داخلی</span>
                      <textarea
                        rows={2}
                        value={reminderText}
                        onChange={(e) => setReminderText(e.target.value)}
                      />
                    </label>
                    <div className="catInlineBtns">
                      <button
                        type="button"
                        className="primary"
                        disabled={busy}
                        onClick={() => void sendReminder(c)}
                      >
                        <Send size={14} />
                        {busy ? "ارسال…" : "تأیید و ارسال"}
                      </button>
                      <button
                        type="button"
                        className="outline"
                        onClick={() => setRemindingId(null)}
                      >
                        انصراف
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   5. Modern Newsletter Subscribers Manager (tab=20)
   ========================================================= */
export function NewsletterManager({
  subscribers,
}: {
  subscribers: NewsletterItem[];
}) {
  const [list, setList] = useState(subscribers);
  const [filter, setFilter] = useState<"all" | "phone" | "email">("all");
  const [term, setTerm] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [err, setErr] = useState("");

  const emailCount = list.filter((s) => s.isEmail).length;
  const phoneCount = list.length - emailCount;

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    return list.filter((s) => {
      if (filter === "email" && !s.isEmail) return false;
      if (filter === "phone" && s.isEmail) return false;
      if (!q) return true;
      return s.contact.toLowerCase().includes(q);
    });
  }, [list, filter, term]);

  async function removeMember(m: NewsletterItem) {
    if (!confirm(`عضو «${m.contact}» از خبرنامه حذف شود؟`)) return;
    setBusyId(m.id);
    setErr("");
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ op: "dropMember", id: m.id }),
      });
      if (!res.ok) throw new Error();
      setList((prev) => prev.filter((x) => x.id !== m.id));
    } catch {
      setErr("حذف عضو انجام نشد.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="catShell">
      <div className="catHeaderBar">
        <div className="catStats">
          <button
            type="button"
            className={"catStat" + (filter === "all" ? " on" : "")}
            onClick={() => setFilter("all")}
          >
            <span>کل اعضای خبرنامه</span>
            <strong>{fa(list.length)}</strong>
          </button>
          <button
            type="button"
            className={"catStat good" + (filter === "phone" ? " on" : "")}
            onClick={() => setFilter("phone")}
          >
            <span>اعضای موبایلی</span>
            <strong>{fa(phoneCount)}</strong>
          </button>
          <button
            type="button"
            className={"catStat" + (filter === "email" ? " on" : "")}
            onClick={() => setFilter("email")}
          >
            <span>اعضای ایمیلی</span>
            <strong>{fa(emailCount)}</strong>
          </button>
        </div>
        <div className="catQuickLinks">
          <button
            type="button"
            className="outline"
            disabled={!filtered.length}
            onClick={() =>
              exportCsvFile("newsletter.csv", [
                ["شناسه تماس", "نوع", "تاریخ عضویت"],
                ...filtered.map((s) => [
                  s.contact,
                  s.isEmail ? "ایمیل" : "موبایل",
                  s.date,
                ]),
              ])
            }
          >
            <Download size={15} />
            خروجی CSV اعضا
          </button>
        </div>
      </div>

      <div className="catToolbar">
        <label className="catSearch">
          <Search size={17} />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="جستجوی شماره موبایل یا ایمیل…"
          />
        </label>
        <div className="catPills">
          {(
            [
              ["all", "همه"],
              ["phone", "موبایل"],
              ["email", "ایمیل"],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              className={"peChip" + (filter === k ? " on" : "")}
              onClick={() => setFilter(k)}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {err && (
        <div className="peErrorBox" role="alert">
          {err}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="peCard catEmpty">
          <Mail size={32} />
          <strong>فعلاً عضوی در خبرنامه ثبت نشده است.</strong>
        </div>
      ) : (
        <div className="peCard opsTableCard">
          <div className="peTableScroll">
            <table className="opsPayTable">
              <thead>
                <tr>
                  <th>شماره یا ایمیل</th>
                  <th>نوع</th>
                  <th>تاریخ عضویت</th>
                  <th>حذف</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <strong dir="ltr">{m.contact}</strong>
                    </td>
                    <td>
                      <span className="peTag">
                        {m.isEmail ? "ایمیل" : "موبایل"}
                      </span>
                    </td>
                    <td>
                      <small>{m.date}</small>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="peRowDel"
                        disabled={busyId === m.id}
                        title="حذف از خبرنامه"
                        onClick={() => void removeMember(m)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
