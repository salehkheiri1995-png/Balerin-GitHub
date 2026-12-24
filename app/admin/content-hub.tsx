"use client";
import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Eye,
  Image as ImageIcon,
  Layers,
  Link2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { fa } from "../../money";
import { send } from "../action";

type ProductOption = { slug: string; name: string; image: string };
type CategoryOption = { id: string; name: string };
type CollectionOption = { id: string; title: string };

export type ContentItem = {
  id: string;
  title: string;
  body: string;
  image: string;
  mobile: string;
  link: string;
  topic: string;
  codes: string;
  priority: number;
  starts: string;
  ends: string;
  active: boolean;
};

function statusOf(item: { active: boolean; starts: string; ends: string }) {
  if (!item.active) return { key: "draft", label: "پیش‌نویس", cls: "muted" };
  const now = Date.now();
  const s = item.starts ? Date.parse(item.starts + "+03:30") : 0;
  const e = item.ends ? Date.parse(item.ends + "+03:30") : 0;
  if (e && e <= now) return { key: "ended", label: "پایان‌یافته", cls: "muted" };
  if (s && s > now) return { key: "scheduled", label: "زمان‌بندی‌شده", cls: "warn" };
  return { key: "live", label: "فعال و منتشر", cls: "ok" };
}

async function uploadImageFile(file: File): Promise<string> {
  const res = await fetch("/api/admin/image", { method: "POST", body: file });
  if (!res.ok) throw new Error("بارگذاری یا تبدیل تصویر به WebP ناموفق بود");
  const data = await res.json();
  return data.url as string;
}

function ImageField({
  label,
  required,
  value,
  onChange,
  placeholder,
  hint,
}: {
  label: string;
  required?: boolean;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState("");
  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    setErr("");
    try {
      const url = await uploadImageFile(file);
      onChange(url);
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "خطا در آپلود تصویر");
    } finally {
      setUploading(false);
    }
  }
  return (
    <div className="peField">
      <span>
        {label} {required && <b className="peReq">*</b>}
      </span>
      <div className="grImgRow">
        {value ? (
          <img src={value} alt="" />
        ) : (
          <div className="cmEmptyThumb">
            <ImageIcon size={18} />
          </div>
        )}
        <input
          dir="ltr"
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder || "/banner.webp یا https://..."}
        />
        <label className="outline opsTinyBtn cmUploadLbl">
          <Upload size={14} />
          <span>{uploading ? "در حال تبدیل…" : "آپلود WebP"}</span>
          <input
            type="file"
            accept="image/*"
            disabled={uploading}
            onChange={handleFile}
            style={{ display: "none" }}
          />
        </label>
      </div>
      {hint && <small className="peHint">{hint}</small>}
      {err && <small className="peErrText">{err}</small>}
    </div>
  );
}

/* =========================== 1. BANNERS (tab=13) =========================== */
export function BannersManager({
  items: initial,
  collections,
  categories,
  products,
  initialCreate,
  initialFocus,
}: {
  items: ContentItem[];
  collections: CollectionOption[];
  categories: CategoryOption[];
  products: ProductOption[];
  initialCreate?: boolean;
  initialFocus?: string;
}) {
  const [items, setItems] = useState(initial);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "live" | "scheduled" | "draft">("all");
  const focused = initialFocus ? initial.find((x) => x.id === initialFocus) : undefined;
  const [editing, setEditing] = useState<ContentItem | null>(focused || null);
  const [creating, setCreating] = useState(Boolean(initialCreate && !focused));

  const [title, setTitle] = useState(focused?.title || "");
  const [body, setBody] = useState(focused?.body || "");
  const [topic, setTopic] = useState(focused?.topic || "مشاهده مجموعه");
  const [image, setImage] = useState(focused?.image || "");
  const [mobile, setMobile] = useState(focused?.mobile || "");
  const [link, setLink] = useState(focused?.link || "/shop");
  const [priority, setPriority] = useState(String(focused?.priority ?? 0));
  const [starts, setStarts] = useState(focused?.starts || "");
  const [ends, setEnds] = useState(focused?.ends || "");
  const [active, setActive] = useState(focused ? focused.active : true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  function openNew() {
    setEditing(null);
    setCreating(true);
    setTitle("");
    setBody("");
    setTopic("مشاهده مجموعه");
    setImage("");
    setMobile("");
    setLink("/shop");
    setPriority(String(items.length));
    setStarts("");
    setEnds("");
    setActive(true);
    setMsg(null);
  }
  function openEdit(item: ContentItem) {
    setCreating(false);
    setEditing(item);
    setTitle(item.title);
    setBody(item.body);
    setTopic(item.topic || "مشاهده مجموعه");
    setImage(item.image);
    setMobile(item.mobile);
    setLink(item.link || "/shop");
    setPriority(String(item.priority));
    setStarts(item.starts);
    setEnds(item.ends);
    setActive(item.active);
    setMsg(null);
  }
  function closeForm() {
    setCreating(false);
    setEditing(null);
    setMsg(null);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !image.trim() || !link.trim()) {
      setMsg({ tone: "err", text: "عنوان، تصویر دسکتاپ و مقصد بنر الزامی هستند." });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      await send(
        "content",
        {
          id: editing?.id || "",
          kind: "banner",
          title: title.trim(),
          body: body.trim(),
          topic: topic.trim() || "مشاهده مجموعه",
          image: image.trim(),
          mobile: mobile.trim(),
          link: link.trim(),
          priority: Number(priority) || 0,
          starts,
          ends,
          active: active ? "on" : "",
        },
        true,
      );
      location.replace("/admin?tab=13");
    } catch (ex) {
      setMsg({
        tone: "err",
        text: ex instanceof Error ? ex.message : "ذخیره بنر انجام نشد.",
      });
      setBusy(false);
    }
  }

  async function removeItem(item: ContentItem) {
    if (!confirm(`بنر «${item.title}» حذف شود؟`)) return;
    try {
      await send("erase", { id: item.id }, true);
      setItems((prev) => prev.filter((x) => x.id !== item.id));
      if (editing?.id === item.id) closeForm();
    } catch (ex) {
      alert(ex instanceof Error ? ex.message : "حذف بنر انجام نشد.");
    }
  }

  const stats = useMemo(() => {
    let live = 0,
      scheduled = 0,
      draft = 0;
    for (const x of items) {
      const s = statusOf(x).key;
      if (s === "live") live++;
      else if (s === "scheduled") scheduled++;
      else draft++;
    }
    return { total: items.length, live, scheduled, draft };
  }, [items]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return items.filter((x) => {
      const s = statusOf(x).key;
      if (statusFilter === "live" && s !== "live") return false;
      if (statusFilter === "scheduled" && s !== "scheduled") return false;
      if (statusFilter === "draft" && s !== "draft" && s !== "ended") return false;
      if (!term) return true;
      return (x.title + " " + x.body + " " + x.link).toLowerCase().includes(term);
    });
  }, [items, q, statusFilter]);

  function linkLabel(url: string) {
    if (url === "/shop") return "فروشگاه";
    if (url === "/shop?sale=1") return "تخفیف‌ها";
    if (url === "/blog") return "مجله";
    if (url === "/about") return "درباره ما";
    if (url === "/guide") return "راهنمای خرید";
    if (url.startsWith("/collection/")) {
      const id = url.slice("/collection/".length);
      return "کالکشن: " + (collections.find((c) => c.id === id)?.title || id);
    }
    if (url.startsWith("/category/")) {
      const id = url.slice("/category/".length);
      return "دسته: " + (categories.find((c) => c.id === id)?.name || id);
    }
    if (url.startsWith("/product/")) {
      const slug = url.slice("/product/".length);
      return "محصول: " + (products.find((p) => p.slug === slug)?.name || slug);
    }
    return url;
  }

  return (
    <div className="catHub">
      <div className="catKpiRow">
        <div className="catKpi">
          <div className="catKpiIcon indigo">
            <ImageIcon size={20} />
          </div>
          <div>
            <span>کل بنرها</span>
            <strong>{fa(stats.total)}</strong>
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon green">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span>فعال در ویترین</span>
            <strong>{fa(stats.live)}</strong>
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon amber">
            <Calendar size={20} />
          </div>
          <div>
            <span>زمان‌بندی‌شده</span>
            <strong>{fa(stats.scheduled)}</strong>
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon slate">
            <Eye size={20} />
          </div>
          <div>
            <span>پیش‌نویس / پایان‌یافته</span>
            <strong>{fa(stats.draft)}</strong>
          </div>
        </div>
      </div>

      {(creating || editing) && (
        <form className="peCard cmFormCard" onSubmit={save}>
          <div className="peCardHead">
            <div>
              <h2>{editing ? `ویرایش بنر: ${editing.title}` : "افزودن بنر جدید"}</h2>
              <p>فیلدهای ستاره‌دار (<b className="peReq">*</b>) الزامی هستند. تصاویر به‌صورت خودکار به WebP تبدیل می‌شوند.</p>
            </div>
            <button type="button" className="outline opsTinyBtn" onClick={closeForm}>
              <X size={15} /> بستن
            </button>
          </div>

          <div className="peGrid2">
            <label className="peField">
              <span>
                عنوان بنر <b className="peReq">*</b>
              </span>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثلاً کالکشن پاییزه بالرین"
              />
            </label>
            <label className="peField">
              <span>متن دکمه بنر (CTA)</span>
              <input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="مشاهده مجموعه"
              />
            </label>
          </div>

          <label className="peField">
            <span>زیرعنوان یا توضیح کوتاه روی بنر</span>
            <textarea
              rows={2}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="توضیح مختصر برای جذب مخاطب روی اسلایدر صفحه اصلی…"
            />
          </label>

          <div className="peGrid2">
            <ImageField
              label="تصویر دسکتاپ بنر"
              required
              value={image}
              onChange={setImage}
              hint="نسبت عریض (مثلاً 1600×760) پیشنهاد می‌شود."
            />
            <ImageField
              label="تصویر اختصاصی موبایل (اختیاری)"
              value={mobile}
              onChange={setMobile}
              hint="در صورت خالی بودن، تصویر دسکتاپ در موبایل نمایش داده می‌شود."
            />
          </div>

          <div className="peGrid2">
            <label className="peField">
              <span>
                مقصد کلیک روی بنر <b className="peReq">*</b>
              </span>
              <select required value={link} onChange={(e) => setLink(e.target.value)}>
                <option value="">انتخاب مقصد…</option>
                <option value="/shop">صفحه فروشگاه</option>
                <option value="/shop?sale=1">صفحه تخفیف‌ها</option>
                <option value="/blog">مجله بالرین</option>
                <option value="/about">درباره ما</option>
                <option value="/guide">راهنمای خرید</option>
                <optgroup label="کالکشن‌ها">
                  {collections.map((c) => (
                    <option key={c.id} value={"/collection/" + c.id}>
                      {c.title}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="دسته‌بندی‌ها">
                  {categories.map((c) => (
                    <option key={c.id} value={"/category/" + c.id}>
                      {c.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="محصولات">
                  {products.map((p) => (
                    <option key={p.slug} value={"/product/" + p.slug}>
                      {p.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>
            <label className="peField">
              <span>اولویت نمایش (عدد کوچک‌تر ابتدا)</span>
              <input
                type="number"
                min={0}
                max={9999}
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              />
            </label>
          </div>

          <div className="peGrid2">
            <label className="peField">
              <span>شروع انتشار (به وقت تهران - اختیاری)</span>
              <input
                type="datetime-local"
                dir="ltr"
                value={starts}
                onChange={(e) => setStarts(e.target.value)}
              />
            </label>
            <label className="peField">
              <span>پایان انتشار (به وقت تهران - اختیاری)</span>
              <input
                type="datetime-local"
                dir="ltr"
                value={ends}
                onChange={(e) => setEnds(e.target.value)}
              />
            </label>
          </div>

          <label className="peCheckLine">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
            />
            <span>بنر فعال و منتشر باشد</span>
          </label>

          {msg && (
            <div className={msg.tone === "ok" ? "catSuccessInline" : "peErrBox"}>
              {msg.text}
            </div>
          )}

          <div className="peActionRow">
            <button type="submit" className="primary" disabled={busy}>
              {busy ? "در حال ذخیره…" : editing ? "ذخیره تغییرات بنر" : "ثبت بنر جدید"}
            </button>
            <button type="button" className="outline" onClick={closeForm}>
              انصراف
            </button>
          </div>
        </form>
      )}

      <div className="catToolbar">
        <div className="catSearchBox">
          <Search size={17} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="جستجو در عنوان، متن یا مقصد بنر…"
          />
        </div>
        <div className="catChipBar">
          {(
            [
              ["all", "همه", stats.total],
              ["live", "فعال", stats.live],
              ["scheduled", "زمان‌بندی‌شده", stats.scheduled],
              ["draft", "پیش‌نویس", stats.draft],
            ] as const
          ).map(([k, lbl, cnt]) => (
            <button
              key={k}
              type="button"
              className={statusFilter === k ? "catChip on" : "catChip"}
              onClick={() => setStatusFilter(k)}
            >
              {lbl} <b>{fa(cnt)}</b>
            </button>
          ))}
        </div>
        <button type="button" className="primary" onClick={openNew}>
          <Plus size={16} /> بنر جدید
        </button>
      </div>

      {!filtered.length ? (
        <div className="peCard cmEmptyBox">
          <ImageIcon size={32} />
          <strong>بنری برای نمایش وجود ندارد</strong>
          <p>بنر جدیدی بسازید تا در اسلایدر بالای صفحه اصلی نمایش داده شود.</p>
        </div>
      ) : (
        <div className="cmBannerGrid">
          {filtered.map((item) => {
            const st = statusOf(item);
            return (
              <article key={item.id} className="peCard cmMediaCard">
                <div className="cmMediaCover">
                  {item.image ? (
                    <img src={item.image} alt={item.title} />
                  ) : (
                    <div className="cmCoverPlaceholder">
                      <ImageIcon size={28} />
                    </div>
                  )}
                  <span className={`catPill ${st.cls}`}>{st.label}</span>
                  <span className="cmPrioPill">اولویت {fa(item.priority)}</span>
                </div>
                <div className="cmMediaBody">
                  <h3>{item.title}</h3>
                  {item.body && <p className="cmClamp2">{item.body}</p>}
                  <div className="cmMetaRow">
                    <span className="cmMetaTag">
                      <Link2 size={13} /> {linkLabel(item.link)}
                    </span>
                    {item.mobile && <span className="cmMetaTag">تصویر موبایل دارد</span>}
                  </div>
                </div>
                <div className="cmMediaFoot">
                  <button
                    type="button"
                    className="outline opsTinyBtn"
                    onClick={() => openEdit(item)}
                  >
                    <Pencil size={14} /> ویرایش
                  </button>
                  {item.link && (
                    <a
                      className="outline opsTinyBtn"
                      href={item.link}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <ExternalLink size={14} /> مشاهده مقصد
                    </a>
                  )}
                  <button
                    type="button"
                    className="peRowDel"
                    title="حذف بنر"
                    aria-label="حذف بنر"
                    onClick={() => removeItem(item)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* =========================== 2. COLLECTIONS (tab=14) =========================== */
export function CollectionsManager({
  items: initial,
  products,
  initialCreate,
  initialFocus,
}: {
  items: ContentItem[];
  products: ProductOption[];
  initialCreate?: boolean;
  initialFocus?: string;
}) {
  const [items, setItems] = useState(initial);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "live" | "draft">("all");
  const focused = initialFocus ? initial.find((x) => x.id === initialFocus) : undefined;
  const [editing, setEditing] = useState<ContentItem | null>(focused || null);
  const [creating, setCreating] = useState(Boolean(initialCreate && !focused));

  const [title, setTitle] = useState(focused?.title || "");
  const [body, setBody] = useState(focused?.body || "");
  const [image, setImage] = useState(focused?.image || "");
  const [mobile, setMobile] = useState(focused?.mobile || "");
  const [priority, setPriority] = useState(String(focused?.priority ?? 0));
  const [starts, setStarts] = useState(focused?.starts || "");
  const [ends, setEnds] = useState(focused?.ends || "");
  const [active, setActive] = useState(focused ? focused.active : true);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(
    focused ? focused.codes.split(/[,،\s]+/).filter(Boolean) : [],
  );
  const [prodQuery, setProdQuery] = useState("");
  const [makeBanner, setMakeBanner] = useState(false);
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerBody, setBannerBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  function openNew() {
    setEditing(null);
    setCreating(true);
    setTitle("");
    setBody("");
    setImage("");
    setMobile("");
    setPriority(String(items.length));
    setStarts("");
    setEnds("");
    setActive(true);
    setSelectedSlugs([]);
    setProdQuery("");
    setMakeBanner(false);
    setBannerTitle("");
    setBannerBody("");
    setMsg(null);
  }
  function openEdit(item: ContentItem) {
    setCreating(false);
    setEditing(item);
    setTitle(item.title);
    setBody(item.body);
    setImage(item.image);
    setMobile(item.mobile);
    setPriority(String(item.priority));
    setStarts(item.starts);
    setEnds(item.ends);
    setActive(item.active);
    setSelectedSlugs(item.codes.split(/[,،\s]+/).filter(Boolean));
    setProdQuery("");
    setMakeBanner(false);
    setMsg(null);
  }
  function closeForm() {
    setCreating(false);
    setEditing(null);
    setMsg(null);
  }

  function moveSlug(idx: number, delta: number) {
    const next = [...selectedSlugs];
    const [moved] = next.splice(idx, 1);
    next.splice(idx + delta, 0, moved);
    setSelectedSlugs(next);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setMsg({ tone: "err", text: "عنوان کالکشن را وارد کنید." });
      return;
    }
    if (!selectedSlugs.length) {
      setMsg({ tone: "err", text: "حداقل یک محصول برای این کالکشن انتخاب کنید." });
      return;
    }
    if (!editing && makeBanner && !image.trim()) {
      setMsg({ tone: "err", text: "برای ساخت بنر متصل، ابتدا تصویر اصلی کالکشن را انتخاب کنید." });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      await send(
        "content",
        {
          id: editing?.id || "",
          kind: "collection",
          title: title.trim(),
          body: body.trim(),
          image: image.trim(),
          mobile: mobile.trim(),
          priority: Number(priority) || 0,
          codes: selectedSlugs.join(" "),
          starts,
          ends,
          active: active ? "on" : "",
          ...(!editing && makeBanner
            ? {
                makeBanner: "on",
                bannerTitle: bannerTitle.trim(),
                bannerBody: bannerBody.trim(),
              }
            : {}),
        },
        true,
      );
      location.replace("/admin?tab=14");
    } catch (ex) {
      setMsg({
        tone: "err",
        text: ex instanceof Error ? ex.message : "ذخیره کالکشن انجام نشد.",
      });
      setBusy(false);
    }
  }

  async function removeItem(item: ContentItem) {
    if (!confirm(`کالکشن «${item.title}» حذف شود؟`)) return;
    try {
      await send("erase", { id: item.id }, true);
      setItems((prev) => prev.filter((x) => x.id !== item.id));
      if (editing?.id === item.id) closeForm();
    } catch (ex) {
      alert(ex instanceof Error ? ex.message : "حذف کالکشن انجام نشد.");
    }
  }

  const stats = useMemo(() => {
    let live = 0,
      linked = 0;
    for (const x of items) {
      if (statusOf(x).key === "live") live++;
      linked += x.codes.split(/[,،\s]+/).filter(Boolean).length;
    }
    return { total: items.length, live, draft: items.length - live, linked };
  }, [items]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return items.filter((x) => {
      const isLive = statusOf(x).key === "live";
      if (statusFilter === "live" && !isLive) return false;
      if (statusFilter === "draft" && isLive) return false;
      if (!term) return true;
      return (x.title + " " + x.body + " " + x.codes).toLowerCase().includes(term);
    });
  }, [items, q, statusFilter]);

  const filteredProducts = useMemo(() => {
    const term = prodQuery.trim().toLowerCase();
    if (!term) return products;
    return products.filter((p) => (p.name + " " + p.slug).toLowerCase().includes(term));
  }, [products, prodQuery]);

  return (
    <div className="catHub">
      <div className="catKpiRow">
        <div className="catKpi">
          <div className="catKpiIcon indigo">
            <Layers size={20} />
          </div>
          <div>
            <span>کل کالکشن‌ها</span>
            <strong>{fa(stats.total)}</strong>
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon green">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span>فعال و منتشر</span>
            <strong>{fa(stats.live)}</strong>
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon amber">
            <Sparkles size={20} />
          </div>
          <div>
            <span>کل محصولات چیده‌شده</span>
            <strong>{fa(stats.linked)}</strong>
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon slate">
            <Eye size={20} />
          </div>
          <div>
            <span>غیرفعال / زمان‌بندی</span>
            <strong>{fa(stats.draft)}</strong>
          </div>
        </div>
      </div>

      {(creating || editing) && (
        <form className="peCard cmFormCard" onSubmit={save}>
          <div className="peCardHead">
            <div>
              <h2>{editing ? `ویرایش کالکشن: ${editing.title}` : "ساخت کالکشن جدید"}</h2>
              <p>محصولات منتخب خود را با ترتیب دلخواه در یک مجموعه گردآوری کنید.</p>
            </div>
            <button type="button" className="outline opsTinyBtn" onClick={closeForm}>
              <X size={15} /> بستن
            </button>
          </div>

          <div className="peGrid2">
            <label className="peField">
              <span>
                عنوان کالکشن <b className="peReq">*</b>
              </span>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثلاً استایل بهاره، مجموعه مهمانی…"
              />
            </label>
            <label className="peField">
              <span>اولویت اولیه نمایش</span>
              <input
                type="number"
                min={0}
                max={9999}
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              />
            </label>
          </div>

          <label className="peField">
            <span>توضیح و معرفی کالکشن</span>
            <textarea
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="متن معرفی بالای صفحه کالکشن…"
            />
          </label>

          <div className="peGrid2">
            <ImageField
              label="تصویر کاور دسکتاپ"
              value={image}
              onChange={setImage}
            />
            <ImageField
              label="تصویر کاور موبایل (اختیاری)"
              value={mobile}
              onChange={setMobile}
            />
          </div>

          <div className="peField">
            <span>
              انتخاب و ترتیب محصولات کالکشن <b className="peReq">*</b> ({fa(selectedSlugs.length)} محصول)
            </span>
            {selectedSlugs.length > 0 && (
              <div className="cmPickedList">
                {selectedSlugs.map((slug, idx) => {
                  const p = products.find((x) => x.slug === slug);
                  return (
                    <div key={slug} className="cmPickedChip">
                      <span>{fa(idx + 1)}.</span>
                      {p?.image && <img src={p.image} alt="" />}
                      <b>{p?.name || slug}</b>
                      <button
                        type="button"
                        disabled={!idx}
                        aria-label="بالاتر"
                        onClick={() => moveSlug(idx, -1)}
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === selectedSlugs.length - 1}
                        aria-label="پایین‌تر"
                        onClick={() => moveSlug(idx, 1)}
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        aria-label="حذف"
                        onClick={() =>
                          setSelectedSlugs(selectedSlugs.filter((x) => x !== slug))
                        }
                      >
                        <X size={13} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="catSearchBox" style={{ marginTop: 8 }}>
              <Search size={16} />
              <input
                value={prodQuery}
                onChange={(e) => setProdQuery(e.target.value)}
                placeholder="جستجوی محصول با نام یا کد لاتین برای افزودن به کالکشن…"
              />
            </div>
            <div className="catSelectGrid" style={{ marginTop: 8 }}>
              {filteredProducts.slice(0, 60).map((p) => {
                const on = selectedSlugs.includes(p.slug);
                return (
                  <label key={p.slug} className={on ? "catPickCard on" : "catPickCard"}>
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={(e) =>
                        setSelectedSlugs(
                          e.target.checked
                            ? [...selectedSlugs, p.slug]
                            : selectedSlugs.filter((s) => s !== p.slug),
                        )
                      }
                    />
                    <img src={p.image || "/brand.webp"} alt="" loading="lazy" />
                    <div>
                      <strong>{p.name}</strong>
                      <small dir="ltr">{p.slug}</small>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="peGrid2">
            <label className="peField">
              <span>شروع انتشار (به وقت تهران - اختیاری)</span>
              <input
                type="datetime-local"
                dir="ltr"
                value={starts}
                onChange={(e) => setStarts(e.target.value)}
              />
            </label>
            <label className="peField">
              <span>پایان انتشار (به وقت تهران - اختیاری)</span>
              <input
                type="datetime-local"
                dir="ltr"
                value={ends}
                onChange={(e) => setEnds(e.target.value)}
              />
            </label>
          </div>

          {!editing && (
            <div className="cmBannerBridge">
              <label className="peCheckLine">
                <input
                  type="checkbox"
                  checked={makeBanner}
                  onChange={(e) => setMakeBanner(e.target.checked)}
                />
                <span>ساخت همزمان بنر صفحه اصلی متصل به این کالکشن</span>
              </label>
              {makeBanner && (
                <div className="peGrid2" style={{ marginTop: 10 }}>
                  <label className="peField">
                    <span>عنوان بنر (اختیاری)</span>
                    <input
                      value={bannerTitle}
                      onChange={(e) => setBannerTitle(e.target.value)}
                      placeholder="خالی = همان عنوان کالکشن"
                    />
                  </label>
                  <label className="peField">
                    <span>زیرعنوان بنر</span>
                    <input
                      value={bannerBody}
                      onChange={(e) => setBannerBody(e.target.value)}
                      placeholder="توضیح کوتاه روی بنر"
                    />
                  </label>
                </div>
              )}
            </div>
          )}

          <label className="peCheckLine">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
            />
            <span>کالکشن فعال و قابل مشاهده در فروشگاه باشد</span>
          </label>

          {msg && (
            <div className={msg.tone === "ok" ? "catSuccessInline" : "peErrBox"}>
              {msg.text}
            </div>
          )}

          <div className="peActionRow">
            <button type="submit" className="primary" disabled={busy}>
              {busy ? "در حال ذخیره…" : editing ? "ذخیره تغییرات کالکشن" : "ساخت کالکشن"}
            </button>
            <button type="button" className="outline" onClick={closeForm}>
              انصراف
            </button>
          </div>
        </form>
      )}

      <div className="catToolbar">
        <div className="catSearchBox">
          <Search size={17} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="جستجو در نام کالکشن یا کد محصول…"
          />
        </div>
        <div className="catChipBar">
          {(
            [
              ["all", "همه", stats.total],
              ["live", "فعال", stats.live],
              ["draft", "غیرفعال", stats.draft],
            ] as const
          ).map(([k, lbl, cnt]) => (
            <button
              key={k}
              type="button"
              className={statusFilter === k ? "catChip on" : "catChip"}
              onClick={() => setStatusFilter(k)}
            >
              {lbl} <b>{fa(cnt)}</b>
            </button>
          ))}
        </div>
        <button type="button" className="primary" onClick={openNew}>
          <Plus size={16} /> کالکشن جدید
        </button>
      </div>

      {!filtered.length ? (
        <div className="peCard cmEmptyBox">
          <Layers size={32} />
          <strong>کالکشنی پیدا نشد</strong>
          <p>کالکشن جدیدی بسازید تا محصولات مرتبط را یکجا معرفی کنید.</p>
        </div>
      ) : (
        <div className="cmBannerGrid">
          {filtered.map((item) => {
            const st = statusOf(item);
            const slugs = item.codes.split(/[,،\s]+/).filter(Boolean);
            return (
              <article key={item.id} className="peCard cmMediaCard">
                <div className="cmMediaCover">
                  {item.image ? (
                    <img src={item.image} alt={item.title} />
                  ) : (
                    <div className="cmCoverPlaceholder">
                      <Layers size={28} />
                    </div>
                  )}
                  <span className={`catPill ${st.cls}`}>{st.label}</span>
                  <span className="cmPrioPill">{fa(slugs.length)} محصول</span>
                </div>
                <div className="cmMediaBody">
                  <h3>{item.title}</h3>
                  {item.body && <p className="cmClamp2">{item.body}</p>}
                  <div className="cmMetaRow">
                    <span className="cmMetaTag">اولویت {fa(item.priority)}</span>
                    {item.mobile && <span className="cmMetaTag">تصویر موبایل</span>}
                  </div>
                </div>
                <div className="cmMediaFoot">
                  <button
                    type="button"
                    className="outline opsTinyBtn"
                    onClick={() => openEdit(item)}
                  >
                    <Pencil size={14} /> ویرایش
                  </button>
                  <a
                    className="outline opsTinyBtn"
                    href={"/collection/" + item.id}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ExternalLink size={14} /> مشاهده
                  </a>
                  <button
                    type="button"
                    className="peRowDel"
                    title="حذف کالکشن"
                    aria-label="حذف کالکشن"
                    onClick={() => removeItem(item)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* =========================== 3. JOURNAL / BLOG (tab=15) =========================== */
export function JournalManager({
  items: initial,
  initialCreate,
  initialFocus,
}: {
  items: ContentItem[];
  initialCreate?: boolean;
  initialFocus?: string;
}) {
  const [items, setItems] = useState(initial);
  const [q, setQ] = useState("");
  const [topicFilter, setTopicFilter] = useState("");
  const focused = initialFocus ? initial.find((x) => x.id === initialFocus) : undefined;
  const [editing, setEditing] = useState<ContentItem | null>(focused || null);
  const [creating, setCreating] = useState(Boolean(initialCreate && !focused));

  const [title, setTitle] = useState(focused?.title || "");
  const [topic, setTopic] = useState(focused?.topic || "");
  const [image, setImage] = useState(focused?.image || "");
  const [body, setBody] = useState(focused?.body || "");
  const [priority, setPriority] = useState(String(focused?.priority ?? 0));
  const [active, setActive] = useState(focused ? focused.active : true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const topics = useMemo(
    () => Array.from(new Set(items.map((x) => x.topic).filter(Boolean))),
    [items],
  );

  function openNew() {
    setEditing(null);
    setCreating(true);
    setTitle("");
    setTopic("");
    setImage("");
    setBody("");
    setPriority(String(items.length));
    setActive(true);
    setMsg(null);
  }
  function openEdit(item: ContentItem) {
    setCreating(false);
    setEditing(item);
    setTitle(item.title);
    setTopic(item.topic);
    setImage(item.image);
    setBody(item.body);
    setPriority(String(item.priority));
    setActive(item.active);
    setMsg(null);
  }
  function closeForm() {
    setCreating(false);
    setEditing(null);
    setMsg(null);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setMsg({ tone: "err", text: "عنوان نوشته را وارد کنید." });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      await send(
        "content",
        {
          id: editing?.id || "",
          kind: "post",
          title: title.trim(),
          topic: topic.trim(),
          image: image.trim(),
          body: body.trim(),
          priority: Number(priority) || 0,
          active: active ? "on" : "",
        },
        true,
      );
      location.replace("/admin?tab=15");
    } catch (ex) {
      setMsg({
        tone: "err",
        text: ex instanceof Error ? ex.message : "ذخیره نوشته انجام نشد.",
      });
      setBusy(false);
    }
  }

  async function removeItem(item: ContentItem) {
    if (!confirm(`نوشته «${item.title}» حذف شود؟`)) return;
    try {
      await send("erase", { id: item.id }, true);
      setItems((prev) => prev.filter((x) => x.id !== item.id));
      if (editing?.id === item.id) closeForm();
    } catch (ex) {
      alert(ex instanceof Error ? ex.message : "حذف نوشته انجام نشد.");
    }
  }

  const wordCount = body.trim() ? body.trim().split(/\s+/).length : 0;
  const readMinutes = Math.max(1, Math.ceil(wordCount / 180));
  const publishedCount = items.filter((x) => x.active).length;

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return items.filter((x) => {
      if (topicFilter && x.topic !== topicFilter) return false;
      if (!term) return true;
      return (x.title + " " + x.topic + " " + x.body).toLowerCase().includes(term);
    });
  }, [items, q, topicFilter]);

  return (
    <div className="catHub">
      <div className="catKpiRow">
        <div className="catKpi">
          <div className="catKpiIcon indigo">
            <BookOpen size={20} />
          </div>
          <div>
            <span>کل نوشته‌های مجله</span>
            <strong>{fa(items.length)}</strong>
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon green">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span>منتشرشده</span>
            <strong>{fa(publishedCount)}</strong>
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon amber">
            <Eye size={20} />
          </div>
          <div>
            <span>پیش‌نویس</span>
            <strong>{fa(items.length - publishedCount)}</strong>
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon slate">
            <Layers size={20} />
          </div>
          <div>
            <span>موضوعات مجله</span>
            <strong>{fa(topics.length)}</strong>
          </div>
        </div>
      </div>

      {(creating || editing) && (
        <form className="peCard cmFormCard" onSubmit={save}>
          <div className="peCardHead">
            <div>
              <h2>{editing ? `ویرایش نوشته: ${editing.title}` : "نوشتن مقاله جدید مجله"}</h2>
              <p>مقالات مجله برای راهنمای استایل، نگهداری لباس و سئوی فروشگاه عالی هستند.</p>
            </div>
            <button type="button" className="outline opsTinyBtn" onClick={closeForm}>
              <X size={15} /> بستن
            </button>
          </div>

          <div className="peGrid2">
            <label className="peField">
              <span>
                عنوان مقاله <b className="peReq">*</b>
              </span>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثلاً راهنمای انتخاب سایز کت اورسایز"
              />
            </label>
            <label className="peField">
              <span>دسته‌بندی / موضوع مقاله</span>
              <input
                list="journal-topics"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="مثلاً راهنمای استایل، مراقبت از پارچه"
              />
              <datalist id="journal-topics">
                {topics.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </label>
          </div>

          <div className="peGrid2">
            <ImageField label="تصویر شاخص مقاله" value={image} onChange={setImage} />
            <label className="peField">
              <span>اولویت نمایش (عدد کوچک‌تر ابتدا)</span>
              <input
                type="number"
                min={0}
                max={9999}
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              />
            </label>
          </div>

          <label className="peField">
            <div className="cmFieldHeader">
              <span>متن مقاله</span>
              <small className="peHint">
                {fa(wordCount)} کلمه • زمان مطالعه حدود {fa(readMinutes)} دقیقه
              </small>
            </div>
            <textarea
              rows={9}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="متن کامل مقاله را اینجا بنویسید…"
            />
          </label>

          <label className="peCheckLine">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
            />
            <span>انتشار مقاله در مجله فروشگاه</span>
          </label>

          {msg && (
            <div className={msg.tone === "ok" ? "catSuccessInline" : "peErrBox"}>
              {msg.text}
            </div>
          )}

          <div className="peActionRow">
            <button type="submit" className="primary" disabled={busy}>
              {busy ? "در حال ذخیره…" : editing ? "ذخیره تغییرات مقاله" : "انتشار مقاله"}
            </button>
            <button type="button" className="outline" onClick={closeForm}>
              انصراف
            </button>
          </div>
        </form>
      )}

      <div className="catToolbar">
        <div className="catSearchBox">
          <Search size={17} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="جستجو در عنوان، موضوع یا متن مقالات…"
          />
        </div>
        {topics.length > 0 && (
          <div className="catChipBar">
            <button
              type="button"
              className={!topicFilter ? "catChip on" : "catChip"}
              onClick={() => setTopicFilter("")}
            >
              همه موضوعات <b>{fa(items.length)}</b>
            </button>
            {topics.map((t) => (
              <button
                key={t}
                type="button"
                className={topicFilter === t ? "catChip on" : "catChip"}
                onClick={() => setTopicFilter(t)}
              >
                {t}
              </button>
            ))}
          </div>
        )}
        <button type="button" className="primary" onClick={openNew}>
          <Plus size={16} /> مقاله جدید
        </button>
      </div>

      {!filtered.length ? (
        <div className="peCard cmEmptyBox">
          <BookOpen size={32} />
          <strong>مقاله‌ای برای نمایش وجود ندارد</strong>
          <p>اولین نوشته مجله بالرین را منتشر کنید.</p>
        </div>
      ) : (
        <div className="cmBannerGrid">
          {filtered.map((item) => {
            const words = item.body.trim() ? item.body.trim().split(/\s+/).length : 0;
            return (
              <article key={item.id} className="peCard cmMediaCard">
                <div className="cmMediaCover">
                  {item.image ? (
                    <img src={item.image} alt={item.title} />
                  ) : (
                    <div className="cmCoverPlaceholder">
                      <BookOpen size={28} />
                    </div>
                  )}
                  <span className={item.active ? "catPill ok" : "catPill muted"}>
                    {item.active ? "منتشرشده" : "پیش‌نویس"}
                  </span>
                  {item.topic && <span className="cmPrioPill">{item.topic}</span>}
                </div>
                <div className="cmMediaBody">
                  <h3>{item.title}</h3>
                  {item.body && <p className="cmClamp2">{item.body}</p>}
                  <div className="cmMetaRow">
                    <span className="cmMetaTag">{fa(words)} کلمه</span>
                    <span className="cmMetaTag">اولویت {fa(item.priority)}</span>
                  </div>
                </div>
                <div className="cmMediaFoot">
                  <button
                    type="button"
                    className="outline opsTinyBtn"
                    onClick={() => openEdit(item)}
                  >
                    <Pencil size={14} /> ویرایش
                  </button>
                  <a
                    className="outline opsTinyBtn"
                    href={"/blog/" + item.id}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ExternalLink size={14} /> مطالعه در سایت
                  </a>
                  <button
                    type="button"
                    className="peRowDel"
                    title="حذف مقاله"
                    aria-label="حذف مقاله"
                    onClick={() => removeItem(item)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
