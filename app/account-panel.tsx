"use client";
import Link from "next/link";
import {
  ContactOptions,
  AddressBook,
  Vouchers,
  SavedItems,
} from "./member-tools";
import {
  LayoutDashboard,
  Package,
  Heart,
  MapPin,
  Bell,
  UserRound,
  MessageSquare,
  Headphones,
  LogOut,
  ShoppingBag,
  Truck,
  ChevronLeft,
  Undo2,
  CheckCircle2,
  Star,
  Bookmark,
  TicketPercent,
  FileText,
  Wallet,
  ArrowRight,
  Phone,
  AlertCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { StoreData } from "../data";
import { fa, money, states } from "../money";
import { ReturnOrder } from "./returns-ui";
import { send, fields } from "./action";
import { isAddressComplete } from "../shipping-address";

const links = [
  ["home", "پیشخوان", LayoutDashboard],
  ["orders", "سفارش‌های من", Package],
  ["support", "پشتیبانی و تیکت‌ها", Headphones],
  ["addresses", "دفترچه آدرس", MapPin],
  ["likes", "علاقه‌مندی‌ها", Heart],
  ["reviews", "نظرات و پرسش‌ها", MessageSquare],
  ["coupons", "کدهای تخفیف", TicketPercent],
  ["notices", "اعلان‌ها", Bell],
  ["returns", "مرجوعی‌ها", Undo2],
  ["profile", "تنظیمات حساب", UserRound],
] as const;

const href = (key: string) => "/account?section=" + key;

const formatDate = (v: Date) =>
  new Date(v).toLocaleDateString("fa-IR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "Asia/Tehran",
  });

const formatDateTime = (v: Date) =>
  new Date(v).toLocaleString("fa-IR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Tehran",
  });

export default function AccountPanel({
  data,
  likes,
  add,
}: {
  add: (id: string) => Promise<void>;
  data: StoreData;
  likes: string[];
}) {
  const { query, products, tickets } = data;
  const u = data.user!;
  const [q, search] = useState("");
  const [stage, filter] = useState(query.stage || "");

  const unread = u.notices.filter((n) => !n.seen).length;
  const primary = u.addresses.find((a) => a.primary) || u.addresses.at(-1);
  const initialSection = (
    links.find((l) => l[0] === query.section) ||
    links[query.paid || query.failed || query.order ? 1 : 0]
  )[0];
  const [activeSection, setActiveSection] = useState<string>(initialSection);
  const [activeOrder, setActiveOrder] = useState<string>(query.order || "");

  useEffect(() => {
    setActiveSection(initialSection);
    setActiveOrder(query.order || "");
    if (query.stage !== undefined) filter(query.stage || "");
  }, [initialSection, query.order, query.stage]);

  const [key, title] =
    links.find((l) => l[0] === activeSection) || links[0];

  function nav(
    e: React.MouseEvent,
    sec: string,
    opts?: { order?: string; stage?: string },
  ) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)
      return;
    e.preventDefault();
    setActiveSection(sec);
    setActiveOrder(opts?.order || "");
    if (opts?.stage !== undefined) filter(opts.stage);
    const params = new URLSearchParams({ section: sec });
    if (opts?.order) params.set("order", opts.order);
    if (opts?.stage) params.set("stage", opts.stage);
    window.history.replaceState(null, "", "/account?" + params.toString());
  }

  const threads = tickets.filter((t) => t.kind === "ticket");
  const openTickets = threads.filter((t) => !t.done).length;
  const paidOrders = u.orders.filter(
    (o) =>
      o.payment?.reference ||
      states.slice(1, 5).includes(o.status),
  );
  const totalSpent = paidOrders.reduce((s, o) => s + o.total, 0);
  const returns = u.orders.filter(
    (o) =>
      o.returns.length ||
      (o.payment?.reference && states.slice(3, 5).includes(o.status)),
  );
  const saved = products.filter((p) => likes.includes(p.id));
  const pendingOrder = u.orders.find((o) => o.status === states[0]);

  const badges: Record<string, number> = {
    support: openTickets,
    likes: saved.length,
    notices: unread,
    coupons: data.coupons.length,
  };

  const countByStatus = (status: string) =>
    u.orders.filter((o) => o.status === status).length;

  const focusedOrder = activeOrder
    ? u.orders.find((o) => o.id === activeOrder)
    : undefined;

  const list = u.orders.filter(
    (o) =>
      (!stage || stage === o.status) &&
      (!q.trim() ||
        [o.publicCode, o.id, o.tracking, o.shipping, ...o.items.map((x) => x.name)].some(
          (t) => t?.toLowerCase().includes(q.trim().toLowerCase()),
        )),
  );

  const submit =
    (op: string) => async (e: React.FormEvent<HTMLFormElement>) => {
      const d = fields(e);
      await send(op, d);
      location.reload();
    };

  const empty = (
    text: string,
    url = "/shop",
    cta = "مشاهده فروشگاه",
    onClick?: (e: React.MouseEvent) => void,
  ) => (
    <div className="emptyList">
      <ShoppingBag />
      <p>{text}</p>
      {onClick ? (
        <a href={url} onClick={onClick}>
          {cta} ←
        </a>
      ) : (
        <Link href={url}>{cta} ←</Link>
      )}
    </div>
  );

  const orderThumb = (o: (typeof u.orders)[number]) => {
    const first = o.items[0];
    if (!first) return "/brand.webp";
    const prod = products.find((p) =>
      p.variants.some((v) => v.id === first.variantId),
    );
    return prod?.images[0]?.url || "/brand.webp";
  };

  const orderRow = (o: (typeof u.orders)[number]) => {
    const pos = states.indexOf(o.status);
    const shortCode = (o.publicCode || o.id).slice(-8).toUpperCase();
    const qty = o.items.reduce((s, i) => s + i.qty, 0);
    return (
      <div className="ordRow" key={o.id}>
        <div className="ordRowMain">
          <img src={orderThumb(o)} alt="" className="ordThumb" />
          <div className="ordRowInfo">
            <div className="ordRowTop">
              <a
                href={href("orders") + "&order=" + o.id}
                onClick={(e) => nav(e, "orders", { order: o.id })}
                className="ordCode"
              >
                سفارش <bdi dir="ltr">#{shortCode}</bdi>
              </a>
              <em data-state={pos}>{o.status}</em>
            </div>
            <div className="ordSub">
              {formatDate(o.createdAt)} • {fa(qty)} کالا • {o.shipping}
            </div>
          </div>
        </div>
        <div className="ordRowAct">
          <strong className="ordPrice">{money(o.total)}</strong>
          <div className="ordBtns">
            <a
              href={"/invoice/" + o.id}
              className="ordBtnGhost"
              title="مشاهده و چاپ فاکتور"
            >
              <FileText size={14} />
              فاکتور
            </a>
            <a
              href={href("orders") + "&order=" + o.id}
              onClick={(e) => nav(e, "orders", { order: o.id })}
              className="ordBtnOutline"
            >
              جزئیات
            </a>
          </div>
        </div>
      </div>
    );
  };

  const orderDetail = (o: (typeof u.orders)[number]) => {
    const pos = states.indexOf(o.status);
    const shortCode = (o.publicCode || o.id).slice(-8).toUpperCase();
    const subtotal = o.total + o.discount - o.fee;
    const progressSteps = [
      { label: "ثبت سفارش", active: pos >= 0 },
      { label: "تأیید پرداخت", active: pos >= 1 },
      { label: "آماده‌سازی و ارسال", active: pos >= 3 },
      { label: "تحویل به مشتری", active: pos >= 4 },
    ];
    return (
      <div className="ordDetail">
        <div className="ordDetailHead">
          <div className="ordDetailTitle">
            <a
              href={href("orders")}
              onClick={(e) => nav(e, "orders")}
              className="ordBackIcon"
              aria-label="بازگشت به سفارش‌ها"
            >
              <ArrowRight size={17} />
            </a>
            <div>
              <div className="ordRowTop">
                <h2>
                  سفارش <bdi dir="ltr">#{shortCode}</bdi>
                </h2>
                <em data-state={pos}>{o.status}</em>
              </div>
              <small>{formatDateTime(o.createdAt)}</small>
            </div>
          </div>
          <div className="ordDetailActions">
            <a href={"/invoice/" + o.id} className="ordBtnOutline">
              <FileText size={15} />
              مشاهده و چاپ فاکتور
            </a>
            <a
              href={href("support") + "&order=" + (o.publicCode || "")}
              onClick={(e) => nav(e, "support", { order: o.publicCode || "" })}
              className="ordBtnTint"
            >
              <Headphones size={15} />
              پشتیبانی این سفارش
            </a>
          </div>
        </div>

        {o.status === states[5] ? (
          <div className="ordCancelBanner">این سفارش لغو شده است.</div>
        ) : (
          <div className="pcard ordProgressCard">
            <div className="ordProgressGrid">
              {progressSteps.map((st, idx) => (
                <div key={idx} className={"ordStep" + (st.active ? " done" : "")}>
                  <i />
                  <span>{st.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="ordShipBanner">
          <div className="ordShipLeft">
            <span className="ordShipIcon">
              <Truck size={19} />
            </span>
            <div>
              <small>اطلاعات ارسال ({o.shipping})</small>
              <strong>
                {o.tracking ? (
                  <bdi dir="ltr">{o.tracking}</bdi>
                ) : (
                  "کد رهگیری پس از تحویل به پست ثبت می‌شود"
                )}
              </strong>
            </div>
          </div>
          {o.payment?.reference && (
            <div className="ordPayRef">
              کد پیگیری پرداخت:{" "}
              <strong dir="ltr">{o.payment.reference}</strong>
            </div>
          )}
        </div>

        <section className="pcard">
          <h3 className="ordCardHeading">اقلام سفارش</h3>
          <div className="ordItemsList">
            {o.items.map((item) => {
              const p = products.find((x) =>
                x.variants.some((v) => v.id === item.variantId),
              );
              return (
                <div className="ordItemRow" key={item.id}>
                  <div className="ordItemMain">
                    <img
                      src={p?.images[0]?.url || "/brand.webp"}
                      alt={item.name}
                      className="ordThumb"
                    />
                    <div>
                      {p ? (
                        <Link href={"/product/" + p.slug} className="ordItemName">
                          {item.name}
                        </Link>
                      ) : (
                        <span className="ordItemName">{item.name}</span>
                      )}
                      <small>
                        {money(item.price)} × {fa(item.qty)}
                      </small>
                    </div>
                  </div>
                  <strong>{money(item.price * item.qty)}</strong>
                </div>
              );
            })}
          </div>
        </section>

        <div className="ordTwoCol">
          <section className="pcard ordInfoBlock">
            <h3 className="ordCardHeading">اطلاعات گیرنده</h3>
            <div>
              <span>نام گیرنده:</span>
              <strong>{o.recipient || u.name || "—"}</strong>
            </div>
            <div>
              <span>شماره تماس:</span>
              <strong dir="ltr">{o.phone || u.phone}</strong>
            </div>
            {(o.province || o.city) && (
              <div>
                <span>استان و شهر:</span>
                <strong>
                  {[o.province, o.city].filter(Boolean).join("، ")}
                </strong>
              </div>
            )}
            {o.postal && (
              <div>
                <span>کد پستی:</span>
                <strong dir="ltr">{o.postal}</strong>
              </div>
            )}
            <div>
              <span>آدرس تحویل:</span>
              <strong>{o.address}</strong>
            </div>
          </section>

          <section className="pcard ordInfoBlock">
            <h3 className="ordCardHeading">خلاصه مالی</h3>
            <div className="ordMoneyRow">
              <span>جمع کالاها</span>
              <strong>{money(subtotal)}</strong>
            </div>
            {o.discount > 0 && (
              <div className="ordMoneyRow ordMoneyDisc">
                <span>تخفیف {o.couponCode ? `(${o.couponCode})` : ""}</span>
                <strong>− {money(o.discount)}</strong>
              </div>
            )}
            <div className="ordMoneyRow">
              <span>هزینه ارسال ({o.shipping})</span>
              <strong>{o.fee === 0 ? "رایگان" : money(o.fee)}</strong>
            </div>
            <div className="ordMoneyRow ordMoneyTotal">
              <span>مبلغ کل</span>
              <strong>{money(o.total)}</strong>
            </div>
          </section>
        </div>

        <section className="pcard">
          <h3 className="ordCardHeading">پیگیری و درخواست مرجوعی</h3>
          <ReturnOrder o={o} />
          {o.events.length > 0 && (
            <div className="timeline">
              {o.events.map((e, idx) => (
                <small key={idx}>
                  {e.status} • {formatDateTime(e.createdAt)}
                </small>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  };

  return (
    <div className="member">
      <aside className="pcard memberSide">
        <div className="who">
          <b>{u.name?.[0] || <UserRound size={20} />}</b>
          <span>
            <strong>{u.name || "کاربر بالرین"}</strong>
            <small dir="ltr">{u.phone}</small>
          </span>
        </div>
        <div className="memberMenu">
          {links.map(([id, label, Icon]) => (
            <a
              key={id}
              href={href(id)}
              onClick={(e) => nav(e, id)}
              aria-current={id === key ? "page" : undefined}
            >
              <Icon size={18} />
              <span>{label}</span>
              {!!badges[id] && <b data-kind={id}>{fa(badges[id])}</b>}
            </a>
          ))}
        </div>
        <div className="sideQuick">
          <Link href="/tracking">
            <Truck size={15} />
            پیگیری سفارش
          </Link>
          <Link href="/contact">
            <Phone size={15} />
            تماس با ما
          </Link>
        </div>
        <button
          type="button"
          className="sideLogout"
          onClick={async () => {
            await send("logout");
            location.assign("/");
          }}
        >
          <LogOut size={16} />
          خروج از حساب
        </button>
      </aside>

      <div className="memberMain">
        {key === "home" ? (
          <>
            <div className="welcome">
              <div>
                <h1>
                  {u.name ? `سلام ${u.name} عزیز` : "به حساب کاربری بالرین خوش آمدید"}
                </h1>
                <p>
                  عضویت از {formatDate(u.createdAt)} — سفارش‌ها، آدرس‌ها و
                  تیکت‌های شما در یک نگاه
                </p>
              </div>
              <div className="welcomeBtns">
                <Link href="/shop" className="welcomePrimary">
                  ادامه خرید
                </Link>
                <a
                  href={href("support")}
                  onClick={(e) => nav(e, "support")}
                  className="welcomeGhost"
                >
                  ثبت تیکت پشتیبانی
                </a>
              </div>
            </div>

            {pendingOrder && (
              <div className="dashAlert amber">
                <div>
                  <strong>
                    سفارش{" "}
                    <bdi dir="ltr">
                      #{(pendingOrder.publicCode || pendingOrder.id).slice(-8).toUpperCase()}
                    </bdi>{" "}
                    در انتظار پرداخت است
                  </strong>
                  <small>مبلغ قابل پرداخت: {money(pendingOrder.total)}</small>
                </div>
                <a
                  href={href("orders") + "&order=" + pendingOrder.id}
                  onClick={(e) => nav(e, "orders", { order: pendingOrder.id })}
                  className="ordBtnOutline"
                >
                  جزئیات سفارش
                </a>
              </div>
            )}

            {(!u.name || !primary || !isAddressComplete(primary)) && (
              <div className="dashAlert info">
                <div className="dashAlertRow">
                  <AlertCircle size={18} />
                  <span>
                    {!u.name
                      ? "نام و نام خانوادگی خود را در تنظیمات حساب تکمیل کنید."
                      : "برای خرید سریع‌تر و صدور دقیق برچسب پستی، آدرس تحویل همراه با شماره موبایل و کد پستی را ثبت کنید."}
                  </span>
                </div>
                <a
                  href={href(!u.name ? "profile" : "addresses")}
                  onClick={(e) => nav(e, !u.name ? "profile" : "addresses")}
                  className="primary"
                >
                  {!u.name ? "تکمیل پروفایل" : "ثبت آدرس"}
                </a>
              </div>
            )}

            <div className="shopStats">
              <a
                href={href("orders")}
                onClick={(e) => nav(e, "orders")}
                className="pcard statTile"
              >
                <span className="statIcon brand">
                  <Package size={19} />
                </span>
                <small>کل سفارش‌ها</small>
                <strong>{fa(u.orders.length)}</strong>
              </a>
              <a
                href={href("orders")}
                onClick={(e) => nav(e, "orders")}
                className="pcard statTile"
              >
                <span className="statIcon emerald">
                  <Wallet size={19} />
                </span>
                <small>مجموع خریدهای موفق</small>
                <strong>{money(totalSpent)}</strong>
              </a>
              <a
                href={href("likes")}
                onClick={(e) => nav(e, "likes")}
                className="pcard statTile"
              >
                <span className="statIcon rose">
                  <Heart size={19} />
                </span>
                <small>علاقه‌مندی‌ها</small>
                <strong>{fa(saved.length)}</strong>
              </a>
              <a
                href={href("support")}
                onClick={(e) => nav(e, "support")}
                className="pcard statTile"
              >
                <span className="statIcon amber">
                  <Headphones size={19} />
                </span>
                <small>تیکت‌های فعال</small>
                <strong>{fa(openTickets)}</strong>
              </a>
            </div>

            <div className="statusStrip">
              {(
                [
                  [states[0], "در انتظار پرداخت", "amber"],
                  [states[2], "در حال آماده‌سازی", "blue"],
                  [states[3], "ارسال‌شده", "indigo"],
                  [states[4], "تحویل‌شده", "emerald"],
                ] as const
              ).map(([st, lbl, tone]) => (
                <a
                  key={st}
                  href={href("orders") + "&stage=" + encodeURIComponent(st)}
                  onClick={(e) => nav(e, "orders", { stage: st })}
                  className="pcard statusPill"
                >
                  <span>
                    <i data-dot={tone} />
                    {lbl}
                  </span>
                  <strong>{fa(countByStatus(st))}</strong>
                </a>
              ))}
            </div>

            <section className="pcard">
              <div className="phead">
                <h3>آخرین سفارش‌ها</h3>
                <a href={href("orders")} onClick={(e) => nav(e, "orders")}>
                  مشاهده همه ({fa(u.orders.length)})
                </a>
              </div>
              {u.orders.length ? (
                <div className="ordList">
                  {u.orders.slice(0, 4).map(orderRow)}
                </div>
              ) : (
                empty("هنوز سفارشی ثبت نکرده‌اید.", "/shop", "شروع خرید")
              )}
            </section>

            <div className="dashTwoCol">
              <section className="pcard">
                <div className="phead">
                  <h3>
                    <MapPin size={16} />
                    آدرس پیش‌فرض تحویل
                  </h3>
                  <a href={href("addresses")} onClick={(e) => nav(e, "addresses")}>
                    مدیریت آدرس‌ها
                  </a>
                </div>
                {primary ? (
                  <div className="dashAddrBox">
                    <strong>
                      {primary.city
                        ? `${primary.city} — ${primary.recipient}`
                        : primary.recipient || "نشانی ثبت‌شده"}
                    </strong>
                    <p>
                      {primary.province || primary.city
                        ? `${[primary.province, primary.city].filter(Boolean).join("، ")} — ${primary.street}${primary.plaque ? "، پلاک " + primary.plaque : ""}${primary.unit ? "، واحد " + primary.unit : ""}`
                        : primary.detail}
                    </p>
                    <small dir="ltr">
                      {primary.phone}
                      {primary.postal ? ` | کد پستی: ${primary.postal}` : ""}
                    </small>
                  </div>
                ) : (
                  <p className="mutedText">
                    هنوز آدرسی ثبت نکرده‌اید.{" "}
                    <a href={href("addresses")} onClick={(e) => nav(e, "addresses")}>
                      افزودن آدرس ←
                    </a>
                  </p>
                )}
              </section>

              <section className="pcard">
                <div className="phead">
                  <h3>
                    <Bell size={16} />
                    آخرین اعلان‌ها
                  </h3>
                  <a href={href("notices")} onClick={(e) => nav(e, "notices")}>
                    همه اعلان‌ها
                  </a>
                </div>
                {u.notices.length ? (
                  <div className="dashNoticeList">
                    {u.notices.slice(0, 3).map((n) => (
                      <div
                        key={n.id}
                        className={"dashNoticeItem" + (!n.seen ? " unread" : "")}
                      >
                        <p>{n.body}</p>
                        <small>{formatDate(n.createdAt)}</small>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mutedText">اعلان جدیدی وجود ندارد.</p>
                )}
              </section>
            </div>
          </>
        ) : key === "orders" && focusedOrder ? (
          orderDetail(focusedOrder)
        ) : (
          <section className="pcard memberContent">
            {key !== "addresses" && (
              <div className="phead">
                <h2>{title}</h2>
                <a href="/account" onClick={(e) => nav(e, "home")}>
                  پیشخوان <ChevronLeft size={16} />
                </a>
              </div>
            )}

            {key === "orders" && (
              <>
                {query.failed && (
                  <p className="addrError">
                    پرداخت تأیید نشد. در صورت کسر وجه، مبلغ به حساب شما بازمی‌گردد یا با پشتیبانی تماس بگیرید.
                  </p>
                )}
                {query.paid &&
                  u.orders.some(
                    (o) => o.id === query.paid && o.payment?.reference,
                  ) && (
                    <div className="addrConfirmed" style={{ justifyContent: "space-between", marginBottom: 14 }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                        <CheckCircle2 size={18} />
                        پرداخت سفارش ثبت شد.
                      </span>
                      <a href={"/invoice/" + query.paid} className="ordBtnOutline">
                        <FileText size={14} />
                        مشاهده و چاپ فاکتور
                      </a>
                    </div>
                  )}
                <div className="pSearch">
                  <input
                    placeholder="جستجوی شماره سفارش، محصول یا کد رهگیری..."
                    value={q}
                    onChange={(e) => search(e.target.value)}
                  />
                  <select
                    value={stage}
                    onChange={(e) => filter(e.target.value)}
                  >
                    <option value="">همه وضعیت‌ها</option>
                    {states.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </div>
                {list.length ? (
                  <div className="ordList">{list.map(orderRow)}</div>
                ) : (
                  empty("سفارشی با این مشخصات پیدا نشد.")
                )}
              </>
            )}

            {key === "returns" &&
              (returns.length ? (
                <div className="ordList">{returns.map(orderRow)}</div>
              ) : (
                empty(
                  "برای ثبت درخواست مرجوعی، جزئیات سفارش ارسال‌شده یا تحویل‌شده را باز کنید.",
                  href("orders"),
                  "رفتن به سفارش‌ها",
                  (e) => nav(e, "orders"),
                )
              ))}

            {key === "profile" && (
              <>
                <form className="addrForm" onSubmit={submit("profile")}>
                  <div className="addrFormHead">
                    <h4>مشخصات کاربری</h4>
                    <small dir="ltr">{u.phone}</small>
                  </div>
                  <label>
                    نام و نام خانوادگی
                    <input
                      name="name"
                      defaultValue={u.name}
                      required
                      maxLength={100}
                    />
                  </label>
                  <div className="toolLine">
                    <button className="primary">ذخیره نام</button>
                    <Link href="/account?auth=reset" className="outline">
                      تنظیم یا تغییر رمز عبور
                    </Link>
                  </div>
                </form>
                <ContactOptions u={u} />
              </>
            )}

            {key === "addresses" && <AddressBook u={u} />}
            {key === "coupons" && <Vouchers items={data.coupons} />}

            {key === "likes" &&
              (saved.length ? (
                <SavedItems items={saved} add={add} />
              ) : (
                empty("با زدن آیکون قلب روی محصولات، آن‌ها را اینجا ذخیره کنید.")
              ))}

            {key === "reviews" &&
              (u.reviews.length
                ? u.reviews.map((r) => (
                    <a
                      className="memberRow"
                      key={r.id}
                      href={"/product/" + r.product.slug}
                    >
                      <Star />
                      <span>
                        <strong>{r.product.name}</strong> •{" "}
                        {r.approved ? "منتشر شده" : "در انتظار بررسی"}
                        <small>
                          {r.question ? "پرسش: " : "نظر: "}
                          {r.body}
                        </small>
                        {r.answer && <p>پاسخ فروشگاه: {r.answer}</p>}
                      </span>
                    </a>
                  ))
                : empty("هنوز نظر یا پرسشی ثبت نکرده‌اید."))}

            {key === "notices" && (
              <>
                <div className="toolLine">
                  <button
                    disabled={!unread}
                    onClick={async () => {
                      await send("notices");
                      location.reload();
                    }}
                  >
                    خواندن همه ({fa(unread)})
                  </button>
                  <button
                    onClick={async () => {
                      if (confirm("اعلان‌های خوانده‌شده حذف شوند؟")) {
                        await send("notices", { action: "clear" });
                        location.reload();
                      }
                    }}
                  >
                    پاک کردن خوانده‌شده‌ها
                  </button>
                </div>
                {u.watches.map((w) => (
                  <a
                    className="memberRow"
                    key={w.id}
                    href={"/product/" + w.variant.product.slug}
                  >
                    <Bookmark />
                    در انتظار موجودی • {w.variant.product.name}{" "}
                    {w.variant.color} {w.variant.size}
                  </a>
                ))}
                {u.notices.map((n) => (
                  <div className="memberRow" data-new={!n.seen} key={n.id}>
                    {!n.seen && (
                      <button
                        onClick={async () => {
                          await send("notices", { id: n.id });
                          location.reload();
                        }}
                      >
                        خواندم
                      </button>
                    )}
                    <Bell />
                    <span>
                      {n.body}
                      <small>{formatDate(n.createdAt)}</small>
                    </span>
                  </div>
                ))}
                {!u.notices.length &&
                  !u.watches.length &&
                  empty("اعلان جدیدی ندارید.")}
              </>
            )}

            {key === "support" && (
              <>
                <form className="addrForm" onSubmit={submit("ticket")}>
                  <h4>ثبت تیکت جدید پشتیبانی</h4>
                  <input
                    name="subject"
                    maxLength={100}
                    placeholder="موضوع درخواست"
                  />
                  <div className="formGrid">
                    <select name="department">
                      <option>راهنمای سایز و رنگ</option>
                      <option>پیگیری سفارش</option>
                      <option>تعویض و مرجوعی</option>
                      <option>پرداخت</option>
                      <option>سایر</option>
                    </select>
                    <select
                      key={activeOrder}
                      name="orderCode"
                      defaultValue={activeOrder}
                    >
                      <option value="">بدون سفارش مرتبط</option>
                      {u.orders
                        .filter((o) => o.publicCode)
                        .map((o) => (
                          <option key={o.id} value={o.publicCode!}>
                            سفارش #{o.publicCode!.slice(-8).toUpperCase()} •{" "}
                            {formatDate(o.createdAt)}
                          </option>
                        ))}
                    </select>
                  </div>
                  <label>
                    متن پیام
                    <textarea
                      name="body"
                      placeholder="سؤال یا جزئیات درخواست خود را بنویسید"
                      required
                      minLength={4}
                      maxLength={1400}
                    />
                  </label>
                  <button className="primary">ارسال تیکت</button>
                </form>
                {threads.map((t) => (
                  <div key={t.id} className="thread memberRow">
                    <b>
                      {t.department} • {t.subject || "درخواست پشتیبانی"}
                    </b>
                    <small>
                      {formatDate(t.created)} •{" "}
                      {t.done ? "پاسخ داده شد" : "منتظر پاسخ"} {t.orderCode}
                    </small>
                    <p>{t.body}</p>
                    {tickets
                      .filter(
                        (x) =>
                          x.kind === "follow:" + t.id ||
                          x.kind === "reply:" + t.id,
                      )
                      .reverse()
                      .map((x) => (
                        <p className={x.done ? "answer" : ""} key={x.id}>
                          <small>
                            {x.done ? "پشتیبانی" : "شما"} •{" "}
                            {new Date(x.created).toLocaleString("fa-IR")}
                          </small>
                          {x.body}
                        </p>
                      ))}
                    <form onSubmit={submit("followUp")}>
                      <input type="hidden" name="id" value={t.id} />
                      <textarea
                        name="body"
                        minLength={2}
                        required
                        placeholder="ادامه گفتگو..."
                      />
                      <button className="outline">
                        {t.done ? "بازگشایی و ارسال" : "ارسال پیام"}
                      </button>
                    </form>
                  </div>
                ))}
              </>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
