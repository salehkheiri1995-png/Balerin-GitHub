"use client";
import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import { Scale, Ruler, ZoomIn, X } from "lucide-react";
import type { StoreData } from "../data";
import { money, fa } from "../money";
import { ShopImage } from "./shop-image";
type Product = StoreData["products"][number];
export function useCompare(products: Product[], copy: Record<string, string>) {
  const [ids, set] = useState<string[]>([]);
  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem("comparison") || "[]");
    set(saved.filter((id: string) => products.some((p) => p.id === id)));
  }, []);
  function save(next: string[]) {
    localStorage.setItem("comparison", JSON.stringify(next));
    set(next);
  }
  function button(id: string) {
    const on = ids.includes(id);
    return (
      <button
        type="button"
        className="compareToggle"
        aria-pressed={on}
        onClick={() => {
          if (!on && ids.length >= 4)
            return alert("حداکثر چهار محصول را می‌توانید مقایسه کنید");
          save(on ? ids.filter((x) => x !== id) : [...ids, id]);
        }}
      >
        <Scale />
        {on ? "حذف از مقایسه" : "مقایسه"}
      </button>
    );
  }
  const selected = ids
    .map((id) => products.find((p) => p.id === id)!)
    .filter(Boolean);
  const unique = (a: string[]) => [...new Set(a)].join("، ") || "ناموجود";
  const rows: Record<string, (p: Product) => React.ReactNode> = {
    قیمت: (p) => money(p.sale ?? p.price),
    تخفیف: (p) =>
      p.sale ? fa(Math.round(100 - (100 * p.sale) / p.price)) + "٪" : "—",
    برند: (p) => p.brand,
    "رنگ‌های موجود": (p) =>
      unique(p.variants.filter((v) => v.stock).map((v) => v.color)),
    "سایزهای موجود": (p) =>
      unique(p.variants.filter((v) => v.stock).map((v) => v.size)),
    موجودی: (p) => fa(p.variants.reduce((n, v) => n + v.stock, 0)),
    ویژگی‌ها: (p) => p.features,
    اندازه‌ها: (p) => <Chart p={p} size="" />,
  };
  return {
    button,
    count: ids.length,
    bar: ids.length > 0 && (
      <Link className="compareBar" href="/compare">
        <Scale />
        مقایسه محصولات ({fa(ids.length)})
      </Link>
    ),
    table: (
      <section>
        <div className="bar">
          <h1>{copy.pageTitle}</h1>
          <Link href="/" className="outline">
            {copy.addItem}
          </Link>
        </div>
        {ids.length < 2 && <p>{copy.compareHint}</p>}
        {!!ids.length && (
          <>
            <div className="scrollTable">
              <table>
                <thead>
                  <tr>
                    <th>محصول</th>
                    {selected.map((p) => (
                      <th key={p.id}>
                        <Link href={"/product/" + p.slug}>
                          <img
                            width="125"
                            src={p.images[0]?.url}
                            alt={p.name}
                          />
                          {p.name}
                        </Link>
                        {button(p.id)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(rows).map(([title, show]) => (
                    <tr key={title}>
                      <th>{title}</th>
                      {selected.map((p) => (
                        <td key={p.id}>{show(p)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button className="outline" onClick={() => save([])}>
              پاک کردن فهرست
            </button>
          </>
        )}
      </section>
    ),
  };
}
export function Chart({
  p,
  size,
  guide = "جدول سایزبندی",
  measure = "اندازه‌ها به سانتی‌متر",
  tip,
}: {
  p: Product;
  size: string;
  guide?: string;
  measure?: string;
  tip?: string;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const [head, ...rows] = p.sizeChart
    .split("\n")
    .map((line) => line.split(",").map((s) => s.trim()));
  return (
    <>
      <button className="guide" onClick={() => modal.current?.showModal()}>
        <Ruler />
        {guide}
      </button>
      <dialog ref={modal} className="measure">
        <button aria-label="بستن" onClick={() => modal.current?.close()}>
          <X />
        </button>
        <h2>{p.name}</h2>
        <p>
          {measure}{" "}
          {p.slug.startsWith("trial-") || p.slug.startsWith("balerin-")
            ? " • داده نمونه"
            : ""}
        </p>
        {rows.length ? (
          <div className="scrollTable">
            <table>
              <thead>
                <tr>
                  {head.map((h, i) => (
                    <th key={i}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i} className={row[0] === size ? "picked" : ""}>
                    {row.map((x, j) => (
                      <td key={j}>{x}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>
            جدول این مدل هنوز ثبت نشده است. برای اندازه دقیق با بوتیک تماس
            بگیرید.
          </p>
        )}
        {tip
          ? tip
          : p.category.name === "کفش"
            ? "طول پا را از پاشنه تا بلندترین انگشت اندازه بگیرید."
            : p.variants.some((v) => v.size === "S")
              ? "لباس مشابه را روی سطح صاف قرار دهید. برای محاسبه دور، عرض را دو برابر کنید."
              : ""}
      </dialog>
    </>
  );
}
export function Gallery({
  p,
  color,
  zoom = true,
}: {
  p: Product;
  color: string;
  zoom?: boolean;
}) {
  const touch = useRef(0),
    swiped = useRef(false);
  const tagged = p.images.filter((x) => x.color === color);
  const images = tagged.length
    ? [...tagged, ...p.images.filter((x) => !x.color)]
    : p.images.filter((x) => !x.color).length
      ? p.images.filter((x) => !x.color)
      : p.images;
  const [index, set] = useState(0),
    modal = useRef<HTMLDialogElement>(null);
  const i = index < images.length ? index : 0;
  const step = (by: number) =>
    set((n) => (n + by + images.length) % images.length);
  return (
    <>
      <button
        className="zoom"
        aria-label="بزرگنمایی تصویر"
        aria-disabled={!zoom}
        onTouchStart={(e) => {
          swiped.current = false;
          touch.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          const delta = e.changedTouches[0].clientX - touch.current;
          if (Math.abs(delta) > 40 && images.length > 1) {
            swiped.current = true;
            step(Math.sign(delta));
          }
        }}
        onClick={() => {
          if (zoom && !swiped.current) modal.current?.showModal();
          swiped.current = false;
        }}
      >
        <ShopImage
          className="hero"
          src={images[i]?.url}
          alt={p.name + " • " + color}
          width={800}
          height={1067}
          sizes="(max-width: 740px) 92vw, 48vw"
          quality={80}
          priority
        />
        {zoom && <ZoomIn />}
        <span className="slideCount">
          {fa(i + 1)} / {fa(images.length)}
        </span>
      </button>
      {images.length > 1 && (
        <button className="alternateView" aria-label="نمای بعدی محصول" onClick={()=>step(1)}>
            <ShopImage
              src={images[(i+1)%images.length].url}
              alt={color}
              width={400}
              height={533}
              sizes="(max-width: 740px) 1px, 24vw"
              quality={70}
            />
          </button>
        )}
        {images.length > 1 && (
          <div className="photoStrip">
          {images.map((x, n) => (
            <button
              type="button"
              key={x.id}
              aria-label={"نمای " + (n + 1)}
              aria-pressed={i === n}
              onClick={() => set(n)}
            >
              <ShopImage
                width={75}
                height={100}
                sizes="75px"
                quality={70}
                src={x.url}
                alt={color}
              />
            </button>
          ))}
        </div>
      )}
      <dialog
        className="lightbox"
        ref={modal}
        onClick={() => modal.current?.close()}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") step(1);
          if (e.key === "ArrowRight") step(-1);
        }}
      >
        <button aria-label="بستن تصویر">
          <X />
        </button>
        <img src={images[i]?.url} alt={p.name} />
        {images.length > 1 && (
          <div className="lightStep" onClick={(e) => e.stopPropagation()}>
            <button aria-label="عکس قبلی" onClick={() => step(-1)}>
              →
            </button>
            {fa(i + 1)} / {fa(images.length)}
            <button aria-label="عکس بعدی" onClick={() => step(1)}>
              ←
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
