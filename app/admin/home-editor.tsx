"use client";
import { useState } from "react";
import {
  base,
  homepage,
  Home,
  groups,
  labels,
  Entry,
  sorts,
  pictures,
  destination,
  imagePath,
} from "../../homepage";
import { send } from "../action";
export default function HomeEditor({
  settings,
  options,
}: {
  settings: Record<string, string>;
  options: Entry[];
}) {
  const [h, set] = useState(() => homepage(settings)),
    [busy, lock] = useState(false),
    [status, tell] = useState(""),
    [previous, saved] = useState(settings.homepage || "");
  const choices = [
    { title: "فروشگاه", value: "/shop" },
    { title: "تخفیف‌ها", value: "/shop?sale=1" },
    { title: "پرفروش‌ها", value: "/shop?sort=best" },
    ...base.left,
    ...base.right,
    ...options,
  ];
  function change(key: string, v: unknown) {
    set((old) => ({ ...old, [key]: v }));
    tell("تغییرات ذخیره نشده");
  }
  function photo(src: string, update: (src: string) => void, optional = false) {
    return (
      <div className="homePic">
        {src && <img alt="پیش‌نمایش" src={src} />}
        <input
          dir="ltr"
          placeholder="نشانی تصویر یا بارگذاری"
          required={!optional}
          value={src}
          onChange={(e) => update(e.target.value)}
        />
        <input
          type="file"
          accept="image/*"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            lock(true);
            try {
              const r = await fetch("/api/admin/image", {
                method: "POST",
                body: f,
              });
              if (!r.ok) throw Error();
              update((await r.json()).url);
            } catch {
              tell("بارگذاری تصویر انجام نشد");
            } finally {
              lock(false);
            }
          }}
        />
      </div>
    );
  }
  function field(key: string) {
    const v = h[key as keyof Home],
      name = labels[key],
      color = ["stripColor", "stripText", "footColor", "footText"].includes(
        key,
      );
    if (Array.isArray(v)) {
      const blocks = key === "blocks",
        faq = key === "questions",
        circles = key === "circles";
      function move(i: number, delta: number) {
        const a = (v as Entry[]).slice();
        a.splice(i + delta, 0, ...a.splice(i, 1));
        change(key, a);
      }
      return (
        <section className="homeList" key={key}>
          <b>{name}</b>
          {v.map((r, i) => {
            const patch = (p: Partial<Entry>) =>
              change(
                key,
                v.map((row, j) => (i === j ? { ...row, ...p } : row)),
              );
            return (
              <article key={i}>
                <div>
                  <label>
                    <input
                      type="checkbox"
                      checked={r.enabled !== false}
                      onChange={(e) => patch({ enabled: e.target.checked })}
                    />
                    {blocks ? r.title : "فعال"}
                  </label>
                  <button
                    type="button"
                    aria-label="بالاتر"
                    disabled={!i}
                    onClick={() => move(i, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label="پایین‌تر"
                    disabled={i === v.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    ↓
                  </button>
                  {!blocks && (
                    <button
                      type="button"
                      onClick={() =>
                        change(
                          key,
                          v.filter((_, j) => i !== j),
                        )
                      }
                    >
                      حذف
                    </button>
                  )}
                </div>
                {!blocks && (
                  <>
                    <input
                      aria-label="عنوان"
                      placeholder={faq ? "سؤال" : "عنوان"}
                      required
                      maxLength={140}
                      value={r.title}
                      onChange={(e) => patch({ title: e.target.value })}
                    />
                    {faq ? (
                      <textarea
                        required
                        placeholder="پاسخ"
                        maxLength={1200}
                        value={r.value}
                        onChange={(e) => patch({ value: e.target.value })}
                      />
                    ) : (
                      <>
                        <select
                          aria-label="انتخاب مقصد"
                          value=""
                          onChange={(e) => {
                            const x = choices[+e.target.value];
                            patch({
                              value: x.value,
                              title: r.title || x.title,
                              ...(circles && x.image ? { image: x.image } : {}),
                            });
                          }}
                        >
                          <option value="" disabled>
                            انتخاب مقصد از فروشگاه
                          </option>
                          {choices.map((x, j) => (
                            <option key={j} value={j}>
                              {x.title}
                            </option>
                          ))}
                        </select>
                        <input
                          required
                          dir="ltr"
                          aria-label="نشانی لینک"
                          placeholder="/shop یا https://"
                          maxLength={1200}
                          value={r.value}
                          onChange={(e) => patch({ value: e.target.value })}
                        />
                      </>
                    )}
                    {circles &&
                      photo(r.image || "", (image) => patch({ image }))}
                    {key === "benefits" && (
                      <select
                        value={r.icon || "truck"}
                        onChange={(e) => patch({ icon: e.target.value })}
                      >
                        {Object.entries({
                          truck: "ارسال",
                          size: "اندازه",
                          return: "بازگشت",
                          heart: "قلب",
                          bag: "کیف خرید",
                        }).map(([k, t]) => (
                          <option key={k} value={k}>
                            {t}
                          </option>
                        ))}
                      </select>
                    )}
                  </>
                )}
              </article>
            );
          })}
          {!blocks && (
            <button
              type="button"
              className="outline"
              disabled={v.length >= 60}
              onClick={() => change(key, [...v, { title: "", value: "" }])}
            >
              ＋ افزودن مورد
            </button>
          )}
        </section>
      );
    }
    if (typeof v === "boolean")
      return (
        <label key={key} className="homeCheck">
          <input
            name={key}
            type="checkbox"
            checked={v}
            onChange={(e) => change(key, e.target.checked)}
          />
          {name}
        </label>
      );
    if (pictures.includes(key))
      return (
        <section key={key}>
          {name}
          {photo(String(v), (x) => change(key, x), key === "mobileLogo")}
        </section>
      );
    const values =
      key === "columns" ? ["2", "3", "4"] : key === "sort" ? sorts : null;
    return (
      <label key={key}>
        {name}
        {values ? (
          <select
            name={key}
            value={v}
            onChange={(e) =>
              change(key, key === "columns" ? +e.target.value : e.target.value)
            }
          >
            {values.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        ) : (
          <input
            name={key}
            value={v}
            type={
              typeof v === "number"
                ? "number"
                : color
                  ? "color"
                  : key === "email"
                    ? "email"
                    : "text"
            }
            min={0}
            max={60}
            maxLength={key.startsWith("dock") ? 14 : 600}
            onChange={(e) =>
              change(
                key,
                typeof v === "number" ? +e.target.value : e.target.value,
              )
            }
          />
        )}
      </label>
    );
  }
  return (
    <div className="homeEditor">
      <div className="toolLine">
        {[
          [33, "ویترین و کالکشن‌ها"],
          [13, "بنرها"],
          [4, "دسته‌ها"],
          [3, "محصولات"],
          [31, "پوسته"],
          [8, "متن نوار، نشانی و صفحات"],
        ].map(([n, t]) => (
          <a key={n} target="_blank" href={"?tab=" + n}>
            {t} ↗
          </a>
        ))}
      </div>
      <form
        onInvalid={(e) => {
          const el = e.target as HTMLInputElement;
          el.closest("details")?.setAttribute("open", "");
        }}
        onSubmit={async (e) => {
          e.preventDefault();
          for (const [key, value] of Object.entries(h)) {
            if (
              Array.isArray(value) &&
              key !== "blocks" &&
              key !== "questions" &&
              value.some(
                (x) =>
                  !destination.test(x.value) ||
                  (key === "circles" && !imagePath.test(x.image || "")),
              )
            )
              return tell("نشانی لینک یا تصویر را بررسی کنید · " + labels[key]);
            if (
              pictures.includes(key) &&
              value &&
              !imagePath.test(String(value))
            )
              return tell("تصویر نامعتبر · " + labels[key]);
          }
          if (h.interval === 1)
            return tell("زمان تغییر بنر حداقل دو ثانیه است");
          if (
            (h.stripHref && !destination.test(h.stripHref)) ||
            (h.instagram && !h.instagram.startsWith("https://"))
          )
            return tell("لینک نوار یا اینستاگرام را بررسی کنید");
          lock(true);
          try {
            const result = await send(
              "homepage",
              { value: JSON.stringify(h), previous },
              true,
            );
            saved(result.value);
            set(JSON.parse(result.value));
            tell("ذخیره شد");
          } catch {
            tell("ذخیره انجام نشد");
          } finally {
            lock(false);
          }
        }}
      >
        <fieldset disabled={busy}>
          {groups.map(([title, ...keys], i) => (
            <details key={title} open={i === 0}>
              <summary>
                {(i + 1).toLocaleString("fa-IR")} · {title}
              </summary>
              <div className="homeFields">{keys.map(field)}</div>
            </details>
          ))}
        </fieldset>
        <div className="homeSave">
          <button disabled={busy} className="primary">
            {busy ? "لطفاً صبر کنید" : "ذخیره صفحه اصلی"}
          </button>
          <a href="/" target="_blank">
            مشاهده سایت ↗
          </a>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (
                confirm(
                  "تنظیمات این فرم به حالت اولیه برگردد؟ برای انتشار باید ذخیره کنید.",
                )
              ) {
                set(homepage({ eta: settings.eta }));
                tell("تغییرات ذخیره نشده");
              }
            }}
          >
            پیش‌فرض
          </button>
          <small role="status">{status}</small>
        </div>
      </form>
    </div>
  );
}
