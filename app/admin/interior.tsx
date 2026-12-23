import { db } from "../../lib";
import { pages, defaults, names, prefs } from "../../interior";
import { sorts } from "../../homepage";
import Form from "./form";
import { Upload, Picker } from "./controls";
export default async function Interior({
  kind,
  focus,
}: {
  kind: string;
  focus?: string;
}) {
  const page = Object.hasOwn(pages, kind) ? kind : "product";
  const goods =
    page === "product"
      ? await db.product.findMany({
          include: { images: true },
          orderBy: { name: "asc" },
        })
      : [];
  const records =
    page === "category"
      ? await db.category.findMany()
      : page === "collection"
        ? (
            await db.content.findMany({
              where: { kind: { in: ["collection", "campaign"] } },
            })
          ).map((c) => ({ id: c.id, name: c.title }))
        : goods;
  const selected = records.find((x) => x.id === focus);
  const root = "inside." + page,
    id = root + (selected ? "." + selected.id : "");
  const rows = await db.setting.findMany({ where: { id: { in: [root, id] } } }),
    s = Object.fromEntries(rows.map((x) => [x.id, x.value]));
  const values = prefs(s, page, selected?.id);
  const url =
    "/" +
    page +
    (selected
      ? "/" + (goods.find((p) => p.id === selected.id)?.slug || selected.id)
      : "");

  const all = Object.keys(defaults(page));
  const groups = [
    ["معرفی، تصویر و سئو", "seo"],
    ["چیدمان و فیلترها", "heading"],
    ["گالری و خرید", "zoom"],
    ["مشخصات و خدمات", "share"],
    ["دیدگاه و پرسش", "reviews"],
    ["ست و پیشنهادها", "outfit"],
    ["متن‌های صفحه", Object.keys(defaults(page))[12]],
  ]
    .filter(
      ([_, k], i, a) =>
        k && all.includes(k) && a.findIndex((x) => x[1] === k) === i,
    )
    .sort((a, b) => all.indexOf(a[1]) - all.indexOf(b[1]));
  return (
    <div className="interiorEditor">
      <div className="toolLine">
        {Object.entries(pages).map(([k, t]) => (
          <a
            key={k}
            className={k === page ? "primary" : "outline"}
            href={"?tab=35&stage=" + k}
          >
            {t}
          </a>
        ))}
      </div>
      <form className="filtersPro">
        <input type="hidden" name="tab" value="35" />
        <input type="hidden" name="stage" value={page} />
        {records.length > 0 && (
          <>
            <select name="focus" defaultValue={selected?.id || ""}>
              <option value="">تنظیمات عمومی {pages[page]}</option>
              {records.map((x) => (
                <option value={x.id} key={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
            <button>باز کردن</button>
          </>
        )}
        {(selected || !records.length) && (
          <a target="_blank" href={url}>
            نمایش صفحه ↗
          </a>
        )}
      </form>
      <h2>{selected?.name || "تنظیمات عمومی " + pages[page]}</h2>
      <p>
        {selected
          ? "فقط تفاوت‌ها با تنظیم عمومی ذخیره می‌شوند. برای بازگشت به تنظیمات عمومی، تنظیم اختصاصی را حذف کنید."
          : "تغییرات در همه صفحات این بخش به‌جز گزینه‌هایی که جداگانه تنظیم شده‌اند اعمال می‌شود."}
      </p>
      <div className="toolLine">
        {[
          [3, "کالا و سایزبندی"],
          [4, "دسته‌ها"],
          [14, "کالکشن‌ها"],
          [16, "کمپین‌ها"],
          [15, "مجله"],
          [8, "متن صفحات"],
          [34, "کارت‌ها و پوسته"],
        ].map(([n, t]) => (
          <a key={n} target="_blank" href={"?tab=" + n}>
            {t} ↗
          </a>
        ))}
      </div>
      <Form op="interior" label="ذخیره تنظیمات صفحه">
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="previous" value={s[id] || ""} />
        <input type="hidden" name="parent" value={s[root] || ""} />
        {groups.map(([title, first], i) => (
          <details key={first} open={!i || first === "zoom"}>
            <summary>{title}</summary>
            <div className="homeFields">
              {all
                .slice(
                  all.indexOf(first),
                  groups[i + 1] ? all.indexOf(groups[i + 1][1]) : undefined,
                )
                .map((k) => {
                  const val = values[k],
                    label = names[k];
                  if (["outfitIds", "similarIds"].includes(k))
                    return (
                      <section className="homeList" key={k}>
                        <b>{label} · خالی برای انتخاب خودکار</b>
                        <Picker
                          field={k}
                          codes={String(val)}
                          items={goods
                            .filter((x) => x.id !== selected?.id)
                            .map((x) => ({
                              name: x.name,
                              slug: x.id,
                              image: x.images[0]?.url || "",
                            }))}
                        />
                      </section>
                    );
                  if (typeof val === "boolean")
                    return (
                      <label className="homeCheck" key={k}>
                        <input type="checkbox" name={k} defaultChecked={val} />
                        {label}
                      </label>
                    );
                  if (k === "sort")
                    return (
                      <label key={k}>
                        {label}
                        <select name={k} defaultValue={val}>
                          {[
                            ...(page === "collection" ? ["ترتیب مجموعه"] : []),
                            ...sorts,
                          ].map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                      </label>
                    );
                  return (
                    <label key={k}>
                      {label}
                      {[
                        "intro",
                        "after",
                        "description",
                        "tip",
                        "steps",
                        "questions",
                        "returnHelp",
                      ].includes(k) ? (
                        <textarea rows={4} name={k} defaultValue={val} />
                      ) : (
                        <input
                          type={typeof val === "number" ? "number" : "text"}
                          name={k}
                          defaultValue={val}
                          min={k === "columns" ? 2 : k === "limit" ? 1 : 0}
                          max={k === "columns" ? 4 : k === "limit" ? 12 : 60}
                        />
                      )}
                      {["image", "mobile"].includes(k) && <Upload field={k} />}
                    </label>
                  );
                })}
            </div>
          </details>
        ))}
      </Form>
      {s[id] && (
        <Form op="resetInterior" label="حذف">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="previous" value={s[id]} />
          <span>
            حذف تنظیمات {selected ? "اختصاصی" : "عمومی"} این صفحه و بازگشت به
            پیش‌فرض
          </span>
        </Form>
      )}
    </div>
  );
}
