"use client";
import { useState, useRef, useEffect } from "react";
import {
  design,
  structures,
  tones,
  variables,
  flags,
} from "../../theme-controls";
import { factory, looks } from "../../presets";
import { send } from "../action";
import type { Design } from "../../theme-controls";
import { ArrowUp, ArrowDown, Trash2, Plus } from "lucide-react";
export function Gallery({
  images,
  variants,
}: {
  images: { url: string; color: string }[];
  variants: { color: string; size: string; stock: number }[];
}) {
  const [photos, P] = useState(images),
    [rows, R] = useState(
      variants.length ? variants : [{ size: "", color: "", stock: 0 }],
    ),
    [url, U] = useState(""),
    [busy, B] = useState(false);
  function move(i: number, d: number) {
    const next = [...photos];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    P(next);
  }
  return (
    <section className="editorParts">
      <h3>گالری و رنگ‌بندی</h3>
      <small>
        اولین تصویر، عکس اصلی محصول است. رنگ عکس را مطابق نام رنگ تنوع وارد
        کنید. همه عکس‌ها (حتی با فرمت JPG/PNG یا لینک) به‌طور خودکار به WebP
        تبدیل می‌شوند.
      </small>
      <input
        type="hidden"
        name="images"
        value={photos.map((x) => x.url).join("\n")}
      />
      <input
        type="hidden"
        name="imageColors"
        value={photos.map((x) => x.color).join(",")}
      />
      {photos.map((x, i) => (
        <div className="photoLine" key={i}>
          <img src={x.url} alt="" />
          <input
            aria-label="رنگ عکس"
            value={x.color}
            placeholder="رنگ عکس"
            pattern="[^,]*"
            onChange={(e) =>
              P(
                photos.map((v, k) =>
                  i === k ? { ...v, color: e.target.value } : v,
                ),
              )
            }
          />
          <button
            type="button"
            aria-label="بالا"
            disabled={!i}
            onClick={() => move(i, -1)}
          >
            <ArrowUp />
          </button>
          <button
            type="button"
            aria-label="پایین"
            disabled={i === photos.length - 1}
            onClick={() => move(i, 1)}
          >
            <ArrowDown />
          </button>
          <button
            type="button"
            aria-label="حذف تصویر"
            onClick={() => P(photos.filter((_, k) => i !== k))}
          >
            <Trash2 />
          </button>
        </div>
      ))}
      <label>
        {busy ? "در حال آپلود…" : "بارگذاری عکس‌ها (تا ۱۲ عکس)"}
        <input
          type="file"
          multiple
          accept="image/*"
          disabled={busy}
          onChange={async (e) => {
            const files = Array.from(e.target.files || []);
            e.target.value = "";
            if (files.length + photos.length > 12)
              return alert("حداکثر ۱۲ تصویر مجاز است.");
            B(true);
            try {
              for (const f of files) {
                const res = await fetch("/api/admin/image", {
                  method: "POST",
                  body: f,
                });
                if (!res.ok) throw Error();
                const { url } = await res.json();
                P((prev) => [...prev, { url, color: "" }]);
              }
            } catch {
              alert("بارگذاری عکس ناموفق بود");
            } finally {
              B(false);
            }
          }}
        />
      </label>
      <div className="toolLine">
        <input
          dir="ltr"
          placeholder="https://…"
          value={url}
          onChange={(e) => U(e.target.value)}
        />
        <button
          disabled={busy || photos.length >= 12}
          type="button"
          onClick={async () => {
            const trimmed = url.trim();
            if (!/^(https:\/\/|\/[^/])/.test(trimmed)) return;
            if (trimmed.startsWith("https://")) {
              B(true);
              try {
                const res = await fetch("/api/admin/image", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ url: trimmed }),
                });
                if (!res.ok) throw Error();
                const { url: webpUrl } = await res.json();
                P((prev) => [...prev, { url: webpUrl, color: "" }]);
                U("");
              } catch {
                alert("دریافت یا تبدیل تصویر به WebP ناموفق بود");
              } finally {
                B(false);
              }
              return;
            }
            P([...photos, { url: trimmed, color: "" }]);
            U("");
          }}
        >
          افزودن از آدرس (تبدیل به WebP)
        </button>
      </div>
      <h3>جدول تنوع‌ها</h3>
      <input
        type="hidden"
        name="variants"
        value={rows.map((v) => [v.size, v.color, v.stock].join(",")).join("\n")}
      />
      {rows.map((v, i) => (
        <div className="variantLine" key={i}>
          {(["size", "color", "stock"] as const).map((k, j) => (
            <label key={k}>
              {["سایز", "رنگ", "موجودی"][j]}
              <input
                required
                pattern="[^,]+"
                type={k === "stock" ? "number" : "text"}
                min={0}
                value={v[k]}
                onChange={(e) =>
                  R(
                    rows.map((x, n) =>
                      n === i ? { ...x, [k]: e.target.value } : x,
                    ),
                  )
                }
              />
            </label>
          ))}
          <button
            type="button"
            aria-label="حذف ردیف"
            disabled={rows.length === 1}
            onClick={() => R(rows.filter((_, n) => n !== i))}
          >
            <Trash2 />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="outline"
        onClick={() =>
          R([...rows, { size: "", color: rows.at(-1)?.color || "", stock: 0 }])
        }
      >
        <Plus size={15} />
        افزودن تنوع
      </button>
      {busy && (
        <input
          required
          aria-label="انتظار برای بارگذاری"
          value=""
          readOnly={false}
          onChange={() => {}}
        />
      )}
    </section>
  );
}
export function Studio({
  library,
  example,
  value,
}: {
  library: Record<string, string>;
  example?: string;
  value: string;
}) {
  const [v, V] = useState(() => design(value)),
    [path, go] = useState("/"),
    [mobile, mode] = useState(false),
    [scale, resize] = useState(1);
  const [live, setLive] = useState(value),
    [sent, success] = useState("");
  const original = design(live);
  const [drafts, remember] = useState<Record<string, Design>>({}),
    [busy, lock] = useState(false),
    [error, tell] = useState("");
  function version(key: string): Design {
    const copy =
      key === v.preset
        ? v
        : drafts[key] ||
          (key === original.preset
            ? original
            : library[key]
              ? design(library[key])
              : factory(key, v));
    return { ...copy, brand: v.brand, tagline: v.tagline };
  }
  function choose(key: string) {
    remember({ ...drafts, [v.preset]: v });
    V(version(key));
    tell("");
  }
  async function publish(next: Design) {
    if (busy) return;
    if (
      !next.brand.trim() ||
      next.brand.length > 60 ||
      next.tagline.length > 130
    ) {
      tell("نام فروشگاه یا شعار را بررسی کنید.");
      return;
    }
    lock(true);
    try {
      const result = await send(
        "theme",
        {
          ...next,
          previous: live,
          tones: JSON.stringify(next.tones),
          structure: JSON.stringify(next.structure),
        },
        true,
      );
      const updated = design(result.value);
      remember({ ...drafts, [v.preset]: v, [updated.preset]: updated });
      setLive(result.value);
      V(updated);
      tell("");
      success("قالب " + looks[updated.preset].title + " منتشر شد");
      lock(false);
    } catch {
      tell(
        "انتشار انجام نشد. اگر تنظیمات در صفحه دیگری تغییر کرده، صفحه را تازه کنید.",
      );
      lock(false);
    }
  }
  const frame = useRef<HTMLIFrameElement>(null),
    box = useRef<HTMLDivElement>(null);
  const width = mobile ? 390 : 1280;
  useEffect(() => {
    const observer = new ResizeObserver(([e]) =>
      resize(Math.min(1, e.contentRect.width / width)),
    );
    if (box.current) observer.observe(box.current);
    return () => observer.disconnect();
  }, [width]);
  function preview() {
    const el = frame.current?.contentDocument?.body;
    if (!el) return;
    el.dataset.shop = "yes";
    el.dataset.cut = v.preset;
    el.dataset.skin = flags(v);
    Object.keys(tones).forEach((k) => el.style.removeProperty("--skin-" + k));
    for (const [k, x] of Object.entries(variables(v)))
      if (k === "fontFamily") el.style.fontFamily = x;
      else el.style.setProperty(k, x);
  }
  useEffect(preview, [v, mobile]);
  function bind(
    name: "brand" | "tagline" | "font" | "radius" | "layout" | "color",
  ) {
    return {
      name,
      value: v[name],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        V({ ...v, [name]: e.target.value }),
    };
  }
  return (
    <>
      <div className="templateLibrary">
        <div className="lookHead">
          <h2>قالب‌های فروشگاه</h2>
          <a href="/" target="_blank">
            مشاهده فروشگاه ↗
          </a>
        </div>
        <p>
          روی تصویر بزنید تا قالب را امتحان کنید. «انتشار» همان قالب را بلافاصله
          روی فروشگاه اعمال می‌کند. تغییرات منتشرشده برای هر قالب جدا می‌ماند.
        </p>
        {sent && <p role="status">{sent}</p>}
        <div className="lookGrid">
          {Object.entries(looks).map(([key, l]) => {
            const item = version(key),
              active = original.preset === key,
              chosen = key === v.preset;
            return (
              <article
                key={key}
                data-look={key}
                aria-current={chosen ? "true" : undefined}
              >
                <button
                  disabled={busy}
                  className="lookSelect"
                  type="button"
                  onClick={() => choose(key)}
                  aria-pressed={chosen}
                  aria-label={"پیش‌نمایش " + l.title}
                >
                  <span
                    className="lookPhoto"
                    style={{ background: item.tones.panel || l.panel }}
                  >
                    <img src={"/" + l.photo + ".webp"} alt="" />
                    <span style={{ color: item.tones.bannerInk || l.ink }}>
                      {l.title}
                      <i style={{ background: item.color }} />
                    </span>
                    {active && <small>فعال</small>}
                  </span>
                  <span className="lookTitle">
                    <b>{l.title}</b>
                    <span>
                      {[
                        item.color,
                        item.tones.bottom || l.base,
                        item.tones.paper || l.paper,
                      ].map((c, i) => (
                        <i key={i} style={{ background: c }} />
                      ))}
                    </span>
                  </span>
                  <span className="lookDesc">{l.subtitle}</span>
                </button>
                <div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => choose(key)}
                  >
                    {chosen ? "انتخاب شده" : "پیش‌نمایش"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => publish(item)}
                  >
                    انتشار
                  </button>
                </div>
              </article>
            );
          })}
        </div>
        {error && <p role="alert">{error}</p>}
      </div>
      <div className="designPro">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            publish(v);
          }}
        >
          <div className="lookHead">
            <h3>ویرایش {looks[v.preset].title}</h3>
            <button
              className="restoreLook"
              type="button"
              onClick={() => V(factory(v.preset, v))}
            >
              بازنشانی همین قالب
            </button>
          </div>
          <h3>هویت فروشگاه</h3>
          <label>
            نام فروشگاه
            <input required {...bind("brand")} />
          </label>
          <label>
            شعار
            <input {...bind("tagline")} />
          </label>
          <label>
            رنگ اصلی
            <input type="color" {...bind("color")} />
          </label>
          <div className="toolLine">
            {["#65243b", "#174843", "#33324c", "#935332", "#222222"].map(
              (c) => (
                <button
                  type="button"
                  key={c}
                  aria-label={c}
                  style={{
                    background: c,
                    width: 32,
                    height: 32,
                    borderRadius: 30,
                  }}
                  onClick={() => V({ ...v, color: c })}
                />
              ),
            )}
          </div>
          <label>
            قلم
            <select {...bind("font")}>
              <option value="Vazirmatn">وزیرمتن</option>
              <option>Tahoma</option>
              <option>Arial</option>
            </select>
          </label>
          <label>
            گردی کارت‌ها
            <select {...bind("radius")}>
              <option value="4">کم</option>
              <option value="14">متوسط</option>
              <option value="24">زیاد</option>
            </select>
          </label>
          <label>
            عرض فروشگاه
            <select {...bind("layout")}>
              <option value="classic">استاندارد</option>
              <option value="wide">عریض</option>
              <option value="compact">جمع‌وجور</option>
            </select>
          </label>
          <input type="hidden" name="tones" value={JSON.stringify(v.tones)} />
          <input
            type="hidden"
            name="structure"
            value={JSON.stringify(v.structure)}
          />
          <details open className="skinTools">
            <summary>رنگ بخش‌ها</summary>
            <p>
              تنظیمات این بخش روی رنگ‌های صفحه اصلی اولویت دارند. تغییر رنگ هر
              بخش مستقل است. با بازنشانی، رنگ پیش‌فرض آن بخش برمی‌گردد.
            </p>
            {Object.entries(tones).map(([k, t]) => (
              <div key={k}>
                <span>{t}</span>
                <input
                  aria-label={t}
                  type="color"
                  value={
                    v.tones[k] ||
                    ([
                      "paper",
                      "head",
                      "menu",
                      "tile",
                      "product",
                      "rail",
                      "dock",
                      "actionInk",
                      "topInk",
                    ].includes(k)
                      ? "#ffffff"
                      : v.color)
                  }
                  onChange={(e) =>
                    V({ ...v, tones: { ...v.tones, [k]: e.target.value } })
                  }
                />
                <button
                  type="button"
                  disabled={!v.tones[k]}
                  onClick={() => {
                    const next = { ...v.tones };
                    delete next[k];
                    V({ ...v, tones: next });
                  }}
                >
                  بازنشانی
                </button>
              </div>
            ))}
          </details>
          <details className="skinTools" open>
            <summary>چیدمان و فاصله‌ها</summary>
            {Object.entries(structures).map(([key, [t, ...opts]]) => (
              <label key={key}>
                {t}
                <select
                  data-part={key}
                  value={v.structure[key] || "0"}
                  onChange={(e) =>
                    V({
                      ...v,
                      structure: { ...v.structure, [key]: e.target.value },
                    })
                  }
                >
                  {opts.map((o, j) => (
                    <option key={j} value={j}>
                      {o}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </details>
          <div className="toolLine">
            <button
              type="button"
              onClick={() => {
                remember({});
                V(design(live));
                tell("");
                success("");
              }}
            >
              لغو تغییرات
            </button>
            <button
              type="button"
              onClick={() =>
                V({ ...design(""), brand: v.brand, tagline: v.tagline })
              }
            >
              پوسته پیش‌فرض
            </button>
          </div>
          <a href="?tab=35">چیدمان و تنظیمات صفحات داخلی ←</a>
          <a href="?tab=34">چیدمان بخش‌های خانه و تنظیمات محتوا ←</a>
          <button className="primary" disabled={busy}>
            {busy ? "در حال انتشار…" : "ذخیره و انتشار"}
          </button>
          {sent && <small role="status">{sent}</small>}
          {error && <small role="alert">{error}</small>}
        </form>
        <section
          className="skinPreview"
          style={{ fontFamily: v.font + ",sans-serif" }}
        >
          <h3>پیش‌نمایش زنده · {looks[v.preset].title}</h3>
          <div className="toolLine">
            <button
              type="button"
              aria-pressed={!mobile}
              onClick={() => mode(false)}
            >
              دسکتاپ
            </button>
            <button
              type="button"
              aria-pressed={mobile}
              onClick={() => mode(true)}
            >
              موبایل
            </button>
            <select
              aria-label="صفحه پیش‌نمایش"
              value={path}
              onChange={(e) => go(e.target.value)}
            >
              <option value="/">خانه</option>
              <option value="/shop">فروشگاه</option>
              {example && <option value={"/product/" + example}>محصول</option>}
            </select>
          </div>
          <div
            ref={box}
            className="liveFrame"
            style={{ height: mobile ? Math.min(660, 844 * scale) : 440 }}
          >
            <iframe
              ref={frame}
              title="پیش‌نمایش فروشگاه"
              src={path}
              onLoad={() => {
                preview();
                const doc = frame.current?.contentDocument;
                doc?.addEventListener(
                  "click",
                  (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  },
                  true,
                );
                doc?.addEventListener(
                  "submit",
                  (e) => e.preventDefault(),
                  true,
                );
              }}
              style={{
                width,
                maxWidth: "none",
                height: Math.ceil((mobile ? 660 : 440) / Math.max(0.12, scale)),
                transform: "scale(" + scale + ")",
                transformOrigin: "top center",
              }}
            />
          </div>
        </section>
      </div>
    </>
  );
}
