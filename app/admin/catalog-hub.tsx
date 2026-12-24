"use client";
import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BellRing,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FolderTree,
  Layers,
  MessageSquare,
  Minus,
  Package,
  Pencil,
  Plus,
  Save,
  Search,
  Sliders,
  Star,
  Tag,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { fa, money } from "../../money";
import { swatches } from "../boutique";
import {
  categoryPath,
  descendantIds,
  flattenCategoryTree,
} from "../../category-tree";

type ProductSummary = {
  id: string;
  name: string;
  slug: string;
  brand: string;
  price: number;
  sale: number | null;
  active: boolean;
  categoryId: string;
  categoryName: string;
  image: string;
  variants: { id: string; size: string; color: string; stock: number }[];
};

type CategoryRow = {
  id: string;
  name: string;
  parentId: string | null;
  productCount: number;
};

type WatchRow = {
  id: string;
  userId: string;
  userPhone: string;
  userName: string;
  variantId: string;
  size: string;
  color: string;
  stock: number;
  productId: string;
  productName: string;
  productSlug: string;
  productImage: string;
};

type ReviewRow = {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  productImage: string;
  question: boolean;
  rating: number | null;
  body: string;
  photo: string;
  answer: string;
  approved: boolean;
};

/* =========================================================
   1. Modern Product Catalog List (tab=3)
   ========================================================= */
export function ProductCatalog({
  items,
  categories,
  initialCat = "",
  initialPub = "",
  initialLow = false,
}: {
  items: ProductSummary[];
  categories: { id: string; name: string; parentId: string | null }[];
  initialCat?: string;
  initialPub?: string;
  initialLow?: boolean;
}) {
  const [term, setTerm] = useState("");
  const [cat, setCat] = useState(initialCat);
  const [status, setStatus] = useState<"all" | "active" | "inactive" | "low">(
    initialLow
      ? "low"
      : initialPub === "yes"
        ? "active"
        : initialPub === "no"
          ? "inactive"
          : "all",
  );
  const [sort, setSort] = useState<
    "newest" | "priceAsc" | "priceDesc" | "stockAsc"
  >("newest");
  const [limit, setLimit] = useState(24);
  const flatCats = useMemo(() => flattenCategoryTree(categories), [categories]);
  const selectedCatIds = useMemo(
    () => (cat ? descendantIds(categories, cat) : null),
    [categories, cat],
  );

  const stats = useMemo(() => {
    let activeCount = 0;
    let lowCount = 0;
    let totalUnits = 0;
    for (const p of items) {
      if (p.active) activeCount++;
      if (p.active && p.variants.some((v) => v.stock <= 3)) lowCount++;
      totalUnits += p.variants.reduce((n, v) => n + v.stock, 0);
    }
    return {
      total: items.length,
      active: activeCount,
      low: lowCount,
      units: totalUnits,
    };
  }, [items]);

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    const list = items.filter((p) => {
      if (selectedCatIds && !selectedCatIds.has(p.categoryId)) return false;
      if (status === "active" && !p.active) return false;
      if (status === "inactive" && p.active) return false;
      if (status === "low" && !(p.active && p.variants.some((v) => v.stock <= 3)))
        return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.variants.some((v) => v.color.toLowerCase().includes(q))
      );
    });
    const copy = [...list];
    if (sort === "priceAsc")
      copy.sort((a, b) => (a.sale ?? a.price) - (b.sale ?? b.price));
    else if (sort === "priceDesc")
      copy.sort((a, b) => (b.sale ?? b.price) - (a.sale ?? a.price));
    else if (sort === "stockAsc")
      copy.sort(
        (a, b) =>
          a.variants.reduce((n, v) => n + v.stock, 0) -
          b.variants.reduce((n, v) => n + v.stock, 0),
      );
    return copy;
  }, [items, term, cat, status, sort]);

  return (
    <div className="catShell">
      <div className="catHeaderBar">
        <div className="catStats">
          <button
            type="button"
            className={"catStat" + (status === "all" && !cat ? " on" : "")}
            onClick={() => {
              setStatus("all");
              setCat("");
            }}
          >
            <span>کل محصولات</span>
            <strong>{fa(stats.total)}</strong>
          </button>
          <button
            type="button"
            className={"catStat good" + (status === "active" ? " on" : "")}
            onClick={() => setStatus("active")}
          >
            <span>فعال در فروشگاه</span>
            <strong>{fa(stats.active)}</strong>
          </button>
          <button
            type="button"
            className={"catStat warn" + (status === "low" ? " on" : "")}
            onClick={() => setStatus("low")}
          >
            <span>کم‌موجود / ناموجود</span>
            <strong>{fa(stats.low)}</strong>
          </button>
          <div className="catStat">
            <span>مجموع موجودی انبار</span>
            <strong>{fa(stats.units)} عدد</strong>
          </div>
        </div>
        <div className="catQuickLinks">
          <a className="primary" href="?tab=3&new=1">
            <Plus size={17} />
            افزودن محصول جدید
          </a>
          <a className="outline" href="?tab=30">
            <Layers size={16} />
            موجودی و قیمت سریع
          </a>
          <a className="outline" href="?tab=23">
            <FileSpreadsheet size={16} />
            اکسل و ویرایش گروهی
          </a>
        </div>
      </div>

      <div className="catToolbar">
        <label className="catSearch">
          <Search size={17} />
          <input
            value={term}
            onChange={(e) => {
              setTerm(e.target.value);
              setLimit(24);
            }}
            placeholder="جستجوی نام، کد محصول، رنگ یا دسته…"
          />
        </label>
        <select
          value={cat}
          onChange={(e) => {
            setCat(e.target.value);
            setLimit(24);
          }}
        >
          <option value="">همه دسته‌بندی‌ها</option>
          {flatCats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.depth > 0 ? "↳ ".repeat(c.depth) + c.path : c.name}
            </option>
          ))}
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
        >
          <option value="newest">مرتب‌سازی: جدیدترین</option>
          <option value="priceAsc">ارزان‌ترین</option>
          <option value="priceDesc">گران‌ترین</option>
          <option value="stockAsc">کمترین موجودی</option>
        </select>
        <div className="catPills">
          {(
            [
              ["all", "همه"],
              ["active", "فعال"],
              ["inactive", "غیرفعال"],
              ["low", "کم‌موجود"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              className={"peChip" + (status === k ? " on" : "")}
              onClick={() => {
                setStatus(k);
                setLimit(24);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="catMetaRow">
        <span>
          نمایش <strong>{fa(Math.min(limit, filtered.length))}</strong> از{" "}
          <strong>{fa(filtered.length)}</strong> محصول
        </span>
        {(term || cat || status !== "all") && (
          <button
            type="button"
            className="peMiniBtn"
            onClick={() => {
              setTerm("");
              setCat("");
              setStatus("all");
            }}
          >
            پاک کردن فیلترها ×
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="peCard catEmpty">
          <Package size={32} />
          <strong>محصولی با این فیلتر پیدا نشد.</strong>
          <a className="primary" href="?tab=3&new=1">
            + افزودن محصول جدید
          </a>
        </div>
      ) : (
        <div className="catProductGrid">
          {filtered.slice(0, limit).map((p) => {
            const stock = p.variants.reduce((n, v) => n + v.stock, 0);
            const hasOut = p.variants.some((v) => v.stock === 0);
            const hasLow = p.variants.some((v) => v.stock > 0 && v.stock <= 3);
            const disc =
              p.sale && p.sale < p.price
                ? Math.round((1 - p.sale / p.price) * 100)
                : 0;
            const colors = Array.from(new Set(p.variants.map((v) => v.color)));
            return (
              <div key={p.id} className="catProdCard">
                <a className="catProdThumb" href={"?tab=3&focus=" + p.id}>
                  <img src={p.image || "/brand.webp"} alt={p.name} />
                  {disc > 0 && (
                    <span className="catDiscBadge">{fa(disc)}٪ تخفیف</span>
                  )}
                  <span className={"catPubBadge" + (p.active ? " on" : "")}>
                    {p.active ? "فعال" : "مخفی"}
                  </span>
                </a>
                <div className="catProdBody">
                  <div className="catProdTop">
                    <span className="peTag">{p.categoryName}</span>
                    <span className="catSlugText" dir="ltr">
                      {p.slug}
                    </span>
                  </div>
                  <a className="catProdName" href={"?tab=3&focus=" + p.id}>
                    {p.name}
                  </a>
                  <div className="catProdPrice">
                    <strong>{money(p.sale ?? p.price)}</strong>
                    {p.sale && <del>{money(p.price)}</del>}
                  </div>
                  <div className="catProdMeta">
                    <span
                      className={
                        "catStockPill " +
                        (stock === 0 ? "out" : hasOut || hasLow ? "low" : "ok")
                      }
                    >
                      {stock === 0
                        ? "ناموجود"
                        : `${fa(stock)} عدد (${fa(p.variants.length)} تنوع)`}
                    </span>
                    <span className="catColorDots">
                      {colors.slice(0, 4).map((c) => (
                        <i
                          key={c}
                          title={c}
                          style={{ background: swatches[c] || "#cbd5e1" }}
                        />
                      ))}
                    </span>
                  </div>
                  <div className="catProdActions">
                    <a
                      className="primary catEditBtn"
                      href={"?tab=3&focus=" + p.id}
                    >
                      <Pencil size={14} />
                      ویرایش
                    </a>
                    <a
                      className="outline"
                      href={"/product/" + p.slug}
                      target="_blank"
                      title="مشاهده در فروشگاه"
                    >
                      <ExternalLink size={14} />
                    </a>
                    <a
                      className="outline"
                      href={"?tab=35&stage=product&focus=" + p.id}
                      title="تنظیم صفحه اختصاصی"
                    >
                      <Sliders size={14} />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {limit < filtered.length && (
        <button
          type="button"
          className="outline catLoadMore"
          onClick={() => setLimit((n) => n + 24)}
        >
          نمایش محصولات بیشتر ({fa(filtered.length - limit)} باقی‌مانده)
        </button>
      )}
    </div>
  );
}

/* =========================================================
   2. Modern Quick Inventory & Pricing (tab=30)
   ========================================================= */
function InventoryItemCard({
  item,
  visibleVariant,
  onSaved,
}: {
  item: ProductSummary;
  visibleVariant: (v: ProductSummary["variants"][number]) => boolean;
  onSaved: (
    id: string,
    nextPrice: number,
    nextSale: number | null,
    nextStocks: Record<string, number>,
  ) => void;
}) {
  const [price, setPrice] = useState(String(item.price));
  const [sale, setSale] = useState(item.sale ? String(item.sale) : "");
  const [origPrice, setOrigPrice] = useState(item.price);
  const [origSale, setOrigSale] = useState(item.sale ?? "");
  const [stocks, setStocks] = useState<Record<string, number>>(() =>
    Object.fromEntries(item.variants.map((v) => [v.id, v.stock])),
  );
  const [origStocks, setOrigStocks] = useState<Record<string, number>>(() =>
    Object.fromEntries(item.variants.map((v) => [v.id, v.stock])),
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [errMsg, setErrMsg] = useState("");

  const dirty =
    Number(price) !== origPrice ||
    (sale.trim() === "" ? "" : Number(sale)) !== origSale ||
    item.variants.some((v) => stocks[v.id] !== origStocks[v.id]);

  const numPrice = Number(price) || 0;
  const numSale = Number(sale) || 0;
  const saleBad = sale.trim() !== "" && (numSale <= 0 || numSale >= numPrice);
  const disc =
    numPrice > 0 && numSale > 0 && numSale < numPrice
      ? Math.round((1 - numSale / numPrice) * 100)
      : 0;

  async function saveCard() {
    if (saving) return;
    if (numPrice <= 0) return setErrMsg("قیمت اصلی باید بزرگ‌تر از صفر باشد.");
    if (saleBad) return setErrMsg("قیمت ویژه باید کمتر از قیمت اصلی باشد.");
    setErrMsg("");
    setSavedMsg("");
    setSaving(true);
    try {
      const payload: Record<string, string> = {
        op: "inventory",
        id: item.id,
        original: String(origPrice),
        originalSale: String(origSale),
        price: String(Math.floor(numPrice)),
        sale: sale.trim() ? String(Math.floor(numSale)) : "",
      };
      for (const v of item.variants) {
        payload["old-" + v.id] = String(origStocks[v.id]);
        payload["qty-" + v.id] = String(Math.max(0, Math.floor(stocks[v.id] || 0)));
      }
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrMsg(data.error || "ذخیره انجام نشد. صفحه را تازه کنید.");
        return;
      }
      const savedPrice = Math.floor(numPrice);
      const savedSale = sale.trim() ? Math.floor(numSale) : null;
      setOrigPrice(savedPrice);
      setOrigSale(savedSale ?? "");
      setOrigStocks({ ...stocks });
      onSaved(item.id, savedPrice, savedSale, { ...stocks });
      setSavedMsg("تغییرات با موفقیت ذخیره شد ✓");
    } catch {
      setErrMsg("ارتباط با سرور برقرار نشد.");
    } finally {
      setSaving(false);
    }
  }

  const totalUnits = Object.values(stocks).reduce((s, n) => s + n, 0);

  return (
    <div className={"peCard invModernCard" + (dirty ? " dirty" : "")}>
      <div className="invModernHead">
        <div className="invProdInfo">
          <img src={item.image || "/brand.webp"} alt={item.name} />
          <div>
            <a href={"?tab=3&focus=" + item.id}>{item.name}</a>
            <small>
              {item.categoryName} • <bdi dir="ltr">{item.slug}</bdi> • مجموع{" "}
              {fa(totalUnits)} عدد
            </small>
          </div>
        </div>
        <div className="invHeadActions">
          {disc > 0 && <span className="peTag discount">{fa(disc)}٪ تخفیف</span>}
          {dirty && <span className="peTag req">ذخیره‌نشده</span>}
          <button
            type="button"
            className="outline peMiniBtn"
            onClick={() => {
              setSavedMsg("");
              setStocks((prev) =>
                Object.fromEntries(
                  Object.entries(prev).map(([k, val]) => [k, val + 5]),
                ),
              );
            }}
          >
            +۵ برای همه
          </button>
          <button
            type="button"
            className="primary invSaveBtn"
            disabled={saving || !dirty || saleBad}
            onClick={saveCard}
          >
            <Save size={15} />
            {saving ? "ذخیره…" : "ذخیره تغییرات"}
          </button>
        </div>
      </div>

      <div className="invPriceRow">
        <label className="peField">
          <span>
            قیمت اصلی (تومان) <span className="peReq">*</span>
          </span>
          <input
            type="number"
            dir="ltr"
            min={1000}
            step={1000}
            value={price}
            onChange={(e) => {
              setPrice(e.target.value);
              setSavedMsg("");
              setErrMsg("");
            }}
          />
        </label>
        <label className="peField">
          <span>
            قیمت ویژه <em className="peOpt">(اختیاری)</em>
          </span>
          <input
            type="number"
            dir="ltr"
            min={0}
            step={1000}
            value={sale}
            placeholder="خالی = بدون تخفیف"
            onChange={(e) => {
              setSale(e.target.value);
              setSavedMsg("");
              setErrMsg("");
            }}
          />
        </label>
      </div>

      <div className="invVarGrid">
        {item.variants.map((v) => {
          const val = stocks[v.id] ?? 0;
          const level = val === 0 ? "out" : val <= 3 ? "low" : "ok";
          return (
            <div
              key={v.id}
              hidden={!visibleVariant({ ...v, stock: val })}
              className={"invVarChip " + level}
            >
              <div className="invVarTitle">
                <i style={{ background: swatches[v.color] || "#cbd5e1" }} />
                <span>
                  {v.color} • <strong>{v.size}</strong>
                </span>
              </div>
              <div className="invStepper">
                <button
                  type="button"
                  aria-label="کاهش موجودی"
                  disabled={val <= 0}
                  onClick={() => {
                    setSavedMsg("");
                    setStocks((p) => ({ ...p, [v.id]: Math.max(0, val - 1) }));
                  }}
                >
                  <Minus size={14} />
                </button>
                <input
                  type="number"
                  dir="ltr"
                  min={0}
                  value={val}
                  onChange={(e) => {
                    setSavedMsg("");
                    setStocks((p) => ({
                      ...p,
                      [v.id]: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                    }));
                  }}
                />
                <button
                  type="button"
                  aria-label="افزایش موجودی"
                  onClick={() => {
                    setSavedMsg("");
                    setStocks((p) => ({ ...p, [v.id]: val + 1 }));
                  }}
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {savedMsg && (
        <div className="catSuccessInline" role="status">
          <CheckCircle2 size={15} />
          {savedMsg}
        </div>
      )}
      {errMsg && (
        <div className="peErrorBox" role="alert">
          {errMsg}
        </div>
      )}
    </div>
  );
}

export function QuickInventory({ items }: { items: ProductSummary[] }) {
  const [liveItems, setLiveItems] = useState(items);
  const [term, setTerm] = useState("");
  const [level, setLevel] = useState<"all" | "out" | "low">("all");
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");

  const allVars = useMemo(() => liveItems.flatMap((p) => p.variants), [liveItems]);
  const sizes = useMemo(
    () => Array.from(new Set(allVars.map((v) => v.size))),
    [allVars],
  );
  const colors = useMemo(
    () => Array.from(new Set(allVars.map((v) => v.color))),
    [allVars],
  );

  const visibleVariant = (v: ProductSummary["variants"][number]) =>
    (!size || v.size === size) &&
    (!color || v.color === color) &&
    (level === "all" ||
      (level === "out" && v.stock === 0) ||
      (level === "low" && v.stock > 0 && v.stock <= 3));

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    return liveItems.filter(
      (p) =>
        (!q ||
          p.name.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q)) &&
        p.variants.some(visibleVariant),
    );
  }, [liveItems, term, level, size, color]);

  const outCount = allVars.filter((v) => v.stock === 0).length;
  const lowCount = allVars.filter((v) => v.stock > 0 && v.stock <= 3).length;
  const totalUnits = allVars.reduce((n, v) => n + v.stock, 0);

  function exportCsv() {
    const rows: (string | number)[][] = [
      ["محصول", "کد", "سایز", "رنگ", "موجودی", "قیمت"],
      ...filtered.flatMap((p) =>
        p.variants
          .filter(visibleVariant)
          .map((v) => [p.name, p.slug, v.size, v.color, v.stock, p.sale ?? p.price]),
      ),
    ];
    const safe = (v: string | number) => {
      const s = String(v ?? "");
      return '"' + (/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replaceAll('"', '""') + '"';
    };
    const csv = "\ufeff" + rows.map((r) => r.map(safe).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "stock.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="catShell">
      <div className="catHeaderBar">
        <div className="catStats">
          <button
            type="button"
            className={"catStat" + (level === "all" ? " on" : "")}
            onClick={() => setLevel("all")}
          >
            <span>کالاهای فیلترشده</span>
            <strong>{fa(filtered.length)}</strong>
          </button>
          <button
            type="button"
            className={"catStat danger" + (level === "out" ? " on" : "")}
            onClick={() => setLevel("out")}
          >
            <span>تنوع ناموجود</span>
            <strong>{fa(outCount)}</strong>
          </button>
          <button
            type="button"
            className={"catStat warn" + (level === "low" ? " on" : "")}
            onClick={() => setLevel("low")}
          >
            <span>تنوع کم‌موجود (≤۳)</span>
            <strong>{fa(lowCount)}</strong>
          </button>
          <div className="catStat">
            <span>مجموع موجودی</span>
            <strong>{fa(totalUnits)} عدد</strong>
          </div>
        </div>
        <div className="catQuickLinks">
          <button type="button" className="outline" onClick={exportCsv}>
            <Download size={16} />
            خروجی CSV
          </button>
          <a className="outline" href="?tab=23">
            <FileSpreadsheet size={16} />
            اکسل و ویرایش گروهی
          </a>
        </div>
      </div>

      <div className="catToolbar">
        <label className="catSearch">
          <Search size={17} />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="جستجوی نام یا کد کالا…"
          />
        </label>
        <select value={size} onChange={(e) => setSize(e.target.value)}>
          <option value="">همه سایزها</option>
          {sizes.map((x) => (
            <option key={x} value={x}>
              {x}
            </option>
          ))}
        </select>
        <select value={color} onChange={(e) => setColor(e.target.value)}>
          <option value="">همه رنگ‌ها</option>
          {colors.map((x) => (
            <option key={x} value={x}>
              {x}
            </option>
          ))}
        </select>
        <div className="catPills">
          {(
            [
              ["all", "همه"],
              ["out", "ناموجود"],
              ["low", "کم‌موجود"],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              className={"peChip" + (level === k ? " on" : "")}
              onClick={() => setLevel(k)}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="peCard catEmpty">
          <Layers size={30} />
          <strong>موردی برای نمایش با این فیلتر وجود ندارد.</strong>
        </div>
      ) : (
        <div className="catInvList">
          {filtered.map((item) => (
            <InventoryItemCard
              key={item.id}
              item={item}
              visibleVariant={visibleVariant}
              onSaved={(id, nextPrice, nextSale, nextStocks) =>
                setLiveItems((prev) =>
                  prev.map((p) =>
                    p.id !== id
                      ? p
                      : {
                          ...p,
                          price: nextPrice,
                          sale: nextSale,
                          variants: p.variants.map((v) => ({
                            ...v,
                            stock: nextStocks[v.id] ?? v.stock,
                          })),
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
   3. Modern Category Manager (tab=4)
   ========================================================= */
export function CategoryManager({ categories }: { categories: CategoryRow[] }) {
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editParentId, setEditParentId] = useState("");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const nameInputRef = useRef<HTMLInputElement>(null);

  const flatAll = useMemo(() => flattenCategoryTree(categories), [categories]);
  const byId = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );
  const childrenMap = useMemo(() => {
    const map = new Map<string | null, CategoryRow[]>();
    for (const c of categories) {
      const key = c.parentId && byId.has(c.parentId) ? c.parentId : null;
      const list = map.get(key) || [];
      list.push(c);
      map.set(key, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.name.localeCompare(b.name, "fa"));
    }
    return map;
  }, [categories, byId]);

  const subtreeCount = (id: string) => {
    const ids = descendantIds(categories, id);
    let total = 0;
    for (const cid of ids) total += byId.get(cid)?.productCount || 0;
    return total;
  };

  async function saveCategory(payload: {
    id?: string;
    name: string;
    parentId: string;
  }) {
    if (!payload.name.trim()) {
      setError("نام دسته‌بندی (*) را وارد کنید.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          op: "category",
          id: payload.id || "",
          name: payload.name.trim(),
          parentId: payload.parentId,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "ذخیره دسته‌بندی انجام نشد.");
        setBusy(false);
        return;
      }
      location.reload();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
      setBusy(false);
    }
  }

  async function removeCategory(c: CategoryRow) {
    if (!confirm(`آیا از حذف دسته‌بندی «${c.name}» مطمئن هستید؟`)) return;
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ op: "dropCategory", id: c.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          data.error ||
            "این دسته‌بندی دارای محصول، زیردسته یا لینک فعال است و قابل حذف نیست.",
        );
        setBusy(false);
        return;
      }
      location.reload();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
      setBusy(false);
    }
  }

  function startAddSubcategory(targetParentId: string) {
    setParentId(targetParentId);
    setError("");
    nameInputRef.current?.focus();
    nameInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  const renderBranch = (parentKey: string | null, depth: number): React.ReactNode => {
    const nodes = childrenMap.get(parentKey) || [];
    return nodes.map((c) => {
      const isEditing = editingId === c.id;
      const kids = childrenMap.get(c.id) || [];
      const hasKids = kids.length > 0;
      const isCollapsed = Boolean(collapsed[c.id]);
      const totalProducts = subtreeCount(c.id);
      const blockedParents = isEditing ? descendantIds(categories, c.id) : null;
      return (
        <div key={c.id} className="catTreeGroup">
          <div
            className={"catTreeRow" + (depth > 0 ? " child" : "")}
            style={
              depth > 0
                ? { marginInlineStart: Math.min(depth, 6) * 24 }
                : undefined
            }
          >
            {isEditing ? (
              <div className="catInlineEdit">
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="نام دسته‌بندی *"
                />
                <select
                  value={editParentId}
                  onChange={(e) => setEditParentId(e.target.value)}
                >
                  <option value="">دسته اصلی (بدون والد)</option>
                  {flatAll
                    .filter((opt) => !blockedParents?.has(opt.id))
                    .map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {"— ".repeat(opt.depth)}
                        {opt.path}
                      </option>
                    ))}
                </select>
                <div className="catInlineBtns">
                  <button
                    type="button"
                    className="primary"
                    disabled={busy}
                    onClick={() =>
                      void saveCategory({
                        id: c.id,
                        name: editName,
                        parentId: editParentId,
                      })
                    }
                  >
                    <Check size={15} />
                    ذخیره
                  </button>
                  <button
                    type="button"
                    className="outline"
                    onClick={() => setEditingId(null)}
                  >
                    انصراف
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="catTreeInfo">
                  {hasKids ? (
                    <button
                      type="button"
                      className="catFoldBtn"
                      aria-label={isCollapsed ? "باز کردن زیردسته‌ها" : "بستن زیردسته‌ها"}
                      onClick={() =>
                        setCollapsed((prev) => ({
                          ...prev,
                          [c.id]: !prev[c.id],
                        }))
                      }
                    >
                      {isCollapsed ? (
                        <ChevronLeft size={15} />
                      ) : (
                        <ChevronDown size={15} />
                      )}
                    </button>
                  ) : (
                    <span className="catLeafDot" />
                  )}
                  <strong>{c.name}</strong>
                  {depth > 0 && (
                    <span className="catDepthBadge">سطح {fa(depth + 1)}</span>
                  )}
                  <span className="peTag">
                    {totalProducts !== c.productCount
                      ? `${fa(c.productCount)} مستقیم · ${fa(totalProducts)} کل`
                      : `${fa(c.productCount)} کالا`}
                  </span>
                  {hasKids && (
                    <span className="peTag discount">
                      {fa(kids.length)} زیردسته
                    </span>
                  )}
                </div>
                <div className="catTreeActions">
                  <button
                    type="button"
                    className="peMiniBtn"
                    onClick={() => startAddSubcategory(c.id)}
                  >
                    <Plus size={13} />
                    زیردسته
                  </button>
                  <a className="outline" href={"?tab=3&cat=" + c.id}>
                    کالاها
                  </a>
                  <button
                    type="button"
                    className="outline"
                    onClick={() => {
                      setEditingId(c.id);
                      setEditName(c.name);
                      setEditParentId(c.parentId || "");
                      setError("");
                    }}
                  >
                    <Pencil size={14} />
                    ویرایش
                  </button>
                  <button
                    type="button"
                    className="peRowDel"
                    title="حذف دسته‌بندی"
                    disabled={busy}
                    onClick={() => void removeCategory(c)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </>
            )}
          </div>
          {hasKids && !isCollapsed && renderBranch(c.id, depth + 1)}
        </div>
      );
    });
  };

  const selectedParentPath = parentId ? categoryPath(categories, parentId) : "";

  return (
    <div className="catShell">
      {error && (
        <div className="peErrorBox" role="alert">
          {error}
        </div>
      )}
      <div className="catTwoCol">
        <div className="peCard peSticky">
          <div className="peCardHead">
            <div className="peCardTitle">
              <FolderTree size={18} />
              <h3>افزودن دسته‌بندی جدید</h3>
            </div>
          </div>
          {selectedParentPath && (
            <div className="catParentBanner">
              <span>
                مسیر جدید:{" "}
                <strong>
                  {selectedParentPath} › {name.trim() || "…"}
                </strong>
              </span>
              <button
                type="button"
                className="peMiniBtn"
                onClick={() => setParentId("")}
              >
                تغییر به دسته اصلی
              </button>
            </div>
          )}
          <label className="peField">
            <span>
              نام دسته‌بندی <span className="peReq">*</span>
            </span>
            <input
              ref={nameInputRef}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثلاً چرمی، گاوی، گوسفندی، دست‌دوز…"
            />
          </label>
          <label className="peField">
            <span>
              دسته والد <em className="peOpt">(اختیاری · چندسطحی نامحدود)</em>
            </span>
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
            >
              <option value="">دسته اصلی (نمایش در منوی بالا)</option>
              {flatAll.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {"— ".repeat(opt.depth)}
                  {opt.path}
                </option>
              ))}
            </select>
            <small className="peHint">
              می‌توانید برای هر زیردسته دوباره زیردسته بسازید (مثلاً کت › چرمی ›
              گاوی › …).
            </small>
          </label>
          <button
            type="button"
            className="primary peSaveBtn"
            disabled={busy || !name.trim()}
            onClick={() => void saveCategory({ name, parentId })}
          >
            <Plus size={17} />
            {busy ? "در حال ثبت…" : "افزودن دسته‌بندی"}
          </button>
        </div>

        <div className="peCard">
          <div className="peCardHead">
            <div className="peCardTitle">
              <Layers size={18} />
              <h3>درخت دسته‌بندی‌های فروشگاه</h3>
            </div>
            <span className="peTag">{fa(categories.length)} دسته‌بندی</span>
          </div>
          {categories.length === 0 ? (
            <div className="catEmpty">
              <strong>هنوز دسته‌بندی ثبت نشده است.</strong>
            </div>
          ) : (
            <div className="catTree">{renderBranch(null, 0)}</div>
          )}
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   4. Modern Bulk & Excel Manager (tab=23)
   ========================================================= */
export function BulkAndExcelManager({
  items,
}: {
  items: { id: string; name: string; price: number; image: string }[];
}) {
  // Excel state
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [excelBusy, setExcelBusy] = useState(false);
  const [excelStatus, setExcelStatus] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const excelInputRef = useRef<HTMLInputElement>(null);

  // Bulk state
  const [term, setTerm] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [delta, setDelta] = useState("0");
  const [stock, setStock] = useState("");
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkMsg, setBulkMsg] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  const visibleItems = useMemo(() => {
    const q = term.trim().toLowerCase();
    return q
      ? items.filter((x) => x.name.toLowerCase().includes(q))
      : items;
  }, [items, term]);

  async function importExcel() {
    if (!excelFile || excelBusy) return;
    if (!confirm("قیمت، مشخصات و موجودی ردیف‌های فایل اکسل به‌روزرسانی شود؟"))
      return;
    setExcelBusy(true);
    setExcelStatus(null);
    try {
      const r = await fetch("/api/admin/sheet", {
        method: "POST",
        body: excelFile,
      });
      const data = await r.json().catch(() => ({}));
      setExcelStatus({
        ok: r.ok,
        text: r.ok
          ? `${fa(data.count)} ردیف با موفقیت از فایل اکسل ذخیره شد ✓`
          : data.error || "ورود فایل اکسل انجام نشد.",
      });
      if (r.ok) setExcelFile(null);
    } catch {
      setExcelStatus({ ok: false, text: "ارتباط با سرور برقرار نشد." });
    } finally {
      setExcelBusy(false);
    }
  }

  async function applyBulk() {
    if (!selected.length || bulkBusy) return;
    if (
      !confirm(
        `آیا تغییرات روی ${fa(selected.length)} محصول انتخاب‌شده اعمال شود؟`,
      )
    )
      return;
    setBulkBusy(true);
    setBulkMsg(null);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          op: "bulk",
          ids: selected,
          delta: delta || "0",
          stock,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBulkMsg({
          ok: false,
          text: data.error || "اعمال تغییرات گروهی ناموفق بود.",
        });
        setBulkBusy(false);
        return;
      }
      setBulkMsg({
        ok: true,
        text: `تغییرات روی ${fa(selected.length)} محصول اعمال شد ✓ در حال تازه‌سازی…`,
      });
      setTimeout(() => location.reload(), 700);
    } catch {
      setBulkMsg({ ok: false, text: "ارتباط با سرور برقرار نشد." });
      setBulkBusy(false);
    }
  }

  return (
    <div className="catShell">
      {/* Excel Import/Export Card */}
      <section className="peCard">
        <div className="peCardHead">
          <div className="peCardTitle">
            <FileSpreadsheet size={19} />
            <h3>ورود و خروجی اکسل محصولات (.xlsx)</h3>
          </div>
          <a href="/api/admin/sheet" className="primary">
            <Download size={16} />
            دریافت فایل اکسل فعلی
          </a>
        </div>

        <div className="catSteps3">
          <div>
            <b>۱</b>
            <span>فایل اکسل محصولات فعلی را دانلود کنید.</span>
          </div>
          <div>
            <b>۲</b>
            <span>قیمت، موجودی یا ردیف‌های جدید را در اکسل ویرایش کنید.</span>
          </div>
          <div>
            <b>۳</b>
            <span>فایل نهایی `.xlsx` را در کادر زیر بارگذاری کنید.</span>
          </div>
        </div>

        <div
          className="peDropzone"
          onClick={() => excelInputRef.current?.click()}
        >
          <UploadCloud size={26} />
          <strong>
            {excelFile
              ? `فایل انتخاب‌شده: ${excelFile.name}`
              : "برای انتخاب فایل اکسل (.xlsx) کلیک کنید"}
          </strong>
          <small>
            هر ردیف نشان‌دهنده یک ترکیب رنگ و سایز است. کالاهای حذف‌شده از فایل
            در فروشگاه حفظ می‌شوند.
          </small>
          <input
            ref={excelInputRef}
            type="file"
            accept=".xlsx"
            style={{ display: "none" }}
            onChange={(e) => {
              setExcelFile(e.target.files?.[0] || null);
              setExcelStatus(null);
            }}
          />
        </div>

        <div className="catBulkFoot">
          <button
            type="button"
            className="primary"
            disabled={!excelFile || excelBusy}
            onClick={importExcel}
          >
            <UploadCloud size={16} />
            {excelBusy ? "در حال پردازش فایل…" : "ورود و به‌روزرسانی از اکسل"}
          </button>
          {excelStatus && (
            <span
              className={excelStatus.ok ? "catSuccessInline" : "peErrorBox"}
              role="status"
            >
              {excelStatus.text}
            </span>
          )}
        </div>
      </section>

      {/* Bulk Price / Stock Card */}
      <section className="peCard">
        <div className="peCardHead">
          <div className="peCardTitle">
            <Tag size={18} />
            <h3>تغییر گروهی قیمت و موجودی</h3>
          </div>
          <span className="peTag req">{fa(selected.length)} محصول انتخاب‌شده</span>
        </div>

        <div className="peGrid2">
          <div className="peField">
            <span>درصد تغییر قیمت و قیمت ویژه (منفی = کاهش، مثبت = افزایش)</span>
            <input
              type="number"
              dir="ltr"
              min={-95}
              max={300}
              value={delta}
              onChange={(e) => setDelta(e.target.value)}
            />
            <div className="peChips">
              {["-20", "-10", "-5", "0", "+5", "+10", "+15", "+20"].map((v) => (
                <button
                  key={v}
                  type="button"
                  className={
                    "peChip" + (Number(delta) === Number(v) ? " on" : "")
                  }
                  onClick={() => setDelta(String(Number(v)))}
                >
                  {v}٪
                </button>
              ))}
            </div>
          </div>

          <label className="peField">
            <span>
              تنظیم موجودی یکسان برای همه سایزها و رنگ‌ها{" "}
              <em className="peOpt">(اختیاری)</em>
            </span>
            <input
              type="number"
              dir="ltr"
              min={0}
              value={stock}
              placeholder="خالی = بدون تغییر در موجودی"
              onChange={(e) => setStock(e.target.value)}
            />
            <small className="peHint">
              اگر عددی وارد کنید، موجودی تمام تنوع‌های کالاهای انتخابی به آن عدد
              تغییر می‌کند.
            </small>
          </label>
        </div>

        <div className="catToolbar">
          <label className="catSearch">
            <Search size={17} />
            <input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="جستجو و انتخاب محصولات…"
            />
          </label>
          <button
            type="button"
            className="outline"
            onClick={() => setSelected(visibleItems.map((x) => x.id))}
          >
            انتخاب همه ({fa(visibleItems.length)})
          </button>
          <button
            type="button"
            className="outline"
            disabled={!selected.length}
            onClick={() => setSelected([])}
          >
            لغو انتخاب
          </button>
        </div>

        <div className="catSelectGrid">
          {visibleItems.map((x) => {
            const on = selected.includes(x.id);
            return (
              <label key={x.id} className={"catPickCard" + (on ? " on" : "")}>
                <input
                  type="checkbox"
                  checked={on}
                  onChange={(e) =>
                    setSelected((prev) =>
                      e.target.checked
                        ? [...prev, x.id]
                        : prev.filter((id) => id !== x.id),
                    )
                  }
                />
                <img src={x.image || "/brand.webp"} alt="" />
                <div>
                  <strong>{x.name}</strong>
                  <small>{money(x.price)}</small>
                </div>
              </label>
            );
          })}
        </div>

        <div className="catBulkFoot">
          <button
            type="button"
            className="primary"
            disabled={!selected.length || bulkBusy}
            onClick={applyBulk}
          >
            <Save size={16} />
            {bulkBusy
              ? "در حال اعمال…"
              : `اعمال تغییرات روی ${fa(selected.length)} محصول`}
          </button>
          {bulkMsg && (
            <span
              className={bulkMsg.ok ? "catSuccessInline" : "peErrorBox"}
              role="status"
            >
              {bulkMsg.text}
            </span>
          )}
        </div>
      </section>
    </div>
  );
}

/* =========================================================
   5. Modern Restock Watchlist Manager (tab=21)
   ========================================================= */
export function WatchlistManager({ rows }: { rows: WatchRow[] }) {
  const grouped = useMemo(() => {
    const map = new Map<
      string,
      {
        variantId: string;
        productId: string;
        productName: string;
        productSlug: string;
        productImage: string;
        color: string;
        size: string;
        stock: number;
        users: { id: string; phone: string; name: string }[];
      }
    >();
    for (const r of rows) {
      const cur = map.get(r.variantId) || {
        variantId: r.variantId,
        productId: r.productId,
        productName: r.productName,
        productSlug: r.productSlug,
        productImage: r.productImage,
        color: r.color,
        size: r.size,
        stock: r.stock,
        users: [],
      };
      cur.users.push({ id: r.userId, phone: r.userPhone, name: r.userName });
      map.set(r.variantId, cur);
    }
    return Array.from(map.values()).sort(
      (a, b) => b.users.length - a.users.length,
    );
  }, [rows]);

  const uniqueUsers = new Set(rows.map((r) => r.userId)).size;

  return (
    <div className="catShell">
      <div className="catStats">
        <div className="catStat">
          <span>کل درخواست‌های موجودی</span>
          <strong>{fa(rows.length)}</strong>
        </div>
        <div className="catStat warn">
          <span>تنوع‌های پرمتقاضی</span>
          <strong>{fa(grouped.length)}</strong>
        </div>
        <div className="catStat">
          <span>مشتریان منتظر</span>
          <strong>{fa(uniqueUsers)}</strong>
        </div>
      </div>

      {grouped.length === 0 ? (
        <div className="peCard catEmpty">
          <BellRing size={32} />
          <strong>فعلاً درخواست موجودی ثبت نشده است.</strong>
          <p className="peSub">
            هر زمان مشتری روی دکمه «موجود شد خبرم کن» در صفحه یک کالای ناموجود
            بزند، اینجا بر اساس بیشترین تقاضا نمایش داده می‌شود.
          </p>
        </div>
      ) : (
        <div className="catWatchList">
          {grouped.map((g) => (
            <div key={g.variantId} className="peCard catWatchCard">
              <div className="invModernHead">
                <div className="invProdInfo">
                  <img src={g.productImage || "/brand.webp"} alt={g.productName} />
                  <div>
                    <a href={"?tab=3&focus=" + g.productId}>{g.productName}</a>
                    <small>
                      رنگ {g.color} • سایز {g.size} • موجودی فعلی:{" "}
                      <strong>{fa(g.stock)} عدد</strong>
                    </small>
                  </div>
                </div>
                <div className="invHeadActions">
                  <span className="peTag req">
                    <BellRing size={13} /> {fa(g.users.length)} مشتری منتظر
                  </span>
                  <a className="primary" href="?tab=30">
                    شارژ موجودی ←
                  </a>
                </div>
              </div>
              <div className="peChips">
                {g.users.map((u) => (
                  <a
                    key={u.id}
                    className="peChip"
                    href={"?tab=5&focus=" + u.id}
                  >
                    <bdi dir="ltr">{u.phone}</bdi>
                    {u.name ? ` (${u.name})` : ""}
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   6. Modern Reviews & Q&A Manager (tab=2)
   ========================================================= */
function ReviewItemCard({ item }: { item: ReviewRow }) {
  const [answer, setAnswer] = useState(item.answer || "");
  const [approved, setApproved] = useState(item.approved);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errMsg, setErrMsg] = useState("");

  async function save(nextApproved = approved) {
    if (saving) return;
    setSaving(true);
    setStatusMsg("");
    setErrMsg("");
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          op: "review",
          id: item.id,
          answer: answer.trim(),
          active: nextApproved ? "on" : "off",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrMsg(data.error || "ذخیره انجام نشد.");
        return;
      }
      setApproved(nextApproved);
      setStatusMsg(nextApproved ? "تأیید و منتشر شد ✓" : "ذخیره شد (در انتظار) ✓");
    } catch {
      setErrMsg("ارتباط با سرور برقرار نشد.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={"peCard catRevCard" + (approved ? "" : " pending")}>
      <div className="invModernHead">
        <div className="invProdInfo">
          <img
            src={item.productImage || "/brand.webp"}
            alt={item.productName}
          />
          <div>
            <a href={"/product/" + item.productSlug} target="_blank">
              {item.productName}
            </a>
            <div className="catRevBadges">
              <span className={"peTag " + (item.question ? "discount" : "")}>
                {item.question ? "پرسش مشتری" : "دیدگاه محصول"}
              </span>
              {!item.question && item.rating && (
                <span className="catStars">
                  {Array.from({ length: 5 }, (_, k) => (
                    <Star
                      key={k}
                      size={14}
                      fill={k < item.rating! ? "#f59e0b" : "none"}
                      color={k < item.rating! ? "#f59e0b" : "#cbd5e1"}
                    />
                  ))}
                </span>
              )}
            </div>
          </div>
        </div>
        <span className={"catPubBadge inline" + (approved ? " on" : "")}>
          {approved ? "منتشرشده" : "در انتظار تأیید"}
        </span>
      </div>

      <div className="catRevQuote">
        <p>{item.body}</p>
        {item.photo && (
          <a href={item.photo} target="_blank">
            <img src={item.photo} alt="تصویر مشتری" />
          </a>
        )}
      </div>

      <label className="peField">
        <span>پاسخ فروشگاه (در صفحه محصول زیر دیدگاه نمایش داده می‌شود)</span>
        <textarea
          rows={2}
          maxLength={1500}
          value={answer}
          onChange={(e) => {
            setAnswer(e.target.value);
            setStatusMsg("");
          }}
          placeholder="پاسخ محترمانه و دقیق فروشگاه را بنویسید…"
        />
      </label>

      <div className="catRevFoot">
        <label className="catRevToggle">
          <input
            type="checkbox"
            checked={approved}
            onChange={(e) => {
              setApproved(e.target.checked);
              setStatusMsg("");
            }}
          />
          <span>انتشار در صفحه محصول</span>
        </label>
        <div className="catInlineBtns">
          {!approved && (
            <button
              type="button"
              className="outline"
              disabled={saving}
              onClick={() => void save(true)}
            >
              <Check size={15} />
              تأیید و انتشار سریع
            </button>
          )}
          <button
            type="button"
            className="primary"
            disabled={saving}
            onClick={() => void save(approved)}
          >
            <Save size={15} />
            {saving ? "ذخیره…" : "ذخیره"}
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="catSuccessInline" role="status">
          <CheckCircle2 size={15} />
          {statusMsg}
        </div>
      )}
      {errMsg && (
        <div className="peErrorBox" role="alert">
          <AlertTriangle size={15} />
          {errMsg}
        </div>
      )}
    </div>
  );
}

export function ReviewsManager({
  items,
  initialPending = false,
}: {
  items: ReviewRow[];
  initialPending?: boolean;
}) {
  const [filter, setFilter] = useState<
    "all" | "pending" | "approved" | "question" | "review"
  >(initialPending ? "pending" : "all");
  const [term, setTerm] = useState("");

  const pendingCount = items.filter((r) => !r.approved).length;
  const approvedCount = items.filter((r) => r.approved).length;
  const questionCount = items.filter((r) => r.question).length;

  const filtered = useMemo(() => {
    const q = term.trim().toLowerCase();
    return items.filter((r) => {
      if (filter === "pending" && r.approved) return false;
      if (filter === "approved" && !r.approved) return false;
      if (filter === "question" && !r.question) return false;
      if (filter === "review" && r.question) return false;
      if (!q) return true;
      return (
        r.productName.toLowerCase().includes(q) ||
        r.body.toLowerCase().includes(q) ||
        r.answer.toLowerCase().includes(q)
      );
    });
  }, [items, filter, term]);

  return (
    <div className="catShell">
      <div className="catStats">
        <button
          type="button"
          className={"catStat" + (filter === "all" ? " on" : "")}
          onClick={() => setFilter("all")}
        >
          <span>همه نظرات و پرسش‌ها</span>
          <strong>{fa(items.length)}</strong>
        </button>
        <button
          type="button"
          className={"catStat warn" + (filter === "pending" ? " on" : "")}
          onClick={() => setFilter("pending")}
        >
          <span>در انتظار تأیید</span>
          <strong>{fa(pendingCount)}</strong>
        </button>
        <button
          type="button"
          className={"catStat good" + (filter === "approved" ? " on" : "")}
          onClick={() => setFilter("approved")}
        >
          <span>منتشرشده</span>
          <strong>{fa(approvedCount)}</strong>
        </button>
        <button
          type="button"
          className={"catStat" + (filter === "question" ? " on" : "")}
          onClick={() => setFilter("question")}
        >
          <span>پرسش‌های مشتریان</span>
          <strong>{fa(questionCount)}</strong>
        </button>
      </div>

      <div className="catToolbar">
        <label className="catSearch">
          <Search size={17} />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="جستجو در متن نظر، پاسخ یا نام محصول…"
          />
        </label>
        <div className="catPills">
          {(
            [
              ["all", "همه"],
              ["pending", "در انتظار تأیید"],
              ["approved", "منتشرشده"],
              ["question", "پرسش‌ها"],
              ["review", "دیدگاه‌ها"],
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
          <MessageSquare size={32} />
          <strong>موردی در این بخش برای نمایش وجود ندارد.</strong>
        </div>
      ) : (
        <div className="catRevList">
          {filtered.map((item) => (
            <ReviewItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
