import { db } from "../../lib";
import { states, money, fa } from "../../money";
import {
  LayoutDashboard,
  ShoppingBag,
  MessageSquare,
  Package,
  FolderTree,
  Users,
  TicketPercent,
  Truck,
  Settings,
  CreditCard,
  MessageCircle,
  History,
  Shield,
  Image as Picture,
  Layers,
  Newspaper,
  Megaphone,
  ChartColumn,
  ShoppingCart,
  Mail,
  Send,
  Bell,
  BellRing,
  Undo2,
  Sheet,
  TrendingUp,
  Wallet,
  Smartphone,
  AtSign,
  Mails,
  Headphones,
  ArrowUpLeft,
  Plus,
  Boxes,
  AlertCircle,
  Clock3,
} from "lucide-react";
const icons = [
  LayoutDashboard,
  ShoppingBag,
  MessageSquare,
  Package,
  FolderTree,
  Users,
  TicketPercent,
  Truck,
  Settings,
  CreditCard,
  MessageCircle,
  History,
  Shield,
  Picture,
  Layers,
  Newspaper,
  Megaphone,
  ChartColumn,
  ShoppingCart,
  Mail,
  Send,
  BellRing,
  Undo2,
  Sheet,
  TrendingUp,
  Wallet,
  Smartphone,
  AtSign,
  Mails,
  Headphones,
  Boxes,
  Layers,
  Bell,
  Layers,
  LayoutDashboard,
  Layers,
];
const groups: [string, number[]][] = [
  ["عملیات روزانه", [0, 1, 29, 32, 19, 22, 9]],
  ["کاتالوگ و انبار", [3, 30, 4, 23, 21, 2]],
  ["مشتریان و بازاریابی", [5, 6, 16, 18, 20]],
  ["محتوای فروشگاه", [34, 35, 33, 31, 13, 14, 15]],
  ["گزارش‌ها", [24, 17, 10, 28, 11]],
  ["تنظیمات", [8, 7, 25, 26, 27, 12]],
];
export function Sidebar({
  allowed,
  i,
  counts,
}: {
  allowed: string[];
  i: number;
  counts: Record<number, number>;
}) {
  return (
    <aside>
      <input type="checkbox" id="manage-menu" />
      <label htmlFor="manage-menu">☰ بخش‌های مدیریت</label>
      <div>
        {groups.map(
          ([name, ids]) =>
            ids.some((k) => allowed[k]) && (
              <div className="navGroup" key={name}>
                <small>{name}</small>
                {ids.map((k) => {
                  const Icon = icons[k];
                  return allowed[k] ? (
                    <a
                      href={"?tab=" + k}
                      aria-current={i === k ? "page" : undefined}
                      key={k}
                    >
                      <Icon size={18} />
                      {allowed[k]}
                      {!!counts[k] && <b>{fa(counts[k])}</b>}
                    </a>
                  ) : null;
                })}
              </div>
            ),
        )}
      </div>
    </aside>
  );
}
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
            <a href="?tab=3&new=1">
              <Plus />
              افزودن محصول
            </a>
            <a href="?tab=6">
              <TicketPercent />
              تخفیف
            </a>
            <a href="?tab=13">
              <Picture />
              بنرها
            </a>
          </div>
        )}
      </div>
      <div className="opsAlerts">
        <a href="?tab=1&stage=processing">
          <Clock3 />
          {fa(wait)} سفارش در انتظار ارسال
        </a>
        {!support && (
          <a href="?tab=3&low=1">
            <AlertCircle />
            {fa(low.length)} تنوع با موجودی کم
          </a>
        )}
        <a href="?tab=2&pending=1">
          <MessageSquare />
          {fa(reviews)} نظر در انتظار تأیید
        </a>
      </div>
      <div className="opsStats">
        <a href={support ? "?tab=1" : "?tab=24"}>
          <Wallet />
          مجموع فروش
          <strong>{money(paid.reduce((n, o) => n + o.total, 0))}</strong>
          <small>{fa(paid.length)} پرداخت موفق</small>
        </a>
        <a href="?tab=1">
          <ShoppingBag />
          سفارش‌ها<strong>{fa(total)}</strong>
          <small>مشاهده سفارش‌ها ←</small>
        </a>
        {!support && (
          <>
            <a href="?tab=5">
              <Users />
              مشتریان<strong>{fa(users)}</strong>
              <small>مدیریت حساب‌ها ←</small>
            </a>
            <a href="?tab=3">
              <Boxes />
              محصولات فعال<strong>{fa(goods)}</strong>
              <small>مدیریت کالا ←</small>
            </a>
          </>
        )}
      </div>
      <div className="opsGrid">
        <div className="pcard">
          <div className="phead">
            <h3>فروش هفت روز اخیر</h3>
            {!support && (
              <a href="?tab=24">
                گزارش کامل <ArrowUpLeft />
              </a>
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
              <a href="?tab=3&low=1">
                همه <ArrowUpLeft />
              </a>
            )}
          </div>
          {!low.length && <p>همه کالاهای فعال بیش از سه عدد موجودی دارند.</p>}
          {low.slice(0, 3).map((x) => (
            <a
              key={x.id}
              className="stockLine"
              href={
                support
                  ? "/product/" + x.product.slug
                  : "?tab=3&q=" + encodeURIComponent(x.product.name)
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
            </a>
          ))}
        </div>
      </div>
      <div className="pcard">
        <div className="phead">
          <h3>آخرین سفارش‌ها</h3>
          <a href="?tab=1">
            همه سفارش‌ها <ArrowUpLeft />
          </a>
        </div>
        {!latest.length && <p>هنوز سفارشی ثبت نشده است.</p>}
        {latest.map((o) => (
          <a className="recentOrder" key={o.id} href={"?tab=1&focus=" + o.id}>
            <bdi>{o.user.name || o.user.phone}</bdi>
            <span>{date(o.createdAt)}</span>
            <strong>{money(o.total)}</strong>
            <em data-state={states.indexOf(o.status)}>{o.status}</em>
          </a>
        ))}
      </div>
    </div>
  );
}
