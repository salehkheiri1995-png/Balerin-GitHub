import Link from "next/link";
import { db } from "../../lib";
import { states, money, fa } from "../../money";
export { Sidebar } from "./sidebar-nav";
import {
  ShoppingBag,
  MessageSquare,
  Users,
  TicketPercent,
  Image as Picture,
  ArrowUpLeft,
  Plus,
  Boxes,
  AlertCircle,
  Clock3,
  Wallet,
} from "lucide-react";
export async function Overview({ support }: { support: boolean }) {
  const [paid, total, users, goods, latest, low, wait, reviews] =
    await Promise.all([
      db.order.findMany({
        where: { payment: { reference: { not: null } } },
        select: { total: true, createdAt: true },
      }),
      db.order.count(),
      db.user.count(),
      db.product.count({ where: { active: true } }),
      db.order.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: { user: true },
      }),
      db.productVariant.findMany({
        where: { stock: { lte: 3 }, product: { active: true } },
        orderBy: { stock: "asc" },
        include: {
          product: {
            include: { images: { orderBy: { position: "asc" }, take: 1 } },
          },
        },
      }),
      db.order.count({ where: { status: { in: states.slice(1, 3) } } }),
      db.productReview.count({ where: { approved: false } }),
    ]);
  const date = (d: Date) =>
    d.toLocaleDateString("fa-IR", { timeZone: "Asia/Tehran" });
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(Date.now() - (6 - i) * 86400000);
    return {
      name: day.toLocaleDateString("fa-IR", {
        weekday: "short",
        timeZone: "Asia/Tehran",
      }),
      value: paid
        .filter((o) => date(o.createdAt) === date(day))
        .reduce((n, o) => n + o.total, 0),
    };
  });
  const max = Math.max(1, ...days.map((d) => d.value));
  return (
    <div className="overview">
      <div className="opsTitle">
        <div>
          <h1>داشبورد مدیریت</h1>
          <p>
            {new Date().toLocaleDateString("fa-IR", {
              dateStyle: "full",
              timeZone: "Asia/Tehran",
            })}
          </p>
        </div>
        {!support && (
          <div className="shortcuts">
            <Link href="/admin?tab=3&new=1" prefetch={false}>
              <Plus />
              افزودن محصول
            </Link>
            <Link href="/admin?tab=6" prefetch={false}>
              <TicketPercent />
              تخفیف
            </Link>
            <Link href="/admin?tab=13" prefetch={false}>
              <Picture />
              بنرها
            </Link>
          </div>
        )}
      </div>
      <div className="opsAlerts">
        <Link href="/admin?tab=1&stage=processing" prefetch={false}>
          <Clock3 />
          {fa(wait)} سفارش در انتظار ارسال
        </Link>
        {!support && (
          <Link href="/admin?tab=3&low=1" prefetch={false}>
            <AlertCircle />
            {fa(low.length)} تنوع با موجودی کم
          </Link>
        )}
        <Link href="/admin?tab=2&pending=1" prefetch={false}>
          <MessageSquare />
          {fa(reviews)} نظر در انتظار تأیید
        </Link>
      </div>
      <div className="opsStats">
        <Link href={support ? "/admin?tab=1" : "/admin?tab=24"} prefetch={false}>
          <Wallet />
          مجموع فروش
          <strong>{money(paid.reduce((n, o) => n + o.total, 0))}</strong>
          <small>{fa(paid.length)} پرداخت موفق</small>
        </Link>
        <Link href="/admin?tab=1" prefetch={false}>
          <ShoppingBag />
          سفارش‌ها<strong>{fa(total)}</strong>
          <small>مشاهده سفارش‌ها ←</small>
        </Link>
        {!support && (
          <>
            <Link href="/admin?tab=5" prefetch={false}>
              <Users />
              مشتریان<strong>{fa(users)}</strong>
              <small>مدیریت حساب‌ها ←</small>
            </Link>
            <Link href="/admin?tab=3" prefetch={false}>
              <Boxes />
              محصولات فعال<strong>{fa(goods)}</strong>
              <small>مدیریت کالا ←</small>
            </Link>
          </>
        )}
      </div>
      <div className="opsGrid">
        <div className="pcard">
          <div className="phead">
            <h3>فروش هفت روز اخیر</h3>
            {!support && (
              <Link href="/admin?tab=24" prefetch={false}>
                گزارش کامل <ArrowUpLeft />
              </Link>
            )}
          </div>
          <strong>{money(days.reduce((n, d) => n + d.value, 0))}</strong>
          <div className="weekly" dir="ltr">
            {days.map((d) => (
              <div key={d.name} title={money(d.value)}>
                <small>{d.value ? fa(d.value) : "۰"}</small>
                <i style={{ height: Math.max(2, (d.value / max) * 108) }} />
                {d.name}
              </div>
            ))}
          </div>
        </div>
        <div className="pcard">
          <div className="phead">
            <h3>هشدار موجودی</h3>
            {!support && (
              <Link href="/admin?tab=3&low=1" prefetch={false}>
                همه <ArrowUpLeft />
              </Link>
            )}
          </div>
          {!low.length && <p>همه کالاهای فعال بیش از سه عدد موجودی دارند.</p>}
          {low.slice(0, 3).map((x) => (
            <Link
              key={x.id}
              className="stockLine"
              prefetch={false}
              href={
                support
                  ? "/product/" + x.product.slug
                  : "/admin?tab=3&focus=" + x.product.id
              }
            >
              <img alt="" src={x.product.images[0]?.url || "/brand.webp"} />
              <span>
                {x.product.name}
                <small>
                  {x.color} • {x.size}
                </small>
              </span>
              <b>{x.stock ? fa(x.stock) + " عدد" : "ناموجود"}</b>
            </Link>
          ))}
        </div>
      </div>
      <div className="pcard">
        <div className="phead">
          <h3>آخرین سفارش‌ها</h3>
          <Link href="/admin?tab=1" prefetch={false}>
            همه سفارش‌ها <ArrowUpLeft />
          </Link>
        </div>
        {!latest.length && <p>هنوز سفارشی ثبت نشده است.</p>}
        {latest.map((o) => (
          <Link
            className="recentOrder"
            key={o.id}
            prefetch={false}
            href={"/admin?tab=1&focus=" + o.id}
          >
            <bdi>{o.user.name || o.user.phone}</bdi>
            <span>{date(o.createdAt)}</span>
            <strong>{money(o.total)}</strong>
            <em data-state={states.indexOf(o.status)}>{o.status}</em>
          </Link>
        ))}
      </div>
    </div>
  );
}
