"use client";
import { useState } from "react";
import { send } from "../action";
export function Picker({
  items,
  field = "codes",
  codes,
}: {
  items: { slug: string; name: string; image: string }[];
  codes: string;
  field?: string;
}) {
  const [selected, set] = useState(codes.split(/[,،\s]+/).filter(Boolean)),
    [term, search] = useState("");
  return (
    <section className="picker">
      <input name={field} type="hidden" value={selected.join(" ")} />
      <input
        placeholder="جستجوی کالا"
        value={term}
        onChange={(e) => search(e.target.value)}
      />
      <span>انتخاب‌شده {selected.length} · ترتیب نمایش</span>
      <ol className="pickOrder">
        {selected.map((slug, i) => (
          <li key={slug}>
            {items.find((x) => x.slug === slug)?.name || slug}
            <button
              type="button"
              aria-label="بالاتر"
              disabled={!i}
              onClick={() => {
                const a = [...selected];
                a.splice(i - 1, 0, ...a.splice(i, 1));
                set(a);
              }}
            >
              ↑
            </button>
            <button
              type="button"
              aria-label="پایین‌تر"
              disabled={i === selected.length - 1}
              onClick={() => {
                const a = [...selected];
                a.splice(i + 1, 0, ...a.splice(i, 1));
                set(a);
              }}
            >
              ↓
            </button>
            <button
              type="button"
              aria-label="حذف از مجموعه"
              onClick={() => set(selected.filter((x) => x !== slug))}
            >
              ×
            </button>
          </li>
        ))}
      </ol>
      <div>
        {items
          .filter((x) => (x.name + x.slug).includes(term))
          .map((x) => (
            <label key={x.slug}>
              <input
                type="checkbox"
                checked={selected.includes(x.slug)}
                onChange={(e) =>
                  set(
                    e.target.checked
                      ? [...selected, x.slug]
                      : selected.filter((v) => v !== x.slug),
                  )
                }
              />
              <img loading="lazy" src={x.image} alt="" />
              {x.name}
            </label>
          ))}
      </div>
    </section>
  );
}
export function Upload({ field }: { field: string }) {
  return (
    <input
      type="file"
      accept="image/*"
      onChange={async (e) => {
        const el = e.currentTarget,
          box = el.form?.elements.namedItem(field) as HTMLInputElement;
        const file = el.files?.[0];
        if (!file || !box) return;
        const r = await fetch("/api/admin/image", {
          method: "POST",
          body: file,
        });
        if (!r.ok) return alert("تصویر پذیرفته نشد");
        box.value = (await r.json()).url;
      }}
    />
  );
}
export function Sheet() {
  const [file, F] = useState<File>(),
    [message, M] = useState("");
  return (
    <section className="box">
      <h3>مدیریت گروهی کالاها</h3>
      <a href="/api/admin/sheet" className="outline">
        دریافت اکسل محصولات
      </a>
      <p>
        هر ردیف یک ترکیب رنگ و سایز است. برای کالای جدید کد لاتین یکتا و دسته
        موجود وارد کنید. قیمت و موجودی ردیف‌ها جایگزین می‌شود. ردیف‌های حذف‌شده
        از فایل در فروشگاه می‌مانند.
      </p>
      <input
        type="file"
        accept=".xlsx"
        onChange={(e) => F(e.target.files?.[0])}
      />
      <button
        disabled={!file}
        className="primary"
        onClick={async () => {
          if (
            !file ||
            !confirm("قیمت، مشخصات و موجودی ردیف‌های فایل به‌روز شود؟")
          )
            return;
          const r = await fetch("/api/admin/sheet", {
            method: "POST",
            body: file,
          });
          const data = await r.json();
          M(r.ok ? data.count + " ردیف ذخیره شد" : data.error);
        }}
      >
        ورود اکسل
      </button>
      <p role="status">{message}</p>
    </section>
  );
}
export function Bulk({ items }: { items: { id: string; name: string }[] }) {
  const [list, L] = useState<string[]>([]);
  return (
    <details>
      <summary>تغییر گروهی قیمت و موجودی</summary>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (
            !list.length ||
            !confirm("تغییرات روی کالاهای انتخابی اعمال شود؟")
          )
            return;
          await send(
            "bulk",
            { ids: list, ...Object.fromEntries(new FormData(e.currentTarget)) },
            true,
          );
          location.reload();
        }}
      >
        <label>
          درصد تغییر قیمت و قیمت ویژه
          <input
            name="delta"
            type="number"
            min="-95"
            max="300"
            defaultValue={0}
          />
        </label>
        <label>
          موجودی جدید هر سایز و رنگ (اختیاری)
          <input type="number" name="stock" min="0" />
        </label>
        {items.map((x) => (
          <label key={x.id}>
            <input
              type="checkbox"
              onChange={(e) =>
                L(
                  e.target.checked
                    ? [...list, x.id]
                    : list.filter((id) => id !== x.id),
                )
              }
            />
            {x.name}
          </label>
        ))}
        <button className="primary">اعمال روی {list.length} محصول</button>
      </form>
    </details>
  );
}
export function Sales({
  orders,
}: {
  orders: { date: string; total: number }[];
}) {
  const [period, set] = useState("day");
  const grouped: Record<string, number> = {};
  for (const x of orders) {
    const key = x.date
      .split("/")
      .slice(0, period === "day" ? 3 : period === "month" ? 2 : 1)
      .join("/");
    grouped[key] = (grouped[key] || 0) + x.total;
  }
  const max = Math.max(1, ...Object.values(grouped));
  return (
    <section className="box">
      <h2>مبلغ سفارش‌های پرداخت‌شده</h2>
      <select value={period} onChange={(e) => set(e.target.value)}>
        <option value="day">روزانه</option>
        <option value="month">ماهانه</option>
        <option value="year">سالانه</option>
      </select>
      {Object.entries(grouped)
        .sort(([a], [b]) => b.localeCompare(a))
        .map(([key, n]) => (
          <div key={key}>
            <bdi>{key}</bdi> • {n.toLocaleString("fa")} تومان
            <progress value={n} max={max} />
          </div>
        ))}
    </section>
  );
}
