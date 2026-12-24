"use client";
import { useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Circle,
  ImagePlus,
  Link2,
  Package,
  Plus,
  Ruler,
  Save,
  Sparkles,
  Tag,
  Trash2,
  UploadCloud,
  Wand2,
} from "lucide-react";
import { send } from "../action";
import { fa, money } from "../../money";
import { swatches } from "../boutique";
import { flattenCategoryTree } from "../../category-tree";

type CategoryItem = { id: string; name: string; parentId: string | null };
type PhotoItem = { url: string; color: string };
type VariantItem = { size: string; color: string; stock: number };

export type EditableProduct = {
  id: string;
  name: string;
  slug: string;
  brand: string;
  categoryId: string;
  price: number;
  sale: number | null;
  summary: string;
  fabric: string;
  length: string;
  weight: string;
  wash: string;
  features: string;
  sizeChart: string;
  description: string;
  active: boolean;
  images: PhotoItem[];
  variants: VariantItem[];
};

const QUICK_SIZES = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "تک سایز",
  "36",
  "37",
  "38",
  "39",
  "40",
  "41",
];

const QUICK_COLORS = [
  "مشکی",
  "سفید",
  "شیری",
  "طوسی",
  "کرم",
  "شتری",
  "زرشکی",
  "سرمه‌ای",
  "سبز",
  "قهوه‌ای",
  "بژ",
  "طلایی",
];

const PERSIAN_MAP: Record<string, string> = {
  ا: "a",
  آ: "a",
  ب: "b",
  پ: "p",
  ت: "t",
  ث: "s",
  ج: "j",
  چ: "ch",
  ح: "h",
  خ: "kh",
  د: "d",
  ذ: "z",
  ر: "r",
  ز: "z",
  ژ: "zh",
  س: "s",
  ش: "sh",
  ص: "s",
  ض: "z",
  ط: "t",
  ظ: "z",
  ع: "a",
  غ: "gh",
  ف: "f",
  ق: "gh",
  ک: "k",
  گ: "g",
  ل: "l",
  م: "m",
  ن: "n",
  و: "v",
  ه: "h",
  ی: "y",
  ئ: "y",
  ة: "h",
};

function makeSlug(name: string) {
  const mapped = name
    .trim()
    .toLowerCase()
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .split("")
    .map((ch) => PERSIAN_MAP[ch] ?? ch)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  return mapped ? `${mapped}-${suffix}` : `balerin-${suffix}`;
}

function parseChart(raw: string): string[][] {
  if (!raw?.trim()) return [];
  const rows = raw
    .trim()
    .split(/\r?\n/)
    .map((r) => r.split(",").map((c) => c.trim()));
  if (rows.length < 2 || rows[0].length < 2) return [];
  const cols = rows[0].length;
  return rows.map((r) =>
    Array.from({ length: cols }, (_, i) => r[i] ?? ""),
  );
}

function serializeChart(rows: string[][]): string {
  if (!rows.length) return "";
  return rows
    .map((r) => r.map((c) => c.replaceAll(",", "،").trim()).join(","))
    .join("\n");
}

function Req() {
  return (
    <span className="peReq" title="فیلد الزامی" aria-label="الزامی">
      *
    </span>
  );
}

export default function ProductEditor({
  product,
  categories,
}: {
  product?: EditableProduct;
  categories: CategoryItem[];
}) {
  const isEdit = Boolean(product?.id);

  // Core info
  const [name, setName] = useState(product?.name || "");
  const [slug, setSlug] = useState(product?.slug || "");
  const [brand, setBrand] = useState(product?.brand || "Balerin");
  const [categoryId, setCategoryId] = useState(product?.categoryId || "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [sale, setSale] = useState(product?.sale ? String(product.sale) : "");
  const [summary, setSummary] = useState(product?.summary || "");
  const [description, setDescription] = useState(product?.description || "");
  const [features, setFeatures] = useState(product?.features || "");
  const [active, setActive] = useState(product?.active ?? true);

  // Optional technical specs
  const [fabric, setFabric] = useState(product?.fabric || "");
  const [length, setLength] = useState(product?.length || "");
  const [weight, setWeight] = useState(product?.weight || "");
  const [wash, setWash] = useState(product?.wash || "");

  // Gallery
  const [photos, setPhotos] = useState<PhotoItem[]>(product?.images || []);
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Variants
  const [variants, setVariants] = useState<VariantItem[]>(
    product?.variants?.length
      ? product.variants
      : [{ size: "M", color: "مشکی", stock: 5 }],
  );
  const [quickColor, setQuickColor] = useState("مشکی");
  const [quickSizes, setQuickSizes] = useState<string[]>(["S", "M", "L"]);
  const [quickStock, setQuickStock] = useState("5");

  // Size chart table
  const [chartRows, setChartRows] = useState<string[][]>(() =>
    parseChart(product?.sizeChart || ""),
  );

  // Submission state
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  // Category display with full nested tree hierarchy
  const categoryOptions = useMemo(
    () =>
      flattenCategoryTree(categories).map((c) => ({
        id: c.id,
        label: c.depth > 0 ? "— ".repeat(c.depth) + c.path : c.name,
      })),
    [categories],
  );

  const variantColors = useMemo(
    () =>
      Array.from(
        new Set(variants.map((v) => v.color.trim()).filter(Boolean)),
      ),
    [variants],
  );

  const numericPrice = Number(price) || 0;
  const numericSale = Number(sale) || 0;
  const discountPercent =
    numericPrice > 0 && numericSale > 0 && numericSale < numericPrice
      ? Math.round((1 - numericSale / numericPrice) * 100)
      : 0;
  const saleInvalid =
    sale.trim() !== "" && (numericSale <= 0 || numericSale >= numericPrice);

  const totalStock = variants.reduce(
    (sum, v) => sum + (Number.isFinite(Number(v.stock)) ? Number(v.stock) : 0),
    0,
  );

  // Readiness checklist
  const checks = [
    {
      label: "نام، دسته‌بندی و کد محصول",
      ok:
        name.trim().length > 0 &&
        /^[a-z0-9-]+$/.test(slug.trim()) &&
        brand.trim().length > 0 &&
        categoryId.trim().length > 0,
    },
    {
      label: "قیمت معتبر (تومان)",
      ok: numericPrice > 0 && !saleInvalid,
    },
    {
      label: "حداقل یک تصویر محصول",
      ok: photos.length > 0,
    },
    {
      label: "حداقل یک تنوع (سایز و رنگ)",
      ok:
        variants.length > 0 &&
        variants.every(
          (v) =>
            v.size.trim().length > 0 &&
            v.color.trim().length > 0 &&
            Number(v.stock) >= 0,
        ),
    },
    {
      label: "خلاصه کوتاه و توضیحات",
      ok: summary.trim().length > 0 && description.trim().length > 0,
    },
  ];
  const readyCount = checks.filter((c) => c.ok).length;

  async function uploadFiles(files: File[]) {
    if (!files.length) return;
    if (files.length + photos.length > 12) {
      setErrors(["حداکثر ۱۲ تصویر برای هر محصول مجاز است."]);
      return;
    }
    setUploading(true);
    setErrors([]);
    try {
      for (const f of files) {
        const res = await fetch("/api/admin/image", {
          method: "POST",
          body: f,
        });
        if (!res.ok) throw new Error();
        const { url } = await res.json();
        setPhotos((prev) => [
          ...prev,
          { url, color: variantColors.length === 1 ? variantColors[0] : "" },
        ]);
      }
    } catch {
      setErrors(["بارگذاری یکی از تصاویر ناموفق بود. حجم هر فایل حداکثر ۸ مگابایت است."]);
    } finally {
      setUploading(false);
    }
  }

  async function addImageFromUrl() {
    const trimmed = imageUrl.trim();
    if (!/^(https:\/\/|\/[^/])/.test(trimmed)) {
      setErrors(["آدرس تصویر باید با https:// یا / شروع شود."]);
      return;
    }
    if (photos.length >= 12) {
      setErrors(["حداکثر ۱۲ تصویر مجاز است."]);
      return;
    }
    setErrors([]);
    if (trimmed.startsWith("https://")) {
      setUploading(true);
      try {
        const res = await fetch("/api/admin/image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: trimmed }),
        });
        if (!res.ok) throw new Error();
        const { url } = await res.json();
        setPhotos((prev) => [...prev, { url, color: "" }]);
        setImageUrl("");
      } catch {
        setErrors(["دریافت یا تبدیل تصویر از لینک ناموفق بود."]);
      } finally {
        setUploading(false);
      }
      return;
    }
    setPhotos((prev) => [...prev, { url: trimmed, color: "" }]);
    setImageUrl("");
  }

  function movePhoto(i: number, delta: number) {
    setPhotos((prev) => {
      const next = [...prev];
      [next[i], next[i + delta]] = [next[i + delta], next[i]];
      return next;
    });
  }

  function applyQuickVariants() {
    const color = quickColor.trim();
    const stock = Math.max(0, Math.floor(Number(quickStock) || 0));
    if (!color || !quickSizes.length) return;
    setVariants((prev) => {
      const cleaned = prev.filter((v) => v.size.trim() || v.color.trim());
      const next = [...cleaned];
      for (const sz of quickSizes) {
        const exists = next.some(
          (v) => v.size.trim() === sz && v.color.trim() === color,
        );
        if (!exists) next.push({ size: sz, color, stock });
      }
      return next;
    });
  }

  function applyChartPreset(kind: "clothes" | "bottoms" | "shoes") {
    if (kind === "clothes") {
      setChartRows([
        ["سایز", "دور سینه", "قد"],
        ["S", "۹۲", "۶۸"],
        ["M", "۹۶", "۷۰"],
        ["L", "۱۰۲", "۷۲"],
      ]);
    } else if (kind === "bottoms") {
      setChartRows([
        ["سایز", "دور کمر", "دور باسن", "قد"],
        ["S", "۶۸", "۹۴", "۱۰۲"],
        ["M", "۷۲", "۹۸", "۱۰۴"],
        ["L", "۷۶", "۱۰۴", "۱۰۵"],
      ]);
    } else {
      setChartRows([
        ["سایز", "طول کف پا (سانتی‌متر)"],
        ["37", "۲۳.۵"],
        ["38", "۲۴"],
        ["39", "۲۴.۵"],
        ["40", "۲۵.۵"],
      ]);
    }
  }

  function validateClient(): string[] {
    const errs: string[] = [];
    if (!name.trim()) errs.push("نام محصول (*) را وارد کنید.");
    if (!categoryId.trim()) errs.push("دسته‌بندی محصول (*) را انتخاب کنید.");
    if (!slug.trim()) errs.push("نشانی لاتین / کد محصول (*) را وارد کنید.");
    else if (!/^[a-z0-9-]+$/.test(slug.trim()))
      errs.push("نشانی لاتین (*) باید فقط شامل حروف کوچک انگلیسی، عدد و خط تیره (-) باشد.");
    if (!brand.trim()) errs.push("نام برند (*) را وارد کنید.");
    if (numericPrice <= 0) errs.push("قیمت اصلی (*) باید عددی بزرگ‌تر از صفر باشد.");
    if (saleInvalid) errs.push("قیمت ویژه باید عددی مثبت و کمتر از قیمت اصلی باشد.");
    if (!summary.trim()) errs.push("خلاصه کوتاه محصول (*) را وارد کنید.");
    if (!description.trim()) errs.push("توضیحات محصول (*) را وارد کنید.");
    if (!photos.length) errs.push("حداقل یک تصویر برای محصول (*) اضافه کنید.");
    if (!variants.length) errs.push("حداقل یک تنوع سایز و رنگ (*) ثبت کنید.");
    const seen = new Set<string>();
    for (const v of variants) {
      const sz = v.size.trim(),
        cl = v.color.trim();
      if (!sz || !cl) {
        errs.push("در جدول تنوع‌ها، سایز (*) و رنگ (*) همه ردیف‌ها باید پر باشد.");
        break;
      }
      if (sz.includes(",") || cl.includes(",")) {
        errs.push("در نام سایز یا رنگ از ویرگول انگلیسی (,) استفاده نکنید.");
        break;
      }
      const key = `${sz}:::${cl}`;
      if (seen.has(key)) {
        errs.push(`ترکیب «${cl} • سایز ${sz}» تکراری است.`);
        break;
      }
      seen.add(key);
    }
    if (chartRows.length > 0) {
      if (chartRows.length < 2 || chartRows[0].length < 2)
        errs.push("جدول سایزبندی باید حداقل ۲ سطر و ۲ ستون داشته باشد (یا آن را پاک کنید).");
      else if (chartRows.some((r) => r.some((c) => !c.trim())))
        errs.push("همه خانه‌های جدول سایزبندی باید پر باشند (یا سطر/ستون خالی را حذف کنید).");
    }
    return errs;
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (saving || uploading) return;
    const errs = validateClient();
    if (errs.length) {
      setErrors(errs);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setErrors([]);
    setSaving(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          op: "product",
          id: product?.id || "",
          name: name.trim(),
          slug: slug.trim().toLowerCase(),
          brand: brand.trim(),
          categoryId,
          price: String(Math.floor(numericPrice)),
          sale: sale.trim() ? String(Math.floor(numericSale)) : "",
          summary: summary.trim(),
          fabric: fabric.trim(),
          length: length.trim(),
          weight: weight.trim(),
          wash: wash.trim(),
          features: features.trim(),
          sizeChart: serializeChart(chartRows),
          description: description.trim(),
          images: photos.map((p) => p.url).join("\n"),
          imageColors: photos.map((p) => p.color.replaceAll(",", " ").trim()).join(","),
          variants: variants
            .map((v) => [v.size.trim(), v.color.trim(), Math.max(0, Math.floor(Number(v.stock) || 0))].join(","))
            .join("\n"),
          active: active ? "on" : "off",
        }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors([result.error || "ذخیره محصول انجام نشد. اطلاعات را بررسی کنید."]);
        window.scrollTo({ top: 0, behavior: "smooth" });
        setSaving(false);
        return;
      }
      location.assign("/admin?tab=3");
    } catch {
      setErrors(["ارتباط با سرور برقرار نشد. دوباره تلاش کنید."]);
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!product?.id || deleting) return;
    if (!confirm(`آیا از حذف دائمی محصول «${product.name}» مطمئن هستید؟`)) return;
    setDeleting(true);
    try {
      await send("delete", { id: product.id }, true);
      location.assign("/admin?tab=3");
    } catch {
      setDeleting(false);
    }
  }

  return (
    <form className="peShell" onSubmit={handleSave} noValidate>
      <div className="peTopBar">
        <div>
          <span className="peBadge">
            <Sparkles size={14} />
            {isEdit ? "ویرایش محصول" : "افزودن محصول جدید"}
          </span>
          <h2>{isEdit ? product?.name : "ثبت پوشاک یا اکسسوری جدید"}</h2>
          <p className="peSub">
            فیلدهای دارای ستاره قرمز (<Req />) برای ثبت محصول الزامی هستند؛ بقیه موارد اختیاری‌اند.
          </p>
        </div>
        <div className="peTopActions">
          {isEdit && product?.slug && (
            <a
              className="outline"
              href={"/product/" + product.slug}
              target="_blank"
            >
              نمایش در فروشگاه ↗
            </a>
          )}
          <a className="outline" href="?tab=3">
            فهرست محصولات ←
          </a>
        </div>
      </div>

      {errors.length > 0 && (
        <div className="peErrorBox" role="alert">
          <strong>لطفاً موارد زیر را اصلاح کنید:</strong>
          <ul>
            {errors.map((err, idx) => (
              <li key={idx}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="peLayout">
        <div className="peMain">
          {/* Section 1: Basic Info */}
          <section className="peCard">
            <div className="peCardHead">
              <div className="peCardTitle">
                <Package size={18} />
                <h3>۱. اطلاعات اصلی محصول</h3>
              </div>
              <span className="peTag req">الزامی</span>
            </div>

            <div className="peGrid2">
              <label className="peField peSpan2">
                <span>
                  نام محصول <Req />
                </span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={300}
                  placeholder="مثلاً ترنچ کت کمربنددار شتری"
                  required
                />
              </label>

              <label className="peField">
                <span>
                  دسته‌بندی <Req />
                </span>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  required
                >
                  <option value="">انتخاب دسته‌بندی…</option>
                  {categoryOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="peField">
                <span>
                  برند <Req />
                </span>
                <input
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  maxLength={120}
                  placeholder="Balerin"
                  required
                />
              </label>

              <div className="peField peSpan2">
                <span className="peLabelRow">
                  <span>
                    نشانی لاتین (کد یکتای محصول) <Req />
                  </span>
                  <button
                    type="button"
                    className="peMiniBtn"
                    onClick={() => setSlug(makeSlug(name))}
                  >
                    <Wand2 size={14} />
                    ساخت خودکار از روی نام
                  </button>
                </span>
                <input
                  dir="ltr"
                  value={slug}
                  onChange={(e) =>
                    setSlug(
                      e.target.value
                        .toLowerCase()
                        .replace(/\s+/g, "-")
                        .replace(/[^a-z0-9-]/g, ""),
                    )
                  }
                  maxLength={120}
                  placeholder="مثلاً trench-coat-camel-101"
                  required
                />
                <small className="peHint">
                  آدرس صفحه محصول:{" "}
                  <bdi dir="ltr">/product/{slug || "code-mahsool"}</bdi> (فقط
                  حروف کوچک انگلیسی، عدد و خط تیره)
                </small>
              </div>

              <div className="peField peSpan2">
                <span className="peLabelRow">
                  <span>
                    خلاصه کوتاه (زیر عنوان محصول نمایش داده می‌شود) <Req />
                  </span>
                  <button
                    type="button"
                    className="peMiniBtn"
                    disabled={!name.trim()}
                    onClick={() =>
                      setSummary(
                        name.trim() +
                          (variantColors.length
                            ? "، رنگ " + variantColors.join(" / ")
                            : ""),
                      )
                    }
                  >
                    <Wand2 size={14} />
                    ساخت خودکار خلاصه
                  </button>
                </span>
                <input
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  maxLength={300}
                  placeholder="مثلاً ترنچ کت کمربنددار، رنگ شتری با برش آزاد"
                  required
                />
              </div>
            </div>
          </section>

          {/* Section 2: Pricing */}
          <section className="peCard">
            <div className="peCardHead">
              <div className="peCardTitle">
                <Tag size={18} />
                <h3>۲. قیمت‌گذاری و تخفیف</h3>
              </div>
              {discountPercent > 0 && (
                <span className="peTag discount">
                  {fa(discountPercent)}٪ تخفیف
                </span>
              )}
            </div>

            <div className="peGrid2">
              <label className="peField">
                <span>
                  قیمت اصلی (تومان) <Req />
                </span>
                <input
                  type="number"
                  dir="ltr"
                  min={1000}
                  step={1000}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="مثلاً 1450000"
                  required
                />
                <small className="peHint">
                  {numericPrice > 0
                    ? `نمایش در سایت: ${money(numericPrice)}`
                    : "مبلغ را به تومان وارد کنید"}
                </small>
              </label>

              <label className="peField">
                <span>
                  قیمت ویژه / با تخفیف (تومان){" "}
                  <em className="peOpt">(اختیاری)</em>
                </span>
                <input
                  type="number"
                  dir="ltr"
                  min={0}
                  step={1000}
                  value={sale}
                  onChange={(e) => setSale(e.target.value)}
                  placeholder="خالی = بدون تخفیف"
                />
                <small className={saleInvalid ? "peHint err" : "peHint"}>
                  {saleInvalid
                    ? "قیمت ویژه باید کمتر از قیمت اصلی باشد."
                    : discountPercent > 0
                      ? `${money(numericSale)} (صرفه‌جویی ${money(numericPrice - numericSale)})`
                      : "در صورت داشتن تخفیف، قیمت نهایی پس از تخفیف را بنویسید"}
                </small>
              </label>
            </div>
          </section>

          {/* Section 3: Images */}
          <section className="peCard">
            <div className="peCardHead">
              <div className="peCardTitle">
                <ImagePlus size={18} />
                <h3>
                  ۳. گالری تصاویر <Req />
                </h3>
              </div>
              <span className="peTag">
                {fa(photos.length)} از {fa(12)} تصویر · تبدیل خودکار به WebP
              </span>
            </div>

            <div
              className={
                "peDropzone" +
                (dragOver ? " over" : "") +
                (uploading ? " busy" : "")
              }
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                void uploadFiles(Array.from(e.dataTransfer.files || []));
              }}
              onClick={() => !uploading && fileInputRef.current?.click()}
            >
              <UploadCloud size={28} />
              <strong>
                {uploading
                  ? "در حال آپلود و تبدیل به WebP…"
                  : "برای انتخاب عکس کلیک کنید یا فایل‌ها را اینجا بکشید"}
              </strong>
              <small>
                فرمت‌های JPG، PNG، WebP و… (تا ۸ مگابایت) — به‌صورت خودکار به
                WebP سبک تبدیل می‌شوند. اولین عکس، تصویر اصلی محصول است.
              </small>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                disabled={uploading}
                style={{ display: "none" }}
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  e.target.value = "";
                  void uploadFiles(files);
                }}
              />
            </div>

            {photos.length > 0 && (
              <div className="pePhotoGrid">
                {photos.map((photo, idx) => (
                  <div className="pePhotoCard" key={photo.url + idx}>
                    <div className="pePhotoThumb">
                      <img src={photo.url} alt="" />
                      {idx === 0 && (
                        <span className="peMainBadge">تصویر اصلی</span>
                      )}
                    </div>
                    <div className="pePhotoControls">
                      <input
                        list="pe-variant-colors"
                        value={photo.color}
                        placeholder="رنگ مرتبط (اختیاری)"
                        onChange={(e) =>
                          setPhotos((prev) =>
                            prev.map((x, k) =>
                              k === idx
                                ? {
                                    ...x,
                                    color: e.target.value.replaceAll(",", " "),
                                  }
                                : x,
                            ),
                          )
                        }
                      />
                      <div className="pePhotoBtns">
                        <button
                          type="button"
                          title="جابه‌جایی به جلو"
                          disabled={idx === 0}
                          onClick={() => movePhoto(idx, -1)}
                        >
                          <ArrowUp size={15} />
                        </button>
                        <button
                          type="button"
                          title="جابه‌جایی به عقب"
                          disabled={idx === photos.length - 1}
                          onClick={() => movePhoto(idx, 1)}
                        >
                          <ArrowDown size={15} />
                        </button>
                        <button
                          type="button"
                          className="danger"
                          title="حذف تصویر"
                          onClick={() =>
                            setPhotos((prev) => prev.filter((_, k) => k !== idx))
                          }
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <datalist id="pe-variant-colors">
              {variantColors.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>

            <div className="peUrlBar">
              <Link2 size={16} />
              <input
                dir="ltr"
                value={imageUrl}
                placeholder="افزودن از لینک مستقیم تصویر (https://…)"
                onChange={(e) => setImageUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void addImageFromUrl();
                  }
                }}
              />
              <button
                type="button"
                className="outline"
                disabled={uploading || !imageUrl.trim() || photos.length >= 12}
                onClick={() => void addImageFromUrl()}
              >
                تبدیل و افزودن
              </button>
            </div>
          </section>

          {/* Section 4: Variants */}
          <section className="peCard">
            <div className="peCardHead">
              <div className="peCardTitle">
                <Tag size={18} />
                <h3>
                  ۴. تنوع سایز، رنگ و موجودی <Req />
                </h3>
              </div>
              <span className="peTag">
                {fa(variants.length)} تنوع · مجموع {fa(totalStock)} عدد
              </span>
            </div>

            <div className="peQuickBox">
              <div className="peQuickHead">
                <strong>افزودن سریع سایز و رنگ</strong>
                <small>
                  یک رنگ و سایزهای موجودش را انتخاب کنید تا همه ردیف‌ها با یک
                  کلیک ساخته شوند:
                </small>
              </div>
              <div className="peChips">
                {QUICK_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={"peChip" + (quickColor === c ? " on" : "")}
                    onClick={() => setQuickColor(c)}
                  >
                    <i style={{ background: swatches[c] || "#cbd5e1" }} />
                    {c}
                  </button>
                ))}
              </div>
              <div className="peQuickControls">
                <label className="peField">
                  <span>نام رنگ</span>
                  <input
                    value={quickColor}
                    onChange={(e) => setQuickColor(e.target.value)}
                    placeholder="مثلاً مشکی یا زرشکی"
                  />
                </label>
                <label className="peField">
                  <span>موجودی اولیه هر سایز</span>
                  <input
                    type="number"
                    dir="ltr"
                    min={0}
                    value={quickStock}
                    onChange={(e) => setQuickStock(e.target.value)}
                  />
                </label>
              </div>
              <div className="peChips">
                {QUICK_SIZES.map((sz) => {
                  const on = quickSizes.includes(sz);
                  return (
                    <button
                      key={sz}
                      type="button"
                      className={"peChip" + (on ? " on" : "")}
                      onClick={() =>
                        setQuickSizes((prev) =>
                          on ? prev.filter((x) => x !== sz) : [...prev, sz],
                        )
                      }
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                className="outline peQuickAddBtn"
                disabled={!quickColor.trim() || !quickSizes.length}
                onClick={applyQuickVariants}
              >
                <Plus size={16} />
                افزودن {fa(quickSizes.length)} سایز برای رنگ «{quickColor || "—"}»
              </button>
            </div>

            <div className="peVariantList">
              {variants.map((v, idx) => (
                <div className="peVariantRow" key={idx}>
                  <label className="peField">
                    <span>
                      سایز <Req />
                    </span>
                    <input
                      value={v.size}
                      placeholder="S / M / 38 / تک سایز"
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((x, k) =>
                            k === idx
                              ? { ...x, size: e.target.value.replaceAll(",", "") }
                              : x,
                          ),
                        )
                      }
                    />
                  </label>
                  <label className="peField">
                    <span>
                      رنگ <Req />
                    </span>
                    <input
                      value={v.color}
                      placeholder="مشکی"
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((x, k) =>
                            k === idx
                              ? {
                                  ...x,
                                  color: e.target.value.replaceAll(",", ""),
                                }
                              : x,
                          ),
                        )
                      }
                    />
                  </label>
                  <label className="peField peStockField">
                    <span>
                      موجودی <Req />
                    </span>
                    <input
                      type="number"
                      dir="ltr"
                      min={0}
                      value={v.stock}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((x, k) =>
                            k === idx
                              ? { ...x, stock: Math.max(0, Number(e.target.value) || 0) }
                              : x,
                          ),
                        )
                      }
                    />
                  </label>
                  <button
                    type="button"
                    className="peRowDel"
                    title="حذف تنوع"
                    disabled={variants.length === 1}
                    onClick={() =>
                      setVariants((prev) => prev.filter((_, k) => k !== idx))
                    }
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="outline"
              onClick={() =>
                setVariants((prev) => [
                  ...prev,
                  {
                    size: "",
                    color: prev.at(-1)?.color || "مشکی",
                    stock: 5,
                  },
                ])
              }
            >
              <Plus size={16} />
              افزودن ردیف دستی
            </button>
          </section>

          {/* Section 5: Descriptions & Optional Specs */}
          <section className="peCard">
            <div className="peCardHead">
              <div className="peCardTitle">
                <h3>۵. توضیحات و مشخصات فنی</h3>
              </div>
            </div>

            <div className="peGrid2">
              <label className="peField peSpan2">
                <span>
                  توضیحات کامل محصول <Req />
                </span>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={8000}
                  placeholder="توضیح درباره تن‌خور، جنس، مناسب برای چه فصلی و راهنمای انتخاب سایز…"
                  required
                />
              </label>

              <label className="peField peSpan2">
                <span>
                  ویژگی‌های کوتاه <em className="peOpt">(اختیاری)</em>
                </span>
                <input
                  value={features}
                  onChange={(e) => setFeatures(e.target.value)}
                  maxLength={300}
                  placeholder="مثلاً تن‌خور آزاد • دارای آستر • مناسب پاییز و زمستان"
                />
              </label>
            </div>

            <details
              className="peAccordion"
              open={Boolean(fabric || length || weight || wash)}
            >
              <summary>مشخصات فنی (جنس، قد، ضخامت، شست‌وشو) — اختیاری</summary>
              <div className="peGrid2 peAccordionBody">
                <label className="peField">
                  <span>جنس پارچه</span>
                  <input
                    value={fabric}
                    onChange={(e) => setFabric(e.target.value)}
                    placeholder="مثلاً کرپ مازراتی / کتان نخ"
                  />
                </label>
                <label className="peField">
                  <span>قد لباس</span>
                  <input
                    value={length}
                    onChange={(e) => setLength(e.target.value)}
                    placeholder="مثلاً ۷۵ سانتی‌متر"
                  />
                </label>
                <label className="peField">
                  <span>ضخامت</span>
                  <input
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    placeholder="مثلاً متوسط / مناسب چهارفصل"
                  />
                </label>
                <label className="peField">
                  <span>نحوه شست‌وشو و نگهداری</span>
                  <input
                    value={wash}
                    onChange={(e) => setWash(e.target.value)}
                    placeholder="مثلاً شست‌وشو با آب سرد ۳۰ درجه"
                  />
                </label>
              </div>
            </details>
          </section>

          {/* Section 6: Interactive Size Chart */}
          <section className="peCard">
            <details className="peAccordion plain" open={chartRows.length > 0}>
              <summary>
                <span className="peCardTitle">
                  <Ruler size={18} />
                  <span>
                    ۶. جدول سایزبندی به سانتی‌متر{" "}
                    <em className="peOpt">(اختیاری)</em>
                  </span>
                </span>
              </summary>
              <div className="peChartWrap">
                <div className="peChips">
                  <button
                    type="button"
                    className="peChip"
                    onClick={() => applyChartPreset("clothes")}
                  >
                    قالب آماده پوشاک (S/M/L)
                  </button>
                  <button
                    type="button"
                    className="peChip"
                    onClick={() => applyChartPreset("bottoms")}
                  >
                    قالب شلوار و دامن
                  </button>
                  <button
                    type="button"
                    className="peChip"
                    onClick={() => applyChartPreset("shoes")}
                  >
                    قالب کفش
                  </button>
                  {chartRows.length > 0 && (
                    <button
                      type="button"
                      className="peChip danger"
                      onClick={() => setChartRows([])}
                    >
                      حذف کل جدول
                    </button>
                  )}
                </div>

                {chartRows.length > 0 ? (
                  <>
                    <div className="peTableScroll">
                      <table className="peChartTable">
                        <tbody>
                          {chartRows.map((row, rIdx) => (
                            <tr key={rIdx} className={rIdx === 0 ? "head" : ""}>
                              {row.map((cell, cIdx) => (
                                <td key={cIdx}>
                                  <input
                                    value={cell}
                                    placeholder={rIdx === 0 ? "عنوان ستون" : "مقدار"}
                                    onChange={(e) =>
                                      setChartRows((prev) =>
                                        prev.map((r, ri) =>
                                          ri === rIdx
                                            ? r.map((c, ci) =>
                                                ci === cIdx
                                                  ? e.target.value.replaceAll(",", "،")
                                                  : c,
                                              )
                                            : r,
                                        ),
                                      )
                                    }
                                  />
                                </td>
                              ))}
                              <td className="peChartAct">
                                {rIdx > 0 && chartRows.length > 2 && (
                                  <button
                                    type="button"
                                    title="حذف سطر"
                                    onClick={() =>
                                      setChartRows((prev) =>
                                        prev.filter((_, ri) => ri !== rIdx),
                                      )
                                    }
                                  >
                                    ×
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="peChartBtns">
                      <button
                        type="button"
                        className="outline"
                        onClick={() =>
                          setChartRows((prev) => [
                            ...prev,
                            Array(prev[0].length).fill(""),
                          ])
                        }
                      >
                        + افزودن سطر سایز
                      </button>
                      <button
                        type="button"
                        className="outline"
                        onClick={() =>
                          setChartRows((prev) =>
                            prev.map((r, i) => [
                              ...r,
                              i === 0 ? "اندازه جدید" : "",
                            ]),
                          )
                        }
                      >
                        + افزودن ستون
                      </button>
                      {chartRows[0].length > 2 && (
                        <button
                          type="button"
                          className="outline"
                          onClick={() =>
                            setChartRows((prev) =>
                              prev.map((r) => r.slice(0, -1)),
                            )
                          }
                        >
                          حذف آخرین ستون
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="peHint">
                    اگر این کالا جدول سایزبندی دارد، یکی از قالب‌های آماده بالا را
                    انتخاب کنید تا جدول ساخته شود.
                  </p>
                )}
              </div>
            </details>
          </section>
        </div>

        {/* Sticky Sidebar */}
        <aside className="peSide">
          <div className="peCard peSticky">
            <h3>وضعیت و انتشار</h3>

            <label className="peSwitchCard">
              <div>
                <strong>{active ? "فعال در فروشگاه" : "پیش‌نویس (مخفی)"}</strong>
                <small>
                  {active
                    ? "برای مشتریان قابل مشاهده و خرید است."
                    : "فعلاً در فروشگاه نمایش داده نمی‌شود."}
                </small>
              </div>
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
              />
            </label>

            <div className="peChecklist">
              <div className="peCheckHead">
                <span>چک‌لیست فیلدهای الزامی</span>
                <strong>
                  {fa(readyCount)} از {fa(checks.length)}
                </strong>
              </div>
              <ul>
                {checks.map((c) => (
                  <li key={c.label} className={c.ok ? "done" : ""}>
                    {c.ok ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                    <span>{c.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="submit"
              className="primary peSaveBtn"
              disabled={saving || uploading}
            >
              <Save size={18} />
              {saving
                ? "در حال ذخیره…"
                : isEdit
                  ? "ذخیره تغییرات محصول"
                  : "ثبت و انتشار محصول"}
            </button>

            {isEdit && (
              <button
                type="button"
                className="peDeleteBtn"
                disabled={deleting || saving}
                onClick={handleDelete}
              >
                <Trash2 size={16} />
                {deleting ? "در حال حذف…" : "حذف دائمی این محصول"}
              </button>
            )}
          </div>
        </aside>
      </div>
    </form>
  );
}
