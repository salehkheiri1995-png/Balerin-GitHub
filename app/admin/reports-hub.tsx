"use client";
import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Eye,
  Mail,
  MessageCircle,
  Package,
  Printer,
  Search,
  Settings,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Wallet,
  XCircle,
} from "lucide-react";
import { fa, money } from "../../money";
import { Export, printCard } from "../panel-shared";

/* =========================== 1. SALES REPORT (tab=24) =========================== */
export type SalesOrderRow = {
  createdAt: string;
  jalaliDate: string;
  total: number;
  items: { name: string; qty: number; price: number }[];
};

export function SalesReportHub({ sales }: { sales: SalesOrderRow[] }) {
  const [days, setDays] = useState<number>(30); // 0 = all time
  const [groupBy, setGroupBy] = useState<"day" | "month" | "year">("day");

  const { currentOrders, prevRevenue, totalRevenue, totalUnits, avgOrder, topVariants, timeline } =
    useMemo(() => {
      const now = Date.now();
      const span = days * 86400000;
      const inCurrent =
        days === 0
          ? sales
          : sales.filter((o) => {
              const t = +new Date(o.createdAt);
              return t > now - span && t <= now;
            });
      const inPrev =
        days === 0
          ? []
          : sales.filter((o) => {
              const t = +new Date(o.createdAt);
              return t > now - 2 * span && t <= now - span;
            });
      const sum = (list: SalesOrderRow[]) => list.reduce((n, o) => n + o.total, 0);
      const rev = sum(inCurrent);
      const prevRev = sum(inPrev);
      let units = 0;
      const variantMap = new Map<string, { qty: number; revenue: number }>();
      for (const o of inCurrent) {
        for (const it of o.items) {
          units += it.qty;
          const prev = variantMap.get(it.name) || { qty: 0, revenue: 0 };
          variantMap.set(it.name, {
            qty: prev.qty + it.qty,
            revenue: prev.revenue + it.qty * it.price,
          });
        }
      }
      const variants = [...variantMap.entries()]
        .map(([name, v]) => ({ name, ...v }))
        .sort((a, b) => b.qty - a.qty);

      const sliceLen = groupBy === "day" ? 3 : groupBy === "month" ? 2 : 1;
      const bucketMap = new Map<string, { total: number; count: number }>();
      for (const o of inCurrent) {
        const key = o.jalaliDate.split("/").slice(0, sliceLen).join("/");
        const cur = bucketMap.get(key) || { total: 0, count: 0 };
        bucketMap.set(key, { total: cur.total + o.total, count: cur.count + 1 });
      }
      const buckets = [...bucketMap.entries()]
        .map(([key, v]) => ({ key, ...v }))
        .sort((a, b) => b.key.localeCompare(a.key));

      return {
        currentOrders: inCurrent,
        prevRevenue: prevRev,
        totalRevenue: rev,
        totalUnits: units,
        avgOrder: inCurrent.length ? Math.round(rev / inCurrent.length) : 0,
        topVariants: variants,
        timeline: buckets,
      };
    }, [sales, days, groupBy]);

  const growthPct =
    days > 0 && prevRevenue > 0
      ? Math.round(((totalRevenue - prevRevenue) / prevRevenue) * 100)
      : null;
  const maxTimeline = Math.max(1, ...timeline.map((x) => x.total));
  const maxQty = Math.max(1, topVariants[0]?.qty || 1);

  return (
    <div className="catHub rpPrintable">
      <div className="catToolbar">
        <div className="catChipBar">
          {(
            [
              [7, "۷ روز اخیر"],
              [30, "۳۰ روز اخیر"],
              [90, "۹۰ روز اخیر"],
              [365, "۱ سال اخیر"],
              [0, "کل دوره"],
            ] as const
          ).map(([d, lbl]) => (
            <button
              key={d}
              type="button"
              className={days === d ? "catChip on" : "catChip"}
              onClick={() => setDays(d)}
            >
              {lbl}
            </button>
          ))}
        </div>
        <div className="peActionRow">
          <button
            type="button"
            className="outline opsTinyBtn"
            onClick={(e) => {
              const el = e.currentTarget.closest<HTMLElement>(".rpPrintable");
              if (el) printCard(el);
            }}
          >
            <Printer size={15} /> چاپ گزارش
          </button>
          <Export
            file="balerin-sales-report"
            rows={[
              ["کالا و تنوع", "تعداد فروش", "درآمد تقریبی (تومان)"],
              ...topVariants.map((v) => [v.name, v.qty, v.revenue]),
            ]}
          />
        </div>
      </div>

      <div className="catKpiRow">
        <div className="catKpi">
          <div className="catKpiIcon indigo">
            <Wallet size={20} />
          </div>
          <div>
            <span>فروش این دوره</span>
            <strong>{money(totalRevenue)}</strong>
            {growthPct !== null && (
              <small className={growthPct >= 0 ? "rpTrend up" : "rpTrend down"}>
                {growthPct >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                {fa(Math.abs(growthPct))}٪ نسبت به دوره قبل ({money(prevRevenue)})
              </small>
            )}
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon green">
            <ShoppingBag size={20} />
          </div>
          <div>
            <span>سفارش‌های پرداخت‌شده</span>
            <strong>{fa(currentOrders.length)}</strong>
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon amber">
            <BarChart3 size={20} />
          </div>
          <div>
            <span>میانگین مبلغ هر سفارش</span>
            <strong>{money(avgOrder)}</strong>
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon slate">
            <Package size={20} />
          </div>
          <div>
            <span>مجموع اقلام فروخته‌شده</span>
            <strong>{fa(totalUnits)} عدد</strong>
          </div>
        </div>
      </div>

      <div className="rpGrid2">
        <section className="peCard">
          <div className="peCardHead">
            <div>
              <h2>روند درآمد سفارش‌های پرداخت‌شده</h2>
              <p>مجموع مبلغ سفارش‌های تأییدشده بر اساس تاریخ شمسی</p>
            </div>
            <div className="catChipBar">
              {(
                [
                  ["day", "روزانه"],
                  ["month", "ماهانه"],
                  ["year", "سالانه"],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  className={groupBy === k ? "catChip on" : "catChip"}
                  onClick={() => setGroupBy(k)}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {!timeline.length ? (
            <div className="cmEmptyBox">
              <BarChart3 size={28} />
              <strong>در این بازه سفارش پرداخت‌شده‌ای ثبت نشده است</strong>
            </div>
          ) : (
            <div className="rpBarList">
              {timeline.map((row) => (
                <div key={row.key} className="rpBarRow">
                  <div className="rpBarHead">
                    <bdi className="rpDate">{row.key}</bdi>
                    <span>
                      <strong>{money(row.total)}</strong>
                      <small> ({fa(row.count)} سفارش)</small>
                    </span>
                  </div>
                  <div className="rpBarTrack">
                    <div
                      className="rpBarFill"
                      style={{ width: `${Math.max(3, Math.round((row.total / maxTimeline) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="peCard">
          <div className="peCardHead">
            <div>
              <h2>پرفروش‌ترین کالاها به تفکیک رنگ و سایز</h2>
              <p>تعداد فروش و سهم درآمد در بازه انتخاب‌شده</p>
            </div>
          </div>

          {!topVariants.length ? (
            <div className="cmEmptyBox">
              <Package size={28} />
              <strong>موردی برای نمایش وجود ندارد</strong>
            </div>
          ) : (
            <div className="rpBarList">
              {topVariants.slice(0, 20).map((v, idx) => (
                <div key={v.name} className="rpBarRow">
                  <div className="rpBarHead">
                    <span className="rpRankName">
                      <b>{fa(idx + 1)}</b> {v.name}
                    </span>
                    <span>
                      <strong>{fa(v.qty)} عدد</strong>
                      <small> • {money(v.revenue)}</small>
                    </span>
                  </div>
                  <div className="rpBarTrack">
                    <div
                      className="rpBarFill alt"
                      style={{ width: `${Math.max(4, Math.round((v.qty / maxQty) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/* =========================== 2. PRODUCT PERFORMANCE REPORT (tab=17) =========================== */
export type ProductReportItem = {
  id: string;
  name: string;
  slug: string;
  image: string;
  category: string;
  price: number;
  sale: number | null;
  views: number;
  units: number;
  revenue: number;
  stock: number;
  active: boolean;
};

export function ProductReportHub({ items }: { items: ProductReportItem[] }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "best" | "zero" | "low">("all");
  const [sort, setSort] = useState<"units" | "views" | "revenue" | "conv" | "lowUnits">("units");
  const [page, setPage] = useState(0);

  const stats = useMemo(() => {
    const totalViews = items.reduce((s, x) => s + x.views, 0);
    const totalUnits = items.reduce((s, x) => s + x.units, 0);
    const zeroSales = items.filter((x) => x.units === 0).length;
    const conv = totalViews > 0 ? ((totalUnits / totalViews) * 100).toFixed(1) : "0";
    return { total: items.length, totalViews, totalUnits, zeroSales, conv };
  }, [items]);

  const topViewed = useMemo(
    () => [...items].sort((a, b) => b.views - a.views).slice(0, 5),
    [items],
  );
  const topSold = useMemo(
    () => [...items].sort((a, b) => b.units - a.units || b.revenue - a.revenue).slice(0, 5),
    [items],
  );
  const slowMovers = useMemo(
    () =>
      [...items]
        .filter((x) => x.active)
        .sort((a, b) => a.units - b.units || b.views - a.views)
        .slice(0, 5),
    [items],
  );

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = items.filter((x) => {
      if (filter === "best" && x.units === 0) return false;
      if (filter === "zero" && x.units > 0) return false;
      if (filter === "low" && x.stock > 3) return false;
      if (!term) return true;
      return (x.name + " " + x.slug + " " + x.category).toLowerCase().includes(term);
    });
    return [...list].sort((a, b) => {
      if (sort === "views") return b.views - a.views;
      if (sort === "revenue") return b.revenue - a.revenue;
      if (sort === "lowUnits") return a.units - b.units || b.views - a.views;
      if (sort === "conv") {
        const ca = a.views ? a.units / a.views : 0;
        const cb = b.views ? b.units / b.views : 0;
        return cb - ca;
      }
      return b.units - a.units || b.views - a.views;
    });
  }, [items, q, filter, sort]);

  const pageSize = 25;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const slice = filtered.slice(page * pageSize, (page + 1) * pageSize);

  return (
    <div className="catHub">
      <div className="catKpiRow">
        <div className="catKpi">
          <div className="catKpiIcon indigo">
            <Package size={20} />
          </div>
          <div>
            <span>کل محصولات</span>
            <strong>{fa(stats.total)}</strong>
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon green">
            <Eye size={20} />
          </div>
          <div>
            <span>مجموع بازدید صفحات</span>
            <strong>{fa(stats.totalViews)}</strong>
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon amber">
            <ShoppingBag size={20} />
          </div>
          <div>
            <span>مجموع فروش ثبت‌شده</span>
            <strong>{fa(stats.totalUnits)} عدد</strong>
            <small>نرخ تبدیل کل: {stats.conv}٪</small>
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon red">
            <AlertTriangle size={20} />
          </div>
          <div>
            <span>محصولات بدون فروش</span>
            <strong>{fa(stats.zeroSales)}</strong>
          </div>
        </div>
      </div>

      <div className="rpPodiumGrid">
        {[
          { title: "پربازدیدترین محصولات", list: topViewed, metric: (x: ProductReportItem) => `${fa(x.views)} بازدید` },
          { title: "پرفروش‌ترین محصولات", list: topSold, metric: (x: ProductReportItem) => `${fa(x.units)} فروش` },
          { title: "کم‌فروش‌ترین (نیازمند بررسی)", list: slowMovers, metric: (x: ProductReportItem) => `${fa(x.units)} فروش • ${fa(x.views)} بازدید` },
        ].map((col) => (
          <section key={col.title} className="peCard">
            <h3 className="rpSubTitle">{col.title}</h3>
            <div className="rpMiniList">
              {col.list.map((p, idx) => (
                <a key={p.id} href={"?tab=3&focus=" + p.id} className="rpMiniRow">
                  <span className="rpMiniIdx">{fa(idx + 1)}</span>
                  <img src={p.image} alt="" loading="lazy" />
                  <div className="rpMiniInfo">
                    <strong>{p.name}</strong>
                    <small>{col.metric(p)}</small>
                  </div>
                  <ArrowUpRight size={15} />
                </a>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="catToolbar">
        <div className="catSearchBox">
          <Search size={17} />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(0);
            }}
            placeholder="جستجو در نام محصول، دسته یا کد لاتین…"
          />
        </div>
        <div className="catChipBar">
          {(
            [
              ["all", "همه"],
              ["best", "دارای فروش"],
              ["zero", "بدون فروش"],
              ["low", "کم‌موجود (≤۳)"],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              className={filter === k ? "catChip on" : "catChip"}
              onClick={() => {
                setFilter(k);
                setPage(0);
              }}
            >
              {lbl}
            </button>
          ))}
        </div>
        <select
          className="rpSelect"
          value={sort}
          aria-label="مرتب‌سازی"
          onChange={(e) => setSort(e.target.value as typeof sort)}
        >
          <option value="units">بیشترین فروش</option>
          <option value="views">بیشترین بازدید</option>
          <option value="revenue">بیشترین درآمد</option>
          <option value="conv">بالاترین نرخ تبدیل</option>
          <option value="lowUnits">کمترین فروش</option>
        </select>
        <Export
          file="balerin-products-report"
          rows={[
            ["نام محصول", "کد", "دسته", "بازدید", "تعداد فروش", "درآمد (تومان)", "موجودی"],
            ...filtered.map((x) => [
              x.name,
              x.slug,
              x.category,
              x.views,
              x.units,
              x.revenue,
              x.stock,
            ]),
          ]}
        />
      </div>

      <div className="peCard" style={{ padding: 0, overflow: "hidden" }}>
        <div className="opsTableWrap">
          <table className="opsPayTable">
            <thead>
              <tr>
                <th>محصول</th>
                <th>دسته</th>
                <th>بازدید</th>
                <th>فروش</th>
                <th>نرخ تبدیل</th>
                <th>درآمد</th>
                <th>موجودی</th>
                <th>عملیات</th>
              </tr>
            </thead>
            <tbody>
              {slice.map((p) => {
                const rate = p.views > 0 ? ((p.units / p.views) * 100).toFixed(1) : "0";
                return (
                  <tr key={p.id}>
                    <td>
                      <div className="grCellUser">
                        <img
                          src={p.image}
                          alt=""
                          loading="lazy"
                          style={{ width: 34, height: 42, borderRadius: 8, objectFit: "cover" }}
                        />
                        <div>
                          <strong style={{ display: "block", fontSize: 13 }}>{p.name}</strong>
                          <small dir="ltr" style={{ color: "#64748b", fontSize: 11.5 }}>
                            {p.slug}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>{p.category}</td>
                    <td>{fa(p.views)}</td>
                    <td>
                      <strong>{fa(p.units)}</strong>
                    </td>
                    <td>{rate}٪</td>
                    <td>{money(p.revenue)}</td>
                    <td>
                      <span
                        className={
                          p.stock === 0
                            ? "catPill err"
                            : p.stock <= 3
                              ? "catPill warn"
                              : "catPill ok"
                        }
                      >
                        {fa(p.stock)} عدد
                      </span>
                    </td>
                    <td>
                      <a className="outline opsTinyBtn" href={"?tab=3&focus=" + p.id}>
                        ویرایش
                      </a>
                    </td>
                  </tr>
                );
              })}
              {!slice.length && (
                <tr>
                  <td colSpan={8} style={{ textAlign: "center", padding: 28, color: "#64748b" }}>
                    محصولی با این فیلتر پیدا نشد.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {pageCount > 1 && (
        <div className="rpPager">
          <button
            type="button"
            className="outline opsTinyBtn"
            disabled={page === 0}
            onClick={() => setPage((p) => p - 1)}
          >
            صفحه قبل
          </button>
          <span>
            صفحه {fa(page + 1)} از {fa(pageCount)} ({fa(filtered.length)} مورد)
          </span>
          <button
            type="button"
            className="outline opsTinyBtn"
            disabled={page >= pageCount - 1}
            onClick={() => setPage((p) => p + 1)}
          >
            صفحه بعد
          </button>
        </div>
      )}
    </div>
  );
}

/* =========================== 3. SMS & EMAIL LOGS (tab=10, tab=28) =========================== */
export type DispatchLogItem = {
  id: string;
  recipient: string;
  kind: string;
  success: boolean;
  date: string;
};

export function DispatchLogHub({
  channel,
  logs,
  canConfigure,
}: {
  channel: "sms" | "email";
  logs: DispatchLogItem[];
  canConfigure: boolean;
}) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | "ok" | "fail">("all");
  const [kind, setKind] = useState("");
  const [page, setPage] = useState(0);

  const isSms = channel === "sms";
  const kinds = useMemo(() => Array.from(new Set(logs.map((x) => x.kind))), [logs]);
  const okCount = useMemo(() => logs.filter((x) => x.success).length, [logs]);
  const failCount = logs.length - okCount;
  const rate = logs.length ? Math.round((okCount / logs.length) * 100) : 100;

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return logs.filter((x) => {
      if (status === "ok" && !x.success) return false;
      if (status === "fail" && x.success) return false;
      if (kind && x.kind !== kind) return false;
      if (!term) return true;
      return (x.recipient + " " + x.kind + " " + x.date).toLowerCase().includes(term);
    });
  }, [logs, q, status, kind]);

  const pageSize = 25;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const slice = filtered.slice(page * pageSize, (page + 1) * pageSize);

  return (
    <div className="catHub">
      <div className="catKpiRow">
        <div className="catKpi">
          <div className="catKpiIcon indigo">
            {isSms ? <MessageCircle size={20} /> : <Mail size={20} />}
          </div>
          <div>
            <span>کل {isSms ? "پیامک‌ها" : "ایمیل‌ها"}</span>
            <strong>{fa(logs.length)}</strong>
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon green">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span>ارسال موفق</span>
            <strong>{fa(okCount)}</strong>
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon red">
            <XCircle size={20} />
          </div>
          <div>
            <span>ارسال ناموفق</span>
            <strong>{fa(failCount)}</strong>
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon amber">
            <Activity size={20} />
          </div>
          <div>
            <span>نرخ تحویل موفق</span>
            <strong>{fa(rate)}٪</strong>
          </div>
        </div>
      </div>

      <div className="catToolbar">
        <div className="catSearchBox">
          <Search size={17} />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(0);
            }}
            placeholder={
              isSms ? "جستجو با شماره موبایل یا نوع پیامک…" : "جستجو با آدرس ایمیل یا نوع ایمیل…"
            }
          />
        </div>
        <div className="catChipBar">
          {(
            [
              ["all", "همه", logs.length],
              ["ok", "موفق", okCount],
              ["fail", "ناموفق", failCount],
            ] as const
          ).map(([k, lbl, cnt]) => (
            <button
              key={k}
              type="button"
              className={status === k ? "catChip on" : "catChip"}
              onClick={() => {
                setStatus(k);
                setPage(0);
              }}
            >
              {lbl} <b>{fa(cnt)}</b>
            </button>
          ))}
        </div>
        {kinds.length > 0 && (
          <select
            className="rpSelect"
            value={kind}
            aria-label="نوع رویداد"
            onChange={(e) => {
              setKind(e.target.value);
              setPage(0);
            }}
          >
            <option value="">همه انواع رویداد</option>
            {kinds.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        )}
        {canConfigure && (
          <a className="outline opsTinyBtn" href={isSms ? "?tab=26" : "?tab=27"}>
            <Settings size={15} /> {isSms ? "تنظیمات پنل پیامک" : "تنظیمات ایمیل"}
          </a>
        )}
      </div>

      <div className="peCard" style={{ padding: 0, overflow: "hidden" }}>
        <div className="opsTableWrap">
          <table className="opsPayTable">
            <thead>
              <tr>
                <th>گیرنده</th>
                <th>نوع پیام</th>
                <th>وضعیت</th>
                <th>تاریخ و زمان</th>
              </tr>
            </thead>
            <tbody>
              {slice.map((row) => (
                <tr key={row.id}>
                  <td>
                    <bdi className="opsRefCode" style={{ maxWidth: 260 }}>
                      {row.recipient}
                    </bdi>
                  </td>
                  <td>
                    <span className="cmMetaTag">{row.kind}</span>
                  </td>
                  <td>
                    <span className={row.success ? "catPill ok" : "catPill err"}>
                      {row.success ? "موفق" : "ناموفق"}
                    </span>
                  </td>
                  <td style={{ color: "#475569", fontSize: 13 }}>{row.date}</td>
                </tr>
              ))}
              {!slice.length && (
                <tr>
                  <td colSpan={4} style={{ textAlign: "center", padding: 28, color: "#64748b" }}>
                    گزارشی برای نمایش وجود ندارد.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {pageCount > 1 && (
        <div className="rpPager">
          <button
            type="button"
            className="outline opsTinyBtn"
            disabled={page === 0}
            onClick={() => setPage((p) => p - 1)}
          >
            صفحه قبل
          </button>
          <span>
            صفحه {fa(page + 1)} از {fa(pageCount)} ({fa(filtered.length)} مورد)
          </span>
          <button
            type="button"
            className="outline opsTinyBtn"
            disabled={page >= pageCount - 1}
            onClick={() => setPage((p) => p + 1)}
          >
            صفحه بعد
          </button>
        </div>
      )}
    </div>
  );
}

/* =========================== 4. AUDIT LOG (tab=11) =========================== */
export type AuditLogItem = {
  id: string;
  actor: string;
  action: string;
  target: string;
  date: string;
  today: boolean;
};

const actionLabels: Record<string, { label: string; tone: "ok" | "warn" | "err" | "muted" }> = {
  product: { label: "ثبت/ویرایش محصول", tone: "ok" },
  delete: { label: "حذف محصول", tone: "err" },
  quickStock: { label: "تغییر سریع موجودی/قیمت", tone: "ok" },
  bulk: { label: "ویرایش گروهی کالا", tone: "warn" },
  category: { label: "مدیریت دسته‌بندی", tone: "ok" },
  dropCategory: { label: "حذف دسته‌بندی", tone: "err" },
  order: { label: "تغییر وضعیت سفارش", tone: "ok" },
  batchOrders: { label: "تغییر گروهی سفارش‌ها", tone: "warn" },
  content: { label: "مدیریت محتوا/بنر/کالکشن", tone: "ok" },
  erase: { label: "حذف محتوا", tone: "err" },
  homepage: { label: "تنظیمات صفحه اصلی", tone: "ok" },
  showcase: { label: "چیدمان ویترین", tone: "ok" },
  interior: { label: "تنظیمات صفحات داخلی", tone: "ok" },
  theme: { label: "تغییر ظاهر و پوسته", tone: "ok" },
  setting: { label: "تغییر تنظیمات فروشگاه", tone: "warn" },
  shipping: { label: "تنظیم روش ارسال", tone: "ok" },
  dropShipping: { label: "حذف روش ارسال", tone: "err" },
  coupon: { label: "مدیریت کد تخفیف", tone: "ok" },
  dropCoupon: { label: "حذف کد تخفیف", tone: "err" },
  manager: { label: "تغییر دسترسی/مدیر", tone: "warn" },
  paymentSettings: { label: "تنظیمات درگاه پرداخت", tone: "warn" },
  smsSettings: { label: "تنظیمات پنل پیامک", tone: "warn" },
  mailSettings: { label: "تنظیمات ایمیل", tone: "warn" },
  review: { label: "بررسی نظر/پرسش", tone: "ok" },
  returnCase: { label: "رسیدگی به مرجوعی", tone: "warn" },
  reply: { label: "پاسخ تیکت پشتیبانی", tone: "ok" },
  handled: { label: "بستن پیام/تیکت", tone: "muted" },
  customer: { label: "ویرایش مشتری", tone: "ok" },
  block: { label: "مسدود/رفع مسدودیت مشتری", tone: "err" },
};

export function AuditLogHub({ logs }: { logs: AuditLogItem[] }) {
  const [q, setQ] = useState("");
  const [actor, setActor] = useState("");
  const [action, setAction] = useState("");
  const [page, setPage] = useState(0);

  const actors = useMemo(() => Array.from(new Set(logs.map((x) => x.actor))), [logs]);
  const actions = useMemo(() => Array.from(new Set(logs.map((x) => x.action))), [logs]);
  const todayCount = useMemo(() => logs.filter((x) => x.today).length, [logs]);
  const topAction = useMemo(() => {
    const counts = new Map<string, number>();
    for (const l of logs) counts.set(l.action, (counts.get(l.action) || 0) + 1);
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    if (!top) return "—";
    return actionLabels[top[0]]?.label || top[0];
  }, [logs]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return logs.filter((x) => {
      if (actor && x.actor !== actor) return false;
      if (action && x.action !== action) return false;
      if (!term) return true;
      const faLbl = actionLabels[x.action]?.label || "";
      return (x.actor + " " + x.action + " " + faLbl + " " + x.target + " " + x.date)
        .toLowerCase()
        .includes(term);
    });
  }, [logs, q, actor, action]);

  const pageSize = 25;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const slice = filtered.slice(page * pageSize, (page + 1) * pageSize);

  return (
    <div className="catHub">
      <div className="catKpiRow">
        <div className="catKpi">
          <div className="catKpiIcon indigo">
            <Activity size={20} />
          </div>
          <div>
            <span>کل رویدادهای ثبت‌شده</span>
            <strong>{fa(logs.length)}</strong>
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon green">
            <UserCheck size={20} />
          </div>
          <div>
            <span>مدیران فعال در گزارش</span>
            <strong>{fa(actors.length)}</strong>
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon amber">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span>فعالیت‌های امروز</span>
            <strong>{fa(todayCount)}</strong>
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon slate">
            <BarChart3 size={20} />
          </div>
          <div>
            <span>پرتکرارترین عملیات</span>
            <strong style={{ fontSize: 14 }}>{topAction}</strong>
          </div>
        </div>
      </div>

      <div className="catToolbar">
        <div className="catSearchBox">
          <Search size={17} />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(0);
            }}
            placeholder="جستجو در نام مدیر، عملیات یا شناسه هدف…"
          />
        </div>
        <select
          className="rpSelect"
          value={actor}
          aria-label="فیلتر مدیر"
          onChange={(e) => {
            setActor(e.target.value);
            setPage(0);
          }}
        >
          <option value="">همه مدیران</option>
          {actors.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
        <select
          className="rpSelect"
          value={action}
          aria-label="فیلتر عملیات"
          onChange={(e) => {
            setAction(e.target.value);
            setPage(0);
          }}
        >
          <option value="">همه عملیات‌ها</option>
          {actions.map((act) => (
            <option key={act} value={act}>
              {actionLabels[act]?.label || act}
            </option>
          ))}
        </select>
      </div>

      <div className="peCard" style={{ padding: 0, overflow: "hidden" }}>
        <div className="opsTableWrap">
          <table className="opsPayTable">
            <thead>
              <tr>
                <th>مدیر</th>
                <th>نوع عملیات</th>
                <th>شناسه / هدف</th>
                <th>زمان ثبت</th>
              </tr>
            </thead>
            <tbody>
              {slice.map((row) => {
                const meta = actionLabels[row.action] || { label: row.action, tone: "muted" };
                return (
                  <tr key={row.id}>
                    <td>
                      <div className="grCellUser">
                        <span className="grMiniAv">{row.actor.slice(0, 1).toUpperCase()}</span>
                        <strong>{row.actor}</strong>
                      </div>
                    </td>
                    <td>
                      <span className={`catPill ${meta.tone}`}>{meta.label}</span>
                    </td>
                    <td>
                      <bdi className="opsRefCode" style={{ maxWidth: 260 }}>
                        {row.target}
                      </bdi>
                    </td>
                    <td style={{ color: "#475569", fontSize: 13 }}>{row.date}</td>
                  </tr>
                );
              })}
              {!slice.length && (
                <tr>
                  <td colSpan={4} style={{ textAlign: "center", padding: 28, color: "#64748b" }}>
                    فعالیتی با این فیلتر پیدا نشد.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {pageCount > 1 && (
        <div className="rpPager">
          <button
            type="button"
            className="outline opsTinyBtn"
            disabled={page === 0}
            onClick={() => setPage((p) => p - 1)}
          >
            صفحه قبل
          </button>
          <span>
            صفحه {fa(page + 1)} از {fa(pageCount)} ({fa(filtered.length)} مورد)
          </span>
          <button
            type="button"
            className="outline opsTinyBtn"
            disabled={page >= pageCount - 1}
            onClick={() => setPage((p) => p + 1)}
          >
            صفحه بعد
          </button>
        </div>
      )}
    </div>
  );
}
