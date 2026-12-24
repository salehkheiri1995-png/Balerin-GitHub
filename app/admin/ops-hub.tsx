"use client";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  Headphones,
  Inbox,
  Layers,
  Mail,
  MessageSquare,
  RotateCcw,
  Search,
  Send,
  Settings,
  ShoppingBag,
  Users,
} from "lucide-react";
import { fa, money } from "../../money";

type TicketMessage = {
  id: string;
  body: string;
  fromAdmin: boolean;
  date: string;
};

type TicketItem = {
  id: string;
  userId: string;
  phone: string;
  department: string;
  subject: string;
  orderCode: string;
  date: string;
  done: boolean;
  body: string;
  replies: TicketMessage[];
};

type AlertTile = {
  key: string;
  label: string;
  count: number;
  tab: number;
  tone: "warn" | "danger" | "info";
};

type FeedbackItem = {
  id: string;
  contact: string;
  body: string;
  date: string;
  done: boolean;
};

type ReturnItem = {
  id: string;
  orderId: string;
  orderCode: string;
  userId: string;
  phone: string;
  status: string;
  reason: string;
  method: string;
  note: string;
  total: number;
  items: string[];
  date: string;
};

type PaymentItem = {
  id: string;
  orderId: string;
  orderCode: string;
  provider: string;
  amount: number;
  reference: string | null;
  date: string;
};

/* =========================================================
   1. Modern Support Tickets Manager (tab=29)
   ========================================================= */
function TicketThreadCard({
  item,
  onAnswered,
}: {
  item: TicketItem;
  onAnswered: (id: string, replyText: string) => void;
}) {
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [okMsg, setOkMsg] = useState("");

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const text = reply.trim();
    if (text.length < 2) {
      setErr("متن پاسخ باید حداقل ۲ کاراکتر باشد.");
      return;
    }
    setErr("");
    setOkMsg("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ op: "answerTicket", id: item.id, reply: text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "ارسال پاسخ انجام نشد.");
        return;
      }
      setReply("");
      onAnswered(item.id, text);
      setOkMsg("پاسخ ثبت و به مشتری اطلاع‌رسانی شد ✓");
    } catch {
      setErr("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={"peCard opsCard" + (item.done ? "" : " urgent")}>
      <div className="invModernHead">
        <div className="opsCardHeadInfo">
          <div className="opsTitleRow">
            <strong>{item.subject || "تیکت پشتیبانی"}</strong>
            <span className="peTag">{item.department || "عمومی"}</span>
            {item.orderCode && (
              <span className="peTag" dir="ltr">
                سفارش: {item.orderCode.slice(-8).toUpperCase()}
              </span>
            )}
          </div>
          <small className="opsSubMeta">
            <a href={"?tab=5&focus=" + item.userId} dir="ltr">
              {item.phone || "کاربر"}
            </a>
            <span>•</span>
            <span>{item.date}</span>
          </small>
        </div>
        <span className={"catPubBadge inline" + (item.done ? " on" : "")}>
          {item.done ? "پاسخ داده شد" : "منتظر پاسخ"}
        </span>
      </div>

      <div className="opsChatThread">
        <div className="opsBubble customer">
          <small>مشتری • {item.date}</small>
          <p>{item.body}</p>
        </div>
        {item.replies.map((r) => (
          <div
            key={r.id}
            className={"opsBubble " + (r.fromAdmin ? "admin" : "customer")}
          >
            <small>
              {r.fromAdmin ? "پاسخ مدیریت" : "پیگیری مشتری"} • {r.date}
            </small>
            <p>{r.body}</p>
          </div>
        ))}
      </div>

      {!item.done && (
        <form className="opsReplyForm" onSubmit={sendReply}>
          <label className="peField">
            <span>
              پاسخ به مشتری <span className="peReq">*</span>
            </span>
            <textarea
              rows={2}
              minLength={2}
              maxLength={1600}
              value={reply}
              onChange={(e) => {
                setReply(e.target.value);
                setErr("");
              }}
              placeholder="پاسخ روشن و محترمانه برای مشتری بنویسید…"
            />
          </label>
          <div className="catBulkFoot">
            <button
              type="submit"
              className="primary"
              disabled={busy || reply.trim().length < 2}
            >
              <Send size={15} />
              {busy ? "در حال ارسال…" : "ارسال پاسخ"}
            </button>
          </div>
        </form>
      )}

      {okMsg && (
        <div className="catSuccessInline" role="status">
          <CheckCircle2 size={15} />
          {okMsg}
        </div>
      )}
      {err && (
        <div className="peErrorBox" role="alert">
          {err}
        </div>
      )}
    </div>
  );
}

export function TicketsManager({ items }: { items: TicketItem[] }) {
  const [list, setList] = useState(items);
  const [filter, setFilter] = useState<"all" | "open" | "done">("all");
  const [dept, setDept] = useState("");
  const [term, setTerm] = useState("");

  const openCount = list.filter((t) => !t.done).length;
  const doneCount = list.filter((t) => t.done).length;
  const departments = useMemo(
    () => Array.from(new Set(list.map((t) => t.department).filter(Boolean))),
    [list],
  );

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    return list.filter((t) => {
      if (filter === "open" && t.done) return false;
      if (filter === "done" && !t.done) return false;
      if (dept && t.department !== dept) return false;
      if (!q) return true;
      return (
        t.phone.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.body.toLowerCase().includes(q) ||
        t.orderCode.toLowerCase().includes(q)
      );
    });
  }, [list, filter, dept, term]);

  return (
    <div className="catShell">
      <div className="catStats">
        <button
          type="button"
          className={"catStat" + (filter === "all" ? " on" : "")}
          onClick={() => setFilter("all")}
        >
          <span>کل تیکت‌ها</span>
          <strong>{fa(list.length)}</strong>
        </button>
        <button
          type="button"
          className={"catStat warn" + (filter === "open" ? " on" : "")}
          onClick={() => setFilter("open")}
        >
          <span>منتظر پاسخ</span>
          <strong>{fa(openCount)}</strong>
        </button>
        <button
          type="button"
          className={"catStat good" + (filter === "done" ? " on" : "")}
          onClick={() => setFilter("done")}
        >
          <span>پاسخ‌داده‌شده</span>
          <strong>{fa(doneCount)}</strong>
        </button>
      </div>

      <div className="catToolbar">
        <label className="catSearch">
          <Search size={17} />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="جستجو در موضوع، متن، شماره موبایل یا کد سفارش…"
          />
        </label>
        {departments.length > 0 && (
          <select value={dept} onChange={(e) => setDept(e.target.value)}>
            <option value="">همه بخش‌ها</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        )}
        <div className="catPills">
          {(
            [
              ["all", "همه"],
              ["open", "منتظر پاسخ"],
              ["done", "پاسخ‌داده‌شده"],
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
          <Headphones size={32} />
          <strong>تیکتی برای نمایش وجود ندارد.</strong>
        </div>
      ) : (
        <div className="catRevList">
          {filtered.map((item) => (
            <TicketThreadCard
              key={item.id}
              item={item}
              onAnswered={(id, replyText) =>
                setList((prev) =>
                  prev.map((t) =>
                    t.id !== id
                      ? t
                      : {
                          ...t,
                          done: true,
                          replies: [
                            ...t.replies,
                            {
                              id: "local-" + Date.now(),
                              body: replyText,
                              fromAdmin: true,
                              date: "هم‌اکنون",
                            },
                          ],
                        },
                  ),
                )
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   2. Modern Alert Center & Broadcast (tab=32)
   ========================================================= */
export function AlertCenter({ tiles }: { tiles: AlertTile[] }) {
  const [audience, setAudience] = useState<"all" | "buyers" | "watch">("all");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [okMsg, setOkMsg] = useState("");
  const [errMsg, setErrMsg] = useState("");

  const totalPending = tiles.reduce((s, t) => s + t.count, 0);

  const iconOf = (key: string) => {
    if (key === "orders") return <ShoppingBag size={20} />;
    if (key === "returns") return <RotateCcw size={20} />;
    if (key === "stock") return <Layers size={20} />;
    if (key === "tickets") return <Headphones size={20} />;
    if (key === "feedback") return <Mail size={20} />;
    return <MessageSquare size={20} />;
  };

  async function sendBroadcast(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (body.trim().length < 2) {
      setErrMsg("متن اعلان (*) باید حداقل ۲ کاراکتر باشد.");
      return;
    }
    if (!confirm("این اعلان داخلی به حساب مشتریان منتخب ارسال شود؟")) return;
    setErrMsg("");
    setOkMsg("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ op: "broadcast", audience, body: body.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrMsg(data.error || "ارسال اعلان انجام نشد.");
        return;
      }
      setBody("");
      setOkMsg("اعلان با موفقیت به حساب مشتریان ارسال شد ✓");
    } catch {
      setErrMsg("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="catShell">
      <div className="peTopBar">
        <div>
          <span className="peBadge">
            <Bell size={14} />
            وضعیت لحظه‌ای فروشگاه
          </span>
          <h2>
            {totalPending === 0
              ? "همه‌چیز مرتب و بررسی‌شده است"
              : `${fa(totalPending)} مورد نیازمند توجه شماست`}
          </h2>
          <p className="peSub">
            با کلیک روی هر کارت، مستقیم به همان بخش برای رسیدگی منتقل می‌شوید.
          </p>
        </div>
      </div>

      <div className="opsAlertCards">
        {tiles.map((t) => (
          <a
            key={t.key}
            href={"?tab=" + t.tab}
            className={
              "opsAlertCard " + (t.count > 0 ? t.tone : "clear")
            }
          >
            <div className="opsAlertIcon">{iconOf(t.key)}</div>
            <div className="opsAlertBody">
              <span>{t.label}</span>
              <strong>{fa(t.count)}</strong>
            </div>
            <span className="opsAlertArrow">
              {t.count > 0 ? "رسیدگی ←" : "✓"}
            </span>
          </a>
        ))}
      </div>

      <section className="peCard">
        <div className="peCardHead">
          <div className="peCardTitle">
            <Send size={18} />
            <h3>ارسال اعلان داخلی به حساب مشتریان</h3>
          </div>
          <span className="peTag">
            فقط برای مشتریان با اعلان فعال
          </span>
        </div>

        <form className="opsBroadcastForm" onSubmit={sendBroadcast}>
          <div className="opsAudienceGrid">
            {(
              [
                ["all", "همه مشترکان", "کل کاربرانی که دریافت اطلاعیه را فعال کرده‌اند"],
                ["buyers", "خریداران قبلی", "مشتریانی که حداقل یک پرداخت موفق داشته‌اند"],
                ["watch", "منتظران موجودی", "کاربرانی که درخواست اطلاع از موجودی ثبت کرده‌اند"],
              ] as const
            ).map(([k, title, desc]) => (
              <label
                key={k}
                className={"opsAudienceCard" + (audience === k ? " on" : "")}
              >
                <input
                  type="radio"
                  name="audience"
                  checked={audience === k}
                  onChange={() => setAudience(k)}
                />
                <div>
                  <strong>{title}</strong>
                  <small>{desc}</small>
                </div>
              </label>
            ))}
          </div>

          <label className="peField">
            <span className="peLabelRow">
              <span>
                متن پیام اعلان <span className="peReq">*</span>
              </span>
              <small className="peHint">
                {fa(body.length)} از {fa(800)} نویسه
              </small>
            </span>
            <textarea
              rows={3}
              minLength={2}
              maxLength={800}
              value={body}
              onChange={(e) => {
                setBody(e.target.value);
                setErrMsg("");
                setOkMsg("");
              }}
              placeholder="مثلاً کالکشن جدید بهاری بالرین با ۱۰٪ تخفیف ویژه اعضا منتشر شد…"
            />
          </label>

          <div className="catBulkFoot">
            <button
              type="submit"
              className="primary"
              disabled={busy || body.trim().length < 2}
            >
              <Send size={16} />
              {busy ? "در حال ارسال…" : "ارسال اعلان به مشتریان"}
            </button>
            {okMsg && (
              <span className="catSuccessInline" role="status">
                <CheckCircle2 size={15} />
                {okMsg}
              </span>
            )}
            {errMsg && (
              <span className="peErrorBox" role="alert">
                {errMsg}
              </span>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}

/* =========================================================
   3. Modern Contact Messages Manager (tab=19)
   ========================================================= */
export function MessagesManager({ items }: { items: FeedbackItem[] }) {
  const [list, setList] = useState(items);
  const [filter, setFilter] = useState<"all" | "open" | "done">("all");
  const [term, setTerm] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [err, setErr] = useState("");

  const openCount = list.filter((m) => !m.done).length;
  const doneCount = list.filter((m) => m.done).length;

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    return list.filter((m) => {
      if (filter === "open" && m.done) return false;
      if (filter === "done" && !m.done) return false;
      if (!q) return true;
      return (
        m.contact.toLowerCase().includes(q) ||
        m.body.toLowerCase().includes(q)
      );
    });
  }, [list, filter, term]);

  async function markHandled(id: string) {
    if (busyId) return;
    setErr("");
    setBusyId(id);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ op: "handled", id }),
      });
      if (!res.ok) throw new Error();
      setList((prev) =>
        prev.map((m) => (m.id === id ? { ...m, done: true } : m)),
      );
    } catch {
      setErr("به‌روزرسانی وضعیت پیام انجام نشد.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="catShell">
      <div className="catStats">
        <button
          type="button"
          className={"catStat" + (filter === "all" ? " on" : "")}
          onClick={() => setFilter("all")}
        >
          <span>کل پیام‌ها</span>
          <strong>{fa(list.length)}</strong>
        </button>
        <button
          type="button"
          className={"catStat warn" + (filter === "open" ? " on" : "")}
          onClick={() => setFilter("open")}
        >
          <span>بررسی‌نشده</span>
          <strong>{fa(openCount)}</strong>
        </button>
        <button
          type="button"
          className={"catStat good" + (filter === "done" ? " on" : "")}
          onClick={() => setFilter("done")}
        >
          <span>بررسی‌شده</span>
          <strong>{fa(doneCount)}</strong>
        </button>
      </div>

      <div className="catToolbar">
        <label className="catSearch">
          <Search size={17} />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="جستجو در فرستنده یا متن پیام…"
          />
        </label>
        <div className="catPills">
          {(
            [
              ["all", "همه"],
              ["open", "بررسی‌نشده"],
              ["done", "بررسی‌شده"],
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
          <Inbox size={32} />
          <strong>پیامی در این بخش وجود ندارد.</strong>
        </div>
      ) : (
        <div className="catRevList">
          {filtered.map((m) => (
            <div key={m.id} className={"peCard opsCard" + (m.done ? "" : " urgent")}>
              <div className="invModernHead">
                <div className="opsCardHeadInfo">
                  <strong dir="ltr">{m.contact}</strong>
                  <small className="opsSubMeta">{m.date}</small>
                </div>
                <div className="invHeadActions">
                  <span className={"catPubBadge inline" + (m.done ? " on" : "")}>
                    {m.done ? "بررسی شد" : "جدید"}
                  </span>
                  {!m.done && (
                    <button
                      type="button"
                      className="primary invSaveBtn"
                      disabled={busyId === m.id}
                      onClick={() => void markHandled(m.id)}
                    >
                      <Check size={15} />
                      {busyId === m.id ? "ثبت…" : "علامت‌گذاری بررسی شد"}
                    </button>
                  )}
                </div>
              </div>
              <div className="catRevQuote">
                <p>{m.body}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   4. Modern Returns Manager (tab=22)
   ========================================================= */
const RETURN_FLOW = [
  "ثبت شده",
  "تأیید اولیه",
  "دریافت کالا",
  "بازپرداخت ثبت شد",
];

function ReturnCaseCard({
  item,
  onUpdated,
}: {
  item: ReturnItem;
  onUpdated: (id: string, status: string, note: string) => void;
}) {
  const closed = ["رد شده", "بازپرداخت ثبت شد"].includes(item.status);
  const nextStage =
    item.status === "ثبت شده"
      ? "تأیید اولیه"
      : item.status === "تأیید اولیه"
        ? "دریافت کالا"
        : "بازپرداخت ثبت شد";

  const [status, setStatus] = useState(nextStage);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");

  const stepIndex = RETURN_FLOW.indexOf(item.status);

  async function submitUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (busy || closed) return;
    if (!note.trim()) {
      setErr("توضیح برای مشتری یا مرجع تسویه (*) را وارد کنید.");
      return;
    }
    setErr("");
    setOk("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          op: "return",
          id: item.id,
          status,
          note: note.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "ثبت تغییر وضعیت مرجوعی انجام نشد.");
        return;
      }
      onUpdated(item.id, status, note.trim());
      setNote("");
      setOk(`وضعیت به «${status}» تغییر یافت ✓`);
    } catch {
      setErr("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className={
        "peCard opsCard" +
        (item.status === "ثبت شده" ? " urgent" : "")
      }
    >
      <div className="invModernHead">
        <div className="opsCardHeadInfo">
          <div className="opsTitleRow">
            <a href={"?tab=1&focus=" + item.orderId} dir="ltr">
              سفارش #{item.orderCode.slice(-8).toUpperCase()}
            </a>
            <span className="peTag">{item.method}</span>
            <span className="peTag discount">{money(item.total)}</span>
          </div>
          <small className="opsSubMeta">
            <a href={"?tab=5&focus=" + item.userId} dir="ltr">
              {item.phone}
            </a>
            <span>•</span>
            <span>{item.date}</span>
          </small>
        </div>
        <span
          className={
            "catStockPill " +
            (item.status === "بازپرداخت ثبت شد"
              ? "ok"
              : item.status === "رد شده"
                ? "out"
                : "low")
          }
        >
          {item.status}
        </span>
      </div>

      {item.status !== "رد شده" && (
        <div className="opsReturnSteps">
          {RETURN_FLOW.map((st, idx) => (
            <div
              key={st}
              className={
                "opsRetStep" +
                (idx <= stepIndex ? " done" : "") +
                (idx === stepIndex ? " cur" : "")
              }
            >
              <b>{fa(idx + 1)}</b>
              <span>{st}</span>
            </div>
          ))}
        </div>
      )}

      <div className="catRevQuote">
        <strong>دلیل درخواست مشتری:</strong>
        <p>{item.reason}</p>
        <small className="peHint">اقلام سفارش: {item.items.join("، ")}</small>
        {item.note && (
          <div className="opsPrevNote">
            <strong>یادداشت ثبت‌شده مدیریت:</strong> {item.note}
          </div>
        )}
      </div>

      {!closed && (
        <form className="opsReplyForm" onSubmit={submitUpdate}>
          <div className="peGrid2">
            <label className="peField">
              <span>
                مرحله بعدی <span className="peReq">*</span>
              </span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value={nextStage}>{nextStage}</option>
                <option value="رد شده">رد شده</option>
              </select>
            </label>
            <label className="peField">
              <span>
                توضیح برای مشتری یا کد مرجع تسویه <span className="peReq">*</span>
              </span>
              <input
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  setErr("");
                }}
                placeholder="مثلاً بسته دریافت شد / شماره پیگیری واریز…"
              />
            </label>
          </div>
          <div className="catBulkFoot">
            <button type="submit" className="primary" disabled={busy}>
              <Check size={15} />
              {busy ? "در حال ثبت…" : "ثبت تغییر وضعیت"}
            </button>
            <small className="peHint">
              توجه: ثبت وضعیت به‌تنهایی وجهی منتقل نمی‌کند؛ بازپرداخت را دستی
              انجام دهید.
            </small>
          </div>
        </form>
      )}

      {ok && (
        <div className="catSuccessInline" role="status">
          <CheckCircle2 size={15} />
          {ok}
        </div>
      )}
      {err && (
        <div className="peErrorBox" role="alert">
          <AlertTriangle size={15} />
          {err}
        </div>
      )}
    </div>
  );
}

export function ReturnsManager({ items }: { items: ReturnItem[] }) {
  const [list, setList] = useState(items);
  const [filter, setFilter] = useState("همه");
  const [term, setTerm] = useState("");

  const counts = {
    new: list.filter((r) => r.status === "ثبت شده").length,
    progress: list.filter((r) =>
      ["تأیید اولیه", "دریافت کالا"].includes(r.status),
    ).length,
    done: list.filter((r) => r.status === "بازپرداخت ثبت شد").length,
  };

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    return list.filter((r) => {
      if (filter !== "همه" && r.status !== filter) return false;
      if (!q) return true;
      return (
        r.orderCode.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        r.reason.toLowerCase().includes(q) ||
        r.items.some((x) => x.toLowerCase().includes(q))
      );
    });
  }, [list, filter, term]);

  return (
    <div className="catShell">
      <div className="catStats">
        <button
          type="button"
          className={"catStat" + (filter === "همه" ? " on" : "")}
          onClick={() => setFilter("همه")}
        >
          <span>کل پرونده‌های مرجوعی</span>
          <strong>{fa(list.length)}</strong>
        </button>
        <button
          type="button"
          className={"catStat warn" + (filter === "ثبت شده" ? " on" : "")}
          onClick={() => setFilter("ثبت شده")}
        >
          <span>جدید (ثبت شده)</span>
          <strong>{fa(counts.new)}</strong>
        </button>
        <div className="catStat">
          <span>در جریان بررسی</span>
          <strong>{fa(counts.progress)}</strong>
        </div>
        <button
          type="button"
          className={"catStat good" + (filter === "بازپرداخت ثبت شد" ? " on" : "")}
          onClick={() => setFilter("بازپرداخت ثبت شد")}
        >
          <span>تسویه‌شده</span>
          <strong>{fa(counts.done)}</strong>
        </button>
      </div>

      <div className="catToolbar">
        <label className="catSearch">
          <Search size={17} />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="جستجو بر اساس کد سفارش، موبایل، کالا یا دلیل…"
          />
        </label>
        <div className="catPills">
          {["همه", ...RETURN_FLOW, "رد شده"].map((st) => (
            <button
              key={st}
              type="button"
              className={"peChip" + (filter === st ? " on" : "")}
              onClick={() => setFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="peCard catEmpty">
          <RotateCcw size={32} />
          <strong>درخواست مرجوعی در این بخش وجود ندارد.</strong>
        </div>
      ) : (
        <div className="catRevList">
          {filtered.map((item) => (
            <ReturnCaseCard
              key={item.id}
              item={item}
              onUpdated={(id, nextStatus, nextNote) =>
                setList((prev) =>
                  prev.map((r) =>
                    r.id === id
                      ? { ...r, status: nextStatus, note: nextNote }
                      : r,
                  ),
                )
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   5. Modern Payments Ledger (tab=9)
   ========================================================= */
export function PaymentsLedger({
  payments,
  activeGateways,
  canConfigure,
}: {
  payments: PaymentItem[];
  activeGateways: string[];
  canConfigure: boolean;
}) {
  const [filter, setFilter] = useState<"all" | "paid" | "pending">("all");
  const [provider, setProvider] = useState("");
  const [term, setTerm] = useState("");
  const [limit, setLimit] = useState(30);

  const paidItems = payments.filter((p) => Boolean(p.reference));
  const pendingItems = payments.filter((p) => !p.reference);
  const totalPaidAmount = paidItems.reduce((s, p) => s + p.amount, 0);
  const providers = useMemo(
    () => Array.from(new Set(payments.map((p) => p.provider))),
    [payments],
  );

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    return payments.filter((p) => {
      if (filter === "paid" && !p.reference) return false;
      if (filter === "pending" && p.reference) return false;
      if (provider && p.provider !== provider) return false;
      if (!q) return true;
      return (
        p.orderCode.toLowerCase().includes(q) ||
        p.orderId.toLowerCase().includes(q) ||
        (p.reference || "").toLowerCase().includes(q) ||
        p.provider.toLowerCase().includes(q)
      );
    });
  }, [payments, filter, provider, term]);

  function exportCsv() {
    const rows: (string | number)[][] = [
      ["سفارش", "درگاه", "مبلغ (تومان)", "وضعیت", "کد مرجع", "تاریخ"],
      ...filtered.map((p) => [
        p.orderCode,
        p.provider,
        p.amount,
        p.reference ? "موفق" : "در انتظار",
        p.reference || "",
        p.date,
      ]),
    ];
    const safe = (v: string | number) => {
      const s = String(v ?? "");
      return '"' + (/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replaceAll('"', '""') + '"';
    };
    const csv = "\ufeff" + rows.map((r) => r.map(safe).join(",")).join("\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "payments.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="catShell">
      <div className="peTopBar">
        <div>
          <span className="peBadge">
            <CreditCard size={14} />
            وضعیت درگاه‌های پرداخت
          </span>
          <div className="opsGwRow">
            {activeGateways.length > 0 ? (
              activeGateways.map((g) => (
                <span key={g} className="catStockPill ok">
                  ✓ {g}
                </span>
              ))
            ) : (
              <span className="catStockPill out">
                هیچ درگاهی فعال نیست
              </span>
            )}
          </div>
        </div>
        <div className="peTopActions">
          <button type="button" className="outline" onClick={exportCsv}>
            <Download size={15} />
            خروجی CSV
          </button>
          {canConfigure && (
            <a className="primary" href="?tab=25">
              <Settings size={15} />
              تنظیمات درگاه پرداخت
            </a>
          )}
        </div>
      </div>

      <div className="catStats">
        <button
          type="button"
          className={"catStat" + (filter === "all" ? " on" : "")}
          onClick={() => setFilter("all")}
        >
          <span>کل تراکنش‌ها</span>
          <strong>{fa(payments.length)}</strong>
        </button>
        <button
          type="button"
          className={"catStat good" + (filter === "paid" ? " on" : "")}
          onClick={() => setFilter("paid")}
        >
          <span>تراکنش‌های موفق</span>
          <strong>{fa(paidItems.length)}</strong>
        </button>
        <div className="catStat good">
          <span>مجموع واریزی موفق</span>
          <strong>{money(totalPaidAmount)}</strong>
        </div>
        <button
          type="button"
          className={"catStat warn" + (filter === "pending" ? " on" : "")}
          onClick={() => setFilter("pending")}
        >
          <span>در انتظار / ناموفق</span>
          <strong>{fa(pendingItems.length)}</strong>
        </button>
      </div>

      <div className="catToolbar">
        <label className="catSearch">
          <Search size={17} />
          <input
            value={term}
            onChange={(e) => {
              setTerm(e.target.value);
              setLimit(30);
            }}
            placeholder="جستجوی کد سفارش، کد مرجع پرداخت یا درگاه…"
          />
        </label>
        {providers.length > 1 && (
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
          >
            <option value="">همه درگاه‌ها</option>
            {providers.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        )}
        <div className="catPills">
          {(
            [
              ["all", "همه"],
              ["paid", "موفق"],
              ["pending", "در انتظار"],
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
          <CreditCard size={32} />
          <strong>تراکنشی با این فیلتر یافت نشد.</strong>
        </div>
      ) : (
        <div className="peCard opsTableCard">
          <div className="peTableScroll">
            <table className="opsPayTable">
              <thead>
                <tr>
                  <th>سفارش</th>
                  <th>درگاه</th>
                  <th>مبلغ</th>
                  <th>وضعیت</th>
                  <th>کد مرجع</th>
                  <th>تاریخ</th>
                  <th>عملیات</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, limit).map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong dir="ltr">
                        #{p.orderCode.slice(-8).toUpperCase()}
                      </strong>
                    </td>
                    <td>
                      <span className="peTag">{p.provider}</span>
                    </td>
                    <td>
                      <strong>{money(p.amount)}</strong>
                    </td>
                    <td>
                      <span
                        className={
                          "catStockPill " + (p.reference ? "ok" : "low")
                        }
                      >
                        {p.reference ? "موفق" : "در انتظار"}
                      </span>
                    </td>
                    <td>
                      <small className="opsRefCode" dir="ltr">
                        {p.reference || "—"}
                      </small>
                    </td>
                    <td>
                      <small>{p.date}</small>
                    </td>
                    <td>
                      <a
                        className="outline opsTinyBtn"
                        href={"?tab=1&focus=" + p.orderId}
                      >
                        سفارش
                        <ExternalLink size={13} />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {limit < filtered.length && (
            <button
              type="button"
              className="outline catLoadMore"
              onClick={() => setLimit((n) => n + 30)}
            >
              نمایش تراکنش‌های بیشتر ({fa(filtered.length - limit)} باقی‌مانده)
            </button>
          )}
        </div>
      )}
    </div>
  );
}
