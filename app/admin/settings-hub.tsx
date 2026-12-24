"use client";
import { useMemo, useState } from "react";
import {
  AtSign,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  FileText,
  Globe,
  Image as ImageIcon,
  KeyRound,
  Layers,
  LayoutDashboard,
  MapPin,
  Palette,
  Pencil,
  Plus,
  Save,
  Search,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  Trash2,
  Truck,
  Upload,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { fa, money } from "../../money";
import { send } from "../action";
import type { SandboxConfig } from "../../sandbox-config";

/* =========================== 1. GENERAL SETTINGS (tab=8) =========================== */
type SettingMeta = {
  id: string;
  group: "store" | "pages" | "legal" | "media";
  title: string;
  hint: string;
  kind?: "number" | "postal" | "short" | "long" | "image";
  placeholder?: string;
};

const settingSchema: SettingMeta[] = [
  {
    id: "free",
    group: "store",
    title: "حد ارسال رایگان عمومی (تومان)",
    hint: "بالای این مبلغ برای روش‌های مشمول، ارسال رایگان می‌شود. عدد ۰ این قابلیت را غیرفعال می‌کند.",
    kind: "number",
    placeholder: "مثلاً 2500000",
  },
  {
    id: "eta",
    group: "store",
    title: "زمان آماده‌سازی سفارش",
    hint: "در صفحه محصول و بخش ارسال به مشتری نمایش داده می‌شود.",
    kind: "short",
    placeholder: "مثلاً ۱ تا ۲ روز کاری",
  },
  {
    id: "banner",
    group: "store",
    title: "نوار اطلاع‌رسانی بالای فروشگاه",
    hint: "متن کوتاه نوار بالایی سایت (مثلاً ارسال رایگان یا تخفیف فصلی).",
    kind: "short",
  },
  {
    id: "hours",
    group: "store",
    title: "ساعات پاسخگویی پشتیبانی",
    hint: "در فوتر و صفحه تماس با ما نمایش داده می‌شود.",
    kind: "short",
    placeholder: "شنبه تا پنجشنبه ۱۰ تا ۱۹",
  },
  {
    id: "contact",
    group: "store",
    title: "راه‌های تماس (تلفن / واتساپ / ایمیل)",
    hint: "اطلاعات تماس نمایش‌داده‌شده در صفحه تماس و فاکتور.",
    kind: "long",
  },
  {
    id: "social",
    group: "store",
    title: "شبکه‌های اجتماعی",
    hint: "آدرس یا شناسه اینستاگرام، تلگرام و سایر شبکه‌های فروشگاه.",
    kind: "long",
  },
  {
    id: "address",
    group: "store",
    title: "آدرس فروشگاه (فرستنده برچسب پستی)",
    hint: "به‌عنوان نشانی فرستنده روی برچسب پستی چاپ می‌شود.",
    kind: "long",
  },
  {
    id: "postal",
    group: "store",
    title: "کد پستی فروشگاه (برای برچسب پستی)",
    hint: "دقیقاً ۱۰ رقم بدون خط تیره.",
    kind: "postal",
    placeholder: "1234567890",
  },
  {
    id: "about",
    group: "pages",
    title: "متن صفحه درباره ما",
    hint: "معرفی برند بالرین، داستان فروشگاه و ارزش‌ها.",
    kind: "long",
  },
  {
    id: "guide",
    group: "pages",
    title: "راهنمای خرید و انتخاب سایز",
    hint: "مراحل ثبت سفارش، انتخاب سایز و پیگیری مرسوله.",
    kind: "long",
  },
  {
    id: "faq",
    group: "pages",
    title: "پرسش‌های متداول (FAQ)",
    hint: "پاسخ به سؤالات پرتکرار مشتریان در صفحه پرسش‌ها.",
    kind: "long",
  },
  {
    id: "shipping",
    group: "pages",
    title: "توضیحات صفحه ارسال و تحویل",
    hint: "جزئیات بسته‌بندی، تحویل پستی و پیگیری کد رهگیری.",
    kind: "long",
  },
  {
    id: "terms",
    group: "legal",
    title: "قوانین و مقررات استفاده",
    hint: "شرایط خرید، ثبت سفارش و حقوق مشتریان.",
    kind: "long",
  },
  {
    id: "privacy",
    group: "legal",
    title: "سیاست حریم خصوصی",
    hint: "نحوه نگهداری اطلاعات تماس و سفارش مشتریان.",
    kind: "long",
  },
  {
    id: "returns",
    group: "legal",
    title: "شرایط بازگشت و تعویض کالا",
    hint: "مهلت و ضوابط ثبت درخواست مرجوعی یا تعویض سایز.",
    kind: "long",
  },
  {
    id: "image_about",
    group: "media",
    title: "تصویر صفحه درباره ما",
    hint: "به‌صورت خودکار با فرمت WebP ذخیره می‌شود.",
    kind: "image",
  },
  {
    id: "image_guide",
    group: "media",
    title: "تصویر صفحه راهنمای خرید",
    hint: "به‌صورت خودکار با فرمت WebP ذخیره می‌شود.",
    kind: "image",
  },
  {
    id: "image_contact",
    group: "media",
    title: "تصویر صفحه تماس با ما",
    hint: "به‌صورت خودکار با فرمت WebP ذخیره می‌شود.",
    kind: "image",
  },
  {
    id: "image_faq",
    group: "media",
    title: "تصویر صفحه پرسش‌های متداول",
    hint: "به‌صورت خودکار با فرمت WebP ذخیره می‌شود.",
    kind: "image",
  },
  {
    id: "image_shipping",
    group: "media",
    title: "تصویر صفحه ارسال و تحویل",
    hint: "به‌صورت خودکار با فرمت WebP ذخیره می‌شود.",
    kind: "image",
  },
];

const quickLinks = [
  { tab: 34, title: "صفحه اصلی", desc: "سربرگ، بنرها و چیدمان", Icon: LayoutDashboard },
  { tab: 33, title: "ویترین فروشگاه", desc: "ترتیب ردیف‌ها و کالکشن‌ها", Icon: Layers },
  { tab: 31, title: "ظاهر و پوسته", desc: "رنگ، فونت و استایل برند", Icon: Palette },
  { tab: 7, title: "روش‌های ارسال", desc: "پست، پیک و ارسال رایگان", Icon: Truck },
  { tab: 25, title: "درگاه پرداخت", desc: "زرین‌پال و زیبال", Icon: CreditCard },
  { tab: 26, title: "پنل پیامک", desc: "کاوه‌نگار / SMS.ir و الگوها", Icon: Smartphone },
  { tab: 27, title: "تنظیمات ایمیل", desc: "SMTP و قالب ایمیل‌ها", Icon: AtSign },
  { tab: 12, title: "دسترسی مدیران", desc: "تعریف مدیر و پشتیبان", Icon: Shield },
];

export function GeneralSettingsHub({
  values: initial,
  allowedTabs,
  sandbox: initialSandbox,
  canSandbox = false,
}: {
  values: Record<string, string>;
  allowedTabs: number[];
  sandbox?: SandboxConfig;
  canSandbox?: boolean;
}) {
  const [vals, setVals] = useState<Record<string, string>>(initial);
  const [savedVals, setSavedVals] = useState<Record<string, string>>(initial);
  const [sb, setSb] = useState<SandboxConfig>(
    initialSandbox || { payment: false, sms: false, email: false },
  );
  const [sbBusy, setSbBusy] = useState(false);
  const [sbMsg, setSbMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(
    null,
  );
  const [group, setGroup] = useState<"all" | "store" | "pages" | "legal" | "media">("store");
  const [q, setQ] = useState("");
  const [busyId, setBusyId] = useState<string>("");
  const [uploadingId, setUploadingId] = useState<string>("");
  const [feedback, setFeedback] = useState<Record<string, { tone: "ok" | "err"; text: string }>>({});

  async function updateSandbox(next: SandboxConfig) {
    setSbBusy(true);
    setSbMsg(null);
    try {
      await send(
        "sandboxSettings",
        {
          payment: next.payment ? "on" : "off",
          sms: next.sms ? "on" : "off",
          email: next.email ? "on" : "off",
        },
        true,
      );
      setSb(next);
      setSbMsg({
        tone: "ok",
        text:
          next.payment || next.sms || next.email
            ? "تنظیمات حالت آزمایشی ذخیره شد. بخش‌های روشن بدون نیاز به خرید پنل به‌صورت تستی کار می‌کنند."
            : "حالت آزمایشی برای همه سرویس‌ها خاموش شد و سایت در حالت واقعی قرار گرفت.",
      });
    } catch (ex) {
      setSbMsg({
        tone: "err",
        text: ex instanceof Error ? ex.message : "ذخیره تنظیمات حالت تست انجام نشد.",
      });
    } finally {
      setSbBusy(false);
    }
  }

  async function saveOne(meta: SettingMeta) {
    const v = (vals[meta.id] || "").trim();
    if (!v) {
      setFeedback((f) => ({
        ...f,
        [meta.id]: { tone: "err", text: "مقدار این فیلد نمی‌تواند خالی باشد." },
      }));
      return;
    }
    setBusyId(meta.id);
    setFeedback((f) => {
      const copy = { ...f };
      delete copy[meta.id];
      return copy;
    });
    try {
      await send("setting", { id: meta.id, value: v }, true);
      setSavedVals((prev) => ({ ...prev, [meta.id]: v }));
      setVals((prev) => ({ ...prev, [meta.id]: v }));
      setFeedback((f) => ({
        ...f,
        [meta.id]: { tone: "ok", text: "ذخیره شد" },
      }));
    } catch (ex) {
      setFeedback((f) => ({
        ...f,
        [meta.id]: {
          tone: "err",
          text: ex instanceof Error ? ex.message : "ذخیره انجام نشد.",
        },
      }));
    } finally {
      setBusyId("");
    }
  }

  async function uploadFor(id: string, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingId(id);
    try {
      const res = await fetch("/api/admin/image", { method: "POST", body: file });
      if (!res.ok) throw new Error("بارگذاری یا تبدیل به WebP ناموفق بود");
      const { url } = await res.json();
      setVals((prev) => ({ ...prev, [id]: url }));
    } catch (ex) {
      setFeedback((f) => ({
        ...f,
        [id]: {
          tone: "err",
          text: ex instanceof Error ? ex.message : "آپلود تصویر انجام نشد",
        },
      }));
    } finally {
      setUploadingId("");
    }
  }

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return settingSchema.filter((m) => {
      if (!term && group !== "all" && m.group !== group) return false;
      if (!term) return true;
      return (m.title + " " + m.hint + " " + (vals[m.id] || "")).toLowerCase().includes(term);
    });
  }, [group, q, vals]);

  const dirtyCount = settingSchema.filter(
    (m) => (vals[m.id] || "").trim() !== (savedVals[m.id] || "").trim(),
  ).length;

  return (
    <div className="catHub">
      {canSandbox && (
        <section
          className={
            "peCard sbCard" +
            (sb.payment || sb.sms || sb.email ? " active" : "")
          }
        >
          <div className="stCardHead">
            <div>
              <h2>
                حالت آزمایشی سرویس‌ها (تست بدون خرید پنل){" "}
                <span
                  className={
                    sb.payment || sb.sms || sb.email
                      ? "catPill warn"
                      : "catPill ok"
                  }
                >
                  {sb.payment || sb.sms || sb.email
                    ? "حالت تست روشن"
                    : "حالت واقعی (Production)"}
                </span>
              </h2>
              <small>
                قبل از خرید درگاه پرداخت یا پنل پیامک و ایمیل، می‌توانید بخش‌های دلخواه را در حالت آزمایشی بگذارید تا کل مراحل ثبت‌نام، تأیید شماره و خرید را کامل تست کنید. هر زمان پنل‌ها را خریداری و وارد کردید، از اینجا از حالت تست خارج کنید.
              </small>
            </div>
            <div className="peActionRow">
              <button
                type="button"
                className="outline opsTinyBtn"
                disabled={sbBusy || (sb.payment && sb.sms && sb.email)}
                onClick={() =>
                  updateSandbox({ payment: true, sms: true, email: true })
                }
              >
                فعال‌سازی تست برای همه
              </button>
              <button
                type="button"
                className="outline opsTinyBtn"
                disabled={sbBusy || (!sb.payment && !sb.sms && !sb.email)}
                onClick={() =>
                  updateSandbox({ payment: false, sms: false, email: false })
                }
              >
                خروج همه از حالت تست
              </button>
            </div>
          </div>

          <div className="sbGrid">
            {(
              [
                [
                  "payment",
                  "درگاه پرداخت آزمایشی",
                  "خرید و تسویه با درگاه تستی داخلی انجام می‌شود و مبلغی از کارت کسر نمی‌شود.",
                  25,
                ],
                [
                  "sms",
                  "پنل پیامک آزمایشی",
                  "کد تأیید ورود و تأیید موبایل قبل از خرید به‌صورت تستی روی صفحه نمایش داده می‌شود.",
                  26,
                ],
                [
                  "email",
                  "ایمیل آزمایشی",
                  "کد ورود و بازیابی رمز ایمیلی بدون نیاز به SMTP شبیه‌سازی و نمایش داده می‌شود.",
                  27,
                ],
              ] as const
            ).map(([key, label, desc, tabId]) => {
              const on = sb[key];
              return (
                <div key={key} className={"sbTile" + (on ? " on" : "")}>
                  <div className="sbTileTop">
                    <strong>{label}</strong>
                    <button
                      type="button"
                      disabled={sbBusy}
                      className={on ? "primary opsTinyBtn" : "outline opsTinyBtn"}
                      onClick={() => updateSandbox({ ...sb, [key]: !on })}
                    >
                      {on ? "روشن (تستی)" : "خاموش (واقعی)"}
                    </button>
                  </div>
                  <p>{desc}</p>
                  <a href={"?tab=" + tabId}>تنظیمات اتصال واقعی ←</a>
                </div>
              );
            })}
          </div>

          {sbMsg && (
            <div className={sbMsg.tone === "ok" ? "catSuccessInline" : "peErrBox"}>
              {sbMsg.text}
            </div>
          )}
        </section>
      )}

      <div className="stQuickGrid">
        {quickLinks
          .filter((item) => allowedTabs.includes(item.tab))
          .map(({ tab, title, desc, Icon }) => (
            <a key={tab} href={"?tab=" + tab} className="stQuickCard">
              <div className="catKpiIcon indigo">
                <Icon size={18} />
              </div>
              <div>
                <strong>{title}</strong>
                <small>{desc}</small>
              </div>
            </a>
          ))}
      </div>

      <div className="catToolbar">
        <div className="catSearchBox">
          <Search size={17} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="جستجو در تنظیمات فروشگاه (مثلاً کد پستی، درباره ما، قوانین)…"
          />
        </div>
        <div className="catChipBar">
          {(
            [
              ["store", "فروشگاه و ارسال", Store],
              ["pages", "محتوای صفحات", FileText],
              ["legal", "قوانین و بازگشت", ShieldCheck],
              ["media", "تصاویر صفحات", ImageIcon],
              ["all", "همه", Globe],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              className={group === k && !q ? "catChip on" : "catChip"}
              onClick={() => {
                setGroup(k);
                setQ("");
              }}
            >
              {lbl}
            </button>
          ))}
        </div>
        {dirtyCount > 0 && (
          <span className="catPill warn">{fa(dirtyCount)} مورد ذخیره‌نشده</span>
        )}
      </div>

      <div className="stSettingsGrid">
        {filtered.map((meta) => {
          const val = vals[meta.id] ?? "";
          const isDirty = val.trim() !== (savedVals[meta.id] ?? "").trim();
          const fb = feedback[meta.id];
          const isBusy = busyId === meta.id;
          return (
            <section
              key={meta.id}
              className={isDirty ? "peCard invModernCard dirty" : "peCard"}
            >
              <div className="stCardHead">
                <div>
                  <h3>{meta.title}</h3>
                  <small>{meta.hint}</small>
                </div>
                <button
                  type="button"
                  className={isDirty ? "primary opsTinyBtn" : "outline opsTinyBtn"}
                  disabled={isBusy}
                  onClick={() => saveOne(meta)}
                >
                  <Save size={14} />
                  {isBusy ? "در حال ذخیره…" : "ذخیره"}
                </button>
              </div>

              {meta.kind === "image" ? (
                <div className="grImgRow">
                  {val ? (
                    <img src={val} alt={meta.title} style={{ width: 64, height: 64 }} />
                  ) : (
                    <div className="cmEmptyThumb" style={{ width: 64, height: 64 }}>
                      <ImageIcon size={20} />
                    </div>
                  )}
                  <input
                    dir="ltr"
                    value={val}
                    onChange={(e) => setVals((prev) => ({ ...prev, [meta.id]: e.target.value }))}
                    placeholder="/page-image.webp"
                  />
                  <label className="outline opsTinyBtn cmUploadLbl">
                    <Upload size={14} />
                    <span>{uploadingId === meta.id ? "در حال تبدیل…" : "آپلود WebP"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingId === meta.id}
                      onChange={(e) => uploadFor(meta.id, e)}
                      style={{ display: "none" }}
                    />
                  </label>
                </div>
              ) : meta.kind === "number" ? (
                <div className="peField">
                  <input
                    type="number"
                    min={0}
                    dir="ltr"
                    value={val}
                    placeholder={meta.placeholder}
                    onChange={(e) => setVals((prev) => ({ ...prev, [meta.id]: e.target.value }))}
                  />
                  <small className="peHint">
                    {Number(val) > 0
                      ? `مبلغ فعلی: ${money(Number(val))}`
                      : "ارسال رایگان عمومی غیرفعال است (۰)"}
                  </small>
                </div>
              ) : meta.kind === "postal" || meta.kind === "short" ? (
                <input
                  dir={meta.kind === "postal" ? "ltr" : undefined}
                  value={val}
                  placeholder={meta.placeholder}
                  onChange={(e) => setVals((prev) => ({ ...prev, [meta.id]: e.target.value }))}
                />
              ) : (
                <textarea
                  rows={meta.group === "store" ? 3 : 6}
                  value={val}
                  placeholder={meta.placeholder}
                  onChange={(e) => setVals((prev) => ({ ...prev, [meta.id]: e.target.value }))}
                />
              )}

              {fb && (
                <div className={fb.tone === "ok" ? "catSuccessInline" : "peErrBox"}>
                  {fb.tone === "ok" && <CheckCircle2 size={14} />}
                  {fb.text}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

/* =========================== 2. SHIPPING MANAGER (tab=7) =========================== */
export type ShippingMethodItem = {
  id: string;
  fee: number;
  eta: string;
  description: string;
  cities: string;
  active: boolean;
  freeEligible: boolean;
  freeOver: number | null;
  sortOrder: number;
  ordersCount: number;
};

export function ShippingManager({
  methods: initial,
  freeThreshold: initialFree,
}: {
  methods: ShippingMethodItem[];
  freeThreshold: number;
}) {
  const [methods, setMethods] = useState(initial);
  const [freeVal, setFreeVal] = useState(String(initialFree));
  const [freeBusy, setFreeBusy] = useState(false);
  const [freeMsg, setFreeMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const [editing, setEditing] = useState<ShippingMethodItem | null>(null);
  const [creating, setCreating] = useState(initial.length === 0);
  const [id, setId] = useState("");
  const [fee, setFee] = useState("85000");
  const [eta, setEta] = useState("");
  const [cities, setCities] = useState("");
  const [freeOver, setFreeOver] = useState("");
  const [sortOrder, setSortOrder] = useState(String(initial.length));
  const [active, setActive] = useState(true);
  const [freeEligible, setFreeEligible] = useState(true);
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [formMsg, setFormMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  function openNew() {
    setEditing(null);
    setCreating(true);
    setId("");
    setFee("85000");
    setEta("۲ تا ۴ روز کاری");
    setCities("");
    setFreeOver("");
    setSortOrder(String(methods.length));
    setActive(true);
    setFreeEligible(true);
    setDescription("");
    setFormMsg(null);
  }
  function openEdit(m: ShippingMethodItem) {
    setCreating(false);
    setEditing(m);
    setId(m.id);
    setFee(String(m.fee));
    setEta(m.eta);
    setCities(m.cities);
    setFreeOver(m.freeOver ? String(m.freeOver) : "");
    setSortOrder(String(m.sortOrder));
    setActive(m.active);
    setFreeEligible(m.freeEligible);
    setDescription(m.description);
    setFormMsg(null);
  }
  function closeForm() {
    setCreating(false);
    setEditing(null);
    setFormMsg(null);
  }

  async function saveFreeThreshold(e: React.FormEvent) {
    e.preventDefault();
    setFreeBusy(true);
    setFreeMsg(null);
    try {
      await send("setting", { id: "free", value: String(Math.max(0, Number(freeVal) || 0)) }, true);
      setFreeMsg({ tone: "ok", text: "سقف ارسال رایگان عمومی ذخیره شد." });
    } catch (ex) {
      setFreeMsg({
        tone: "err",
        text: ex instanceof Error ? ex.message : "ذخیره انجام نشد.",
      });
    } finally {
      setFreeBusy(false);
    }
  }

  async function saveMethod(e: React.FormEvent) {
    e.preventDefault();
    if (!id.trim()) {
      setFormMsg({ tone: "err", text: "عنوان روش ارسال را وارد کنید." });
      return;
    }
    setBusy(true);
    setFormMsg(null);
    try {
      await send(
        "shipping",
        {
          id: id.trim(),
          fee: Number(fee) || 0,
          eta: eta.trim(),
          cities: cities.trim(),
          freeOver: freeOver.trim(),
          sortOrder: Number(sortOrder) || 0,
          active: active ? "on" : "off",
          freeEligible: freeEligible ? "on" : "off",
          description: description.trim(),
        },
        true,
      );
      location.replace("/admin?tab=7");
    } catch (ex) {
      setFormMsg({
        tone: "err",
        text: ex instanceof Error ? ex.message : "ذخیره روش ارسال انجام نشد.",
      });
      setBusy(false);
    }
  }

  async function toggleActive(m: ShippingMethodItem) {
    try {
      await send(
        "shipping",
        {
          id: m.id,
          fee: m.fee,
          eta: m.eta,
          cities: m.cities,
          freeOver: m.freeOver ? String(m.freeOver) : "",
          sortOrder: m.sortOrder,
          active: m.active ? "off" : "on",
          freeEligible: m.freeEligible ? "on" : "off",
          description: m.description,
        },
        true,
      );
      setMethods((prev) =>
        prev.map((x) => (x.id === m.id ? { ...x, active: !x.active } : x)),
      );
    } catch (ex) {
      alert(ex instanceof Error ? ex.message : "تغییر وضعیت انجام نشد.");
    }
  }

  async function dropMethod(m: ShippingMethodItem) {
    if (!confirm(`روش ارسال «${m.id}» حذف شود؟`)) return;
    try {
      await send("dropShipping", { id: m.id }, true);
      setMethods((prev) => prev.filter((x) => x.id !== m.id));
      if (editing?.id === m.id) closeForm();
    } catch (ex) {
      alert(ex instanceof Error ? ex.message : "حذف روش ارسال انجام نشد.");
    }
  }

  const activeCount = methods.filter((m) => m.active).length;
  const freeEligibleCount = methods.filter((m) => m.freeEligible).length;

  return (
    <div className="catHub">
      <div className="catKpiRow">
        <div className="catKpi">
          <div className="catKpiIcon indigo">
            <Truck size={20} />
          </div>
          <div>
            <span>کل روش‌های ارسال</span>
            <strong>{fa(methods.length)}</strong>
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon green">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span>روش‌های فعال</span>
            <strong>{fa(activeCount)}</strong>
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon amber">
            <Sparkles size={20} />
          </div>
          <div>
            <span>مشمول ارسال رایگان</span>
            <strong>{fa(freeEligibleCount)}</strong>
          </div>
        </div>
        <div className="catKpi">
          <div className="catKpiIcon slate">
            <MapPin size={20} />
          </div>
          <div>
            <span>سقف ارسال رایگان</span>
            <strong>{Number(freeVal) > 0 ? money(Number(freeVal)) : "غیرفعال"}</strong>
          </div>
        </div>
      </div>

      <form className="peCard stFreeBanner" onSubmit={saveFreeThreshold}>
        <div>
          <h3>سقف ارسال رایگان عمومی فروشگاه</h3>
          <p>
            برای روش‌هایی که «مشمول ارسال رایگان» هستند و سقف اختصاصی ندارند، بالای این مبلغ هزینه ارسال رایگان می‌شود. عدد ۰ آن را غیرفعال می‌کند.
          </p>
        </div>
        <div className="stFreeControls">
          <div className="peField" style={{ minWidth: 220 }}>
            <input
              type="number"
              min={0}
              dir="ltr"
              value={freeVal}
              onChange={(e) => setFreeVal(e.target.value)}
            />
            <small className="peHint">
              {Number(freeVal) > 0 ? money(Number(freeVal)) : "غیرفعال"}
            </small>
          </div>
          <button type="submit" className="primary" disabled={freeBusy}>
            <Save size={15} /> {freeBusy ? "در حال ذخیره…" : "ذخیره سقف"}
          </button>
        </div>
        {freeMsg && (
          <div
            className={freeMsg.tone === "ok" ? "catSuccessInline" : "peErrBox"}
            style={{ gridColumn: "1 / -1" }}
          >
            {freeMsg.text}
          </div>
        )}
      </form>

      {(creating || editing) && (
        <form className="peCard cmFormCard" onSubmit={saveMethod}>
          <div className="peCardHead">
            <div>
              <h2>{editing ? `ویرایش روش ارسال: ${editing.id}` : "افزودن روش ارسال جدید"}</h2>
              <p>فیلدهای ستاره‌دار (<b className="peReq">*</b>) الزامی هستند.</p>
            </div>
            <button type="button" className="outline opsTinyBtn" onClick={closeForm}>
              <X size={15} /> بستن
            </button>
          </div>

          <div className="peGrid2">
            <label className="peField">
              <span>
                عنوان روش ارسال <b className="peReq">*</b>
              </span>
              <input
                required
                minLength={2}
                maxLength={60}
                readOnly={Boolean(editing)}
                value={id}
                onChange={(e) => setId(e.target.value)}
                placeholder="مثلاً پست پیشتاز، تیپاکس، پیک موتوری تهران"
              />
            </label>
            <label className="peField">
              <span>
                هزینه ارسال (تومان؛ ۰ برای رایگان) <b className="peReq">*</b>
              </span>
              <input
                type="number"
                min={0}
                required
                dir="ltr"
                value={fee}
                onChange={(e) => setFee(e.target.value)}
              />
              <small className="peHint">
                {Number(fee) > 0 ? money(Number(fee)) : "رایگان"}
              </small>
            </label>
            <label className="peField">
              <span>زمان تحویل تقریبی</span>
              <input
                maxLength={80}
                value={eta}
                onChange={(e) => setEta(e.target.value)}
                placeholder="مثلاً ۲ تا ۴ روز کاری"
              />
            </label>
            <label className="peField">
              <span>محدودیت استان یا شهر (اختیاری)</span>
              <input
                maxLength={300}
                value={cities}
                onChange={(e) => setCities(e.target.value)}
                placeholder="خالی = سراسر کشور (مثلاً تهران، البرز)"
              />
            </label>
            <label className="peField">
              <span>سقف ارسال رایگان اختصاصی (اختیاری)</span>
              <input
                type="number"
                min={1}
                dir="ltr"
                value={freeOver}
                onChange={(e) => setFreeOver(e.target.value)}
                placeholder="خالی = سقف عمومی فروشگاه"
              />
            </label>
            <label className="peField">
              <span>ترتیب نمایش (عدد کوچک‌تر ابتدا)</span>
              <input
                type="number"
                min={0}
                max={999}
                dir="ltr"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              />
            </label>
          </div>

          <div className="peGrid2">
            <label className="peCheckLine">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
              />
              <span>فعال و قابل انتخاب در صفحه تسویه حساب</span>
            </label>
            <label className="peCheckLine">
              <input
                type="checkbox"
                checked={freeEligible}
                onChange={(e) => setFreeEligible(e.target.checked)}
              />
              <span>مشمول ارسال رایگان بالای سقف خرید</span>
            </label>
          </div>

          <label className="peField">
            <span>توضیح کوتاه برای مشتری</span>
            <textarea
              rows={2}
              maxLength={300}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="مثلاً ارسال با کد رهگیری پستی به سراسر کشور"
            />
          </label>

          {formMsg && (
            <div className={formMsg.tone === "ok" ? "catSuccessInline" : "peErrBox"}>
              {formMsg.text}
            </div>
          )}

          <div className="peActionRow">
            <button type="submit" className="primary" disabled={busy}>
              {busy ? "در حال ذخیره…" : editing ? "ذخیره تغییرات" : "افزودن روش ارسال"}
            </button>
            <button type="button" className="outline" onClick={closeForm}>
              انصراف
            </button>
          </div>
        </form>
      )}

      <div className="catToolbar">
        <strong style={{ fontSize: 15, color: "#0f172a" }}>
          روش‌های ارسال ثبت‌شده ({fa(methods.length)})
        </strong>
        <button type="button" className="primary" onClick={openNew}>
          <Plus size={16} /> روش ارسال جدید
        </button>
      </div>

      <div className="stShipGrid">
        {methods.map((m) => (
          <article key={m.id} className="peCard stShipCard">
            <div className="stShipHead">
              <div>
                <h3>{m.id}</h3>
                <span className={m.active ? "catPill ok" : "catPill muted"}>
                  {m.active ? "فعال" : "غیرفعال"}
                </span>
              </div>
              <strong className="stShipFee">{m.fee ? money(m.fee) : "رایگان"}</strong>
            </div>

            {m.description && <p className="stShipDesc">{m.description}</p>}

            <div className="cmMetaRow">
              <span className="cmMetaTag">{m.eta || "بدون زمان تحویل"}</span>
              <span className="cmMetaTag">
                {m.cities ? `محدود به ${m.cities}` : "سراسر کشور"}
              </span>
              <span className="cmMetaTag">
                {m.freeEligible
                  ? m.freeOver
                    ? `رایگان بالای ${money(m.freeOver)}`
                    : "مشمول ارسال رایگان"
                  : "بدون ارسال رایگان"}
              </span>
              <span className="cmMetaTag">{fa(m.ordersCount)} سفارش</span>
            </div>

            <div className="cmMediaFoot">
              <button
                type="button"
                className="outline opsTinyBtn"
                onClick={() => openEdit(m)}
              >
                <Pencil size={14} /> ویرایش
              </button>
              <button
                type="button"
                className="outline opsTinyBtn"
                onClick={() => toggleActive(m)}
              >
                {m.active ? "غیرفعال کردن" : "فعال کردن"}
              </button>
              <button
                type="button"
                className="peRowDel"
                title="حذف روش ارسال"
                aria-label="حذف روش ارسال"
                onClick={() => dropMethod(m)}
              >
                <Trash2 size={15} />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

/* =========================== 3. MANAGERS & ROLES (tab=12) =========================== */
export type ManagerItem = {
  id: string;
  login: string;
  role: string;
};

const roleInfo: Record<
  string,
  { title: string; badge: "ok" | "warn" | "muted"; desc: string }
> = {
  SUPER_ADMIN: {
    title: "مدیر ارشد (SUPER_ADMIN)",
    badge: "warn",
    desc: "دسترسی کامل به کل فروشگاه + درگاه پرداخت، پیامک، ایمیل و مدیریت دسترسی‌ها",
  },
  ADMIN: {
    title: "مدیر فروشگاه (ADMIN)",
    badge: "ok",
    desc: "مدیریت محصولات، سفارش‌ها، مشتریان، محتوا، تخفیف‌ها و گزارش‌ها (بدون دسترسی به کلید درگاه و مدیران)",
  },
  SUPPORT: {
    title: "پشتیبان (SUPPORT)",
    badge: "muted",
    desc: "دسترسی محدود به داشبورد، سفارش‌ها، نظرات و تیکت‌های پشتیبانی",
  },
};

export function ManagersHub({
  managers,
  currentLogin,
}: {
  managers: ManagerItem[];
  currentLogin: string;
}) {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"SUPPORT" | "ADMIN" | "SUPER_ADMIN">("ADMIN");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  function generatePassword() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*";
    const arr = new Uint32Array(18);
    crypto.getRandomValues(arr);
    const pwd = Array.from(arr, (n) => chars[n % chars.length]).join("");
    setPassword(pwd);
    setCopied(false);
  }

  async function copyPassword() {
    if (!password) return;
    await navigator.clipboard.writeText(password).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function saveManager(e: React.FormEvent) {
    e.preventDefault();
    if (!login.trim()) {
      setMsg({ tone: "err", text: "نام کاربری را وارد کنید." });
      return;
    }
    if (login.trim() === currentLogin) {
      setMsg({ tone: "err", text: "نمی‌توانید نقش یا رمز حساب فعلی خودتان را از اینجا تغییر دهید." });
      return;
    }
    if (password.length < 14) {
      setMsg({ tone: "err", text: "رمز عبور باید حداقل ۱۴ کاراکتر باشد." });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      await send(
        "manager",
        { id: login.trim(), password, role },
        true,
      );
      location.replace("/admin?tab=12");
    } catch (ex) {
      setMsg({
        tone: "err",
        text: ex instanceof Error ? ex.message : "ثبت یا ویرایش مدیر انجام نشد.",
      });
      setBusy(false);
    }
  }

  const pwdLen = password.length;
  const pwdReady = pwdLen >= 14;

  return (
    <div className="catHub">
      <div className="stRoleGrid">
        {(["SUPER_ADMIN", "ADMIN", "SUPPORT"] as const).map((r) => {
          const info = roleInfo[r];
          const count = managers.filter((m) => m.role === r).length;
          return (
            <div key={r} className="peCard stRoleCard">
              <div className="stCardHead">
                <span className={`catPill ${info.badge}`}>{info.title}</span>
                <strong>{fa(count)} نفر</strong>
              </div>
              <p>{info.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="catTwoCol">
        <form className="peCard" onSubmit={saveManager} autoComplete="off">
          <div className="peCardHead">
            <div>
              <h2>
                <UserPlus size={18} style={{ verticalAlign: "middle", marginInlineEnd: 6 }} />
                افزودن یا ویرایش مدیر
              </h2>
              <p>اگر نام کاربری از قبل وجود داشته باشد، نقش و رمز آن به‌روزرسانی و نشست‌های قبلی او خارج می‌شود.</p>
            </div>
          </div>

          <label className="peField">
            <span>
              نام کاربری <b className="peReq">*</b>
            </span>
            <input
              dir="ltr"
              required
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              placeholder="مثلاً sara-admin"
            />
          </label>

          <label className="peField">
            <span>
              سطح دسترسی (نقش) <b className="peReq">*</b>
            </span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as typeof role)}
            >
              <option value="SUPPORT">پشتیبان (SUPPORT)</option>
              <option value="ADMIN">مدیر فروشگاه (ADMIN)</option>
              <option value="SUPER_ADMIN">مدیر ارشد (SUPER_ADMIN)</option>
            </select>
          </label>

          <div className="peField">
            <span>
              رمز عبور جدید (حداقل ۱۴ کاراکتر) <b className="peReq">*</b>
            </span>
            <div className="stPwdRow">
              <input
                dir="ltr"
                type="text"
                required
                minLength={14}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="حداقل ۱۴ حرف ترکیبی…"
              />
              <button
                type="button"
                className="outline opsTinyBtn"
                onClick={generatePassword}
                title="تولید رمز امن تصادفی"
              >
                <KeyRound size={14} /> تولید رمز
              </button>
              {password && (
                <button
                  type="button"
                  className="outline opsTinyBtn"
                  onClick={copyPassword}
                  title="کپی رمز"
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                </button>
              )}
            </div>
            <div className="stPwdMeter">
              <div
                className={pwdReady ? "stPwdFill ok" : "stPwdFill"}
                style={{ width: `${Math.min(100, Math.round((pwdLen / 14) * 100))}%` }}
              />
            </div>
            <small className="peHint">
              {pwdReady
                ? `طول رمز مناسب است (${fa(pwdLen)} کاراکتر)`
                : `${fa(pwdLen)} از ۱۴ کاراکتر الزامی`}
            </small>
          </div>

          {msg && (
            <div className={msg.tone === "ok" ? "catSuccessInline" : "peErrBox"}>
              {msg.text}
            </div>
          )}

          <button type="submit" className="primary" disabled={busy}>
            {busy ? "در حال ذخیره…" : "ذخیره دسترسی مدیر"}
          </button>
        </form>

        <section className="peCard">
          <div className="peCardHead">
            <div>
              <h2>
                <Users size={18} style={{ verticalAlign: "middle", marginInlineEnd: 6 }} />
                فهرست مدیران و پشتیبان‌ها ({fa(managers.length)})
              </h2>
              <p>برای تغییر رمز یا سطح دسترسی هر همکار روی دکمه ویرایش بزنید.</p>
            </div>
          </div>

          <div className="stManagerList">
            {managers.map((m) => {
              const info = roleInfo[m.role] || {
                title: m.role,
                badge: "muted" as const,
                desc: "",
              };
              const isSelf = m.login === currentLogin;
              return (
                <div key={m.id} className="stManagerRow">
                  <div className="grCellUser">
                    <span className="grMiniAv">{m.login.slice(0, 1).toUpperCase()}</span>
                    <div>
                      <strong style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <bdi>{m.login}</bdi>
                        {isSelf && <span className="catPill ok">حساب فعلی شما</span>}
                      </strong>
                      <small style={{ display: "block", color: "#64748b", fontSize: 12 }}>
                        {info.title}
                      </small>
                    </div>
                  </div>
                  <div className="peActionRow">
                    <span className={`catPill ${info.badge}`}>{m.role}</span>
                    {!isSelf && (
                      <button
                        type="button"
                        className="outline opsTinyBtn"
                        onClick={() => {
                          setLogin(m.login);
                          setRole(
                            (["SUPPORT", "ADMIN", "SUPER_ADMIN"].includes(m.role)
                              ? m.role
                              : "ADMIN") as typeof role,
                          );
                          setPassword("");
                          setMsg(null);
                        }}
                      >
                        <Pencil size={14} /> تغییر رمز / نقش
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
