"use client";
import { useState } from "react";
import { type Row } from "../../showcase";
import Form from "./form";
type Card = {
  id: string;
  title: string;
  kind: string;
  image: string;
  link: string;
  active: boolean;
  starts: Date | null;
  ends: Date | null;
  codes: string;
};
export default function Showcase({
  initial,
  cards,
  now,
}: {
  initial: Row[];
  cards: Card[];
  now: number;
}) {
  const [rows, set] = useState(initial);
  const banners = cards.filter((c) => c.kind === "banner");
  const patch = (i: number, p: Partial<Row>) =>
    set(rows.map((r, j) => (i === j ? { ...r, ...p } : r)));
  function move(i: number, n: number) {
    const a = [...rows];
    a.splice(i + n, 0, ...a.splice(i, 1));
    set(a);
  }
  function status(c: Card) {
    return !c.active
      ? "پیش‌نویس"
      : c.ends && +new Date(c.ends) <= now
        ? "پایان یافته"
        : c.starts && +new Date(c.starts) > now
          ? "زمان‌بندی شده"
          : "فعال";
  }
  return (
    <div className="stageHome">
      <div className="toolLine">
        <a className="primary" href="?tab=14&new=1">
          ＋ ساخت کالکشن
        </a>
        <a href="?tab=13&new=1">＋ بنر جدید</a>
        <a href="?tab=16&new=1">＋ کمپین تخفیف</a>
        <a target="_blank" href="/">
          نمایش فروشگاه ↗
        </a>
      </div>
      <h2>بنرهای بالای صفحه</h2>
      <div className="slideCards">
        {banners.map((c) => {
          const target = cards.find((x) => c.link === "/collection/" + x.id);
          return (
            <article key={c.id} className="pcard">
              <img src={c.image} alt="" />
              <b>
                {c.title} · {status(c)}
              </b>
              <a href={"?tab=13&focus=" + c.id}>ویرایش بنر و مقصد ←</a>
              {target && (
                <a href={"?tab=14&focus=" + target.id}>
                  ویرایش کالکشن «{target.title}» ←
                </a>
              )}
              {status(c) === "فعال" &&
              (!target || status(target) === "فعال") ? (
                <a href={c.link} target="_blank">
                  مشاهده مقصد ↗
                </a>
              ) : (
                <small>بنر یا مقصد آن منتشر نیست</small>
              )}
            </article>
          );
        })}
      </div>
      <h2>چیدمان ردیف‌های زیر محصولات</h2>
      <p>
        با فلش‌ها جای ردیف‌ها را تغییر دهید و در پایان ذخیره کنید. ردیف خالی یا
        منتشرنشده نمایش داده نمی‌شود. برای تغییر عنوان مجموعه از ویرایش آن
        استفاده کنید.
      </p>
      <Form op="showcase" label="ذخیره چیدمان ویترین">
        <input type="hidden" name="rows" value={JSON.stringify(rows)} />
        {rows.map((r, i) => {
          const c = cards.find((x) => x.id === r.key);
          return (
            <article className="stageRow" key={r.key}>
              <div>
                <b>
                  {(i + 1).toLocaleString("fa-IR")} · {r.title}
                </b>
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
                  disabled={i === rows.length - 1}
                  onClick={() => move(i, 1)}
                >
                  ↓
                </button>
              </div>
              {c ? (
                <div>
                  <small>
                    {status(c)} ·{" "}
                    {c.codes
                      ? c.codes.split(" ").length.toLocaleString("fa-IR") +
                        " محصول"
                      : "همه محصولات"}
                  </small>
                  <a
                    href={
                      "?tab=" +
                      (c.kind === "collection" ? 14 : 16) +
                      "&focus=" +
                      c.id
                    }
                  >
                    ویرایش مجموعه
                  </a>
                  {status(c) === "فعال" && (
                    <a href={"/collection/" + c.id} target="_blank">
                      مشاهده ↗
                    </a>
                  )}
                </div>
              ) : (
                <label>
                  عنوان ردیف
                  <input
                    required
                    maxLength={90}
                    value={r.title}
                    onChange={(e) => patch(i, { title: e.target.value })}
                  />
                </label>
              )}
              <div>
                <label>
                  <input
                    type="checkbox"
                    checked={r.visible}
                    onChange={(e) => patch(i, { visible: e.target.checked })}
                  />{" "}
                  صفحه اصلی
                </label>
                {c?.kind === "collection" && (
                  <label>
                    <input
                      type="checkbox"
                      checked={r.menu}
                      onChange={(e) => patch(i, { menu: e.target.checked })}
                    />{" "}
                    منوی فروشگاه
                  </label>
                )}
                {c && (
                  <label>
                    <input
                      type="checkbox"
                      checked={r.cover}
                      onChange={(e) => patch(i, { cover: e.target.checked })}
                    />{" "}
                    تصویر بالای ردیف
                  </label>
                )}
              </div>
              <div>
                <label>
                  تعداد کالا
                  <input
                    type="number"
                    min="1"
                    max="32"
                    required
                    value={r.limit || ""}
                    onChange={(e) => patch(i, { limit: +e.target.value })}
                  />
                </label>
                {(c || ["پرفروش", "تخفیف"].includes(r.key)) && (
                  <label>
                    متن لینک
                    <input
                      required
                      maxLength={48}
                      value={r.cta}
                      onChange={(e) => patch(i, { cta: e.target.value })}
                    />
                  </label>
                )}
              </div>
            </article>
          );
        })}
      </Form>
    </div>
  );
}
