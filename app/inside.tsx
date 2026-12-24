"use client";
import Link from "next/link";
import { prefs, picks as selectedProducts } from "../interior";
import { homepage } from "../homepage";
import { inMenu } from "../showcase";
import type { StoreData as Data } from "../data";
import { useEffect, useState } from "react";
import { send } from "./action";
import { fa, money } from "../money";
import { ancestorsOf, descendantIds, flattenCategoryTree } from "../category-tree";
import { ShopImage, ShopPicture } from "./shop-image";
import { ChevronLeft, Columns3, Grid2X2, Grid3X3, Search } from "lucide-react";
type P = Data["products"][number];
export function Mega({ d }: { d: Data }) {
  const [term, set] = useState("");
  const flat = flattenCategoryTree(d.categories);
  const roots = flat.filter((c) => c.depth === 0);
  return (
    <details
      className="mega"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget))
          e.currentTarget.open = false;
      }}
    >
      <summary>{homepage(d.settings).mega} ▾</summary>
      <section>
        <input
          placeholder="جستجو در دسته‌ها"
          value={term}
          onChange={(e) => set(e.target.value)}
        />
        <div>
          {roots
            .filter((root) => {
              if (!term.trim()) return true;
              const ids = descendantIds(d.categories, root.id);
              return d.categories.some(
                (x) => ids.has(x.id) && x.name.includes(term.trim()),
              );
            })
            .map((root) => {
              const ids = descendantIds(d.categories, root.id);
              const subItems = flat.filter(
                (x) =>
                  x.id !== root.id &&
                  ids.has(x.id) &&
                  (!term.trim() || x.name.includes(term.trim())),
              );
              return (
                <div key={root.id}>
                  <Link href={"/category/" + root.id}>
                    <b>{root.name}</b>
                  </Link>
                  {subItems.map((x) => (
                    <Link
                      key={x.id}
                      href={"/category/" + x.id}
                      style={
                        x.depth > 1
                          ? { paddingInlineStart: (x.depth - 1) * 12 }
                          : undefined
                      }
                    >
                      {x.depth > 1 ? "↳ " : ""}
                      {x.name}
                    </Link>
                  ))}
                </div>
              );
            })}
          <div>
            <Link href="/shop">{homepage(d.settings).all}</Link>
            {d.content
              .filter(
                (x) => x.kind === "collection" && inMenu(d.settings, x.id),
              )
              .map((c) => (
                <Link key={c.id} href={"/collection/" + c.id}>
                  {c.title}
                </Link>
              ))}
          </div>
        </div>
      </section>
    </details>
  );
}
export function Crumb({ d }: { d: Data }) {
  const labels: Record<string, string> = {
    shop: "فروشگاه",
    favorites: "علاقه‌مندی‌ها",
    blog: "مجله",
    cart: "سبد خرید",
    checkout: "تسویه حساب",
    about: "درباره ما",
    contact: "تماس با ما",
    tracking: "پیگیری سفارش",
    compare: "مقایسه",
    returns: "مرجوعی",
    account: "حساب کاربری",
    privacy: "حریم خصوصی",
    terms: "شرایط خرید",
    guide: "راهنمای خرید",
    shipping: "روش ارسال",
    faq: "سؤالات متداول",
    social: "شبکه‌های اجتماعی",
    pay: "پرداخت",
  };
  const cat = d.categories.find((x) => x.id === d.route),
    ancestors = cat ? ancestorsOf(d.categories, cat.id).slice(0, -1) : [],
    item = d.content.find((x) => x.id === d.route);
  if (d.page === "product" || (!d.page && !d.query.q)) return null;
  return (
    <div className="trail">
      <Link href="/">خانه</Link>
      <ChevronLeft />
      {(cat || d.page === "collection") && (
        <>
          <Link href="/shop">فروشگاه</Link>
          <ChevronLeft />
        </>
      )}
      {ancestors.map((a) => (
        <span key={a.id} style={{ display: "contents" }}>
          <Link href={"/category/" + a.id}>{a.name}</Link>
          <ChevronLeft />
        </span>
      ))}
      {d.page === "blog" && item && (
        <>
          <Link href="/blog">مجله</Link>
          <ChevronLeft />
        </>
      )}
      {item?.title || cat?.name || labels[d.page] || "جستجو"}
    </div>
  );
}
export function PageCover({ d }: { d: Data }) {
  const key =
    d.page === "product"
      ? d.products.find((p) => p.slug === d.route)?.id
      : d.route;
  const v = prefs(d.settings, d.page, key),
    c = d.page === "collection" ? d.content.find((x) => x.id === key) : null,
    banner = c
      ? d.content.find(
          (x) => x.kind === "banner" && x.link === "/collection/" + key,
        )
      : null;
  const img = v.image || c?.image || banner?.image || v.mobile || c?.mobile;
  if (!v.hero || !(img || v.title || v.intro || c || v.link)) return null;
  return (
    <section
      className={"collectionHero innerCover" + (!img ? " noPicture" : "")}
    >
      {img && (
        <ShopPicture
          desktopSrc={img}
          mobileSrc={
            v.mobile || (v.image ? img : c?.mobile || banner?.mobile || img)
          }
          alt={v.title || c?.title || ""}
          desktopWidth={1280}
          desktopHeight={420}
          mobileWidth={740}
          mobileHeight={320}
          sizes="(max-width: 740px) 92vw, 88vw"
          quality={78}
          priority
        />
      )}
      <div>
        <span>{v.kicker}</span>
        <h2>
          {v.title || c?.title || d.categories.find((x) => x.id === key)?.name}
        </h2>
        <p>{v.intro || c?.body || banner?.body}</p>
        {v.link && (
          <a className="primary" href={v.link}>
            {v.cta || "مشاهده"}
          </a>
        )}
      </div>
    </section>
  );
}
export function Intro({
  d,
  list,
  group,
  change,
}: {
  d: Data;
  list: P[];
  group: string;
  change: (v: string) => void;
}) {
  const [term, set] = useState("");
  const v = prefs(d.settings, d.page, d.route);
  const cats = d.categories.filter((x) =>
    list.some((p) => p.categoryId === x.id),
  );
  return (
    <>
      {v.groups && cats.length > 1 && (
        <div className="subgroups">
          <label>
            <Search />
            <input
              value={term}
              onChange={(e) => set(e.target.value)}
              placeholder={v.search}
            />
          </label>
          <button aria-pressed={!group} onClick={() => change("")}>
            {v.all}
          </button>
          {cats
            .filter((x) => x.name.includes(term))
            .map((x) => (
              <button
                aria-pressed={group === x.id}
                key={x.id}
                onClick={() => change(x.id)}
              >
                {x.name} ({fa(list.filter((p) => p.categoryId === x.id).length)}
                )
              </button>
            ))}
        </div>
      )}
    </>
  );
}
export function GridChoice({
  cols,
  set,
}: {
  cols: number;
  set: (x: number) => void;
}) {
  return (
    <div className="cols">
      {[Grid2X2, Columns3, Grid3X3].map((Icon, i) => (
        <button
          key={i}
          aria-pressed={cols === i + 2}
          title={fa(i + 2) + " ستون"}
          onClick={() => set(i + 2)}
        >
          <Icon />
        </button>
      ))}
    </div>
  );
}
export function Pages({
  prev = "قبلی",
  next = "بعدی",
  total,
  index,
  go,
}: {
  prev?: string;
  next?: string;
  total: number;
  index: number;
  go: (n: number) => void;
}) {
  if (total < 2) return null;
  return (
    <div className="pages">
      <button disabled={index <= 0} onClick={() => go(index - 1)}>
        {prev}
      </button>
      {Array.from({ length: total }, (_, i) =>
        i === 0 || i === total - 1 || Math.abs(i - index) <= 1 ? (
          <button
            className={i === index ? "primary" : "outline"}
            key={i}
            onClick={() => go(i)}
          >
            {fa(i + 1)}
          </button>
        ) : Math.abs(i - index) === 2 ? (
          <span key={i}>…</span>
        ) : null,
      )}
      <button disabled={index >= total - 1} onClick={() => go(index + 1)}>
        {next}
      </button>
    </div>
  );
}
export function Journal({ d }: { d: Data }) {
  const v = prefs(d.settings, "blog");
  const articles = d.content.filter((x) => x.kind === "post"),
    post = articles.find((x) => x.id === d.route);
  const topic = d.query.topic || "",
    filtered = articles.filter((x) => !topic || x.topic === topic);
  const index = Math.max(
    0,
    Math.min(
      Math.ceil(filtered.length / 6) - 1,
      Math.floor(Number(d.query.n) || 0),
    ),
  );
  useEffect(() => {
    if (post && !sessionStorage.getItem("article" + post.id)) {
      sessionStorage.setItem("article" + post.id, "1");
      send("article", { id: post.id });
    }
  }, [post]);
  return (
    <div className="journal">
      <div>
        {post ? (
          <>
            <h1>{post.title}</h1>
            <p>
              {post.topic} •{" "}
              {new Date(post.created).toLocaleDateString("fa-IR")}
            </p>
            {post.image && (
              <ShopImage
                className="articlePhoto"
                src={post.image}
                alt={post.title}
                width={960}
                height={640}
                sizes="(max-width: 740px) 92vw, 72vw"
                quality={78}
                priority
              />
            )}
            <p>{post.body}</p>
            <Link href="/shop">{v.browse}</Link>
          </>
        ) : (
          <>
            <h1>{v.journal}</h1>
            <div className="subgroups">
              <Link href="/blog">{v.articles}</Link>
              {Array.from(
                new Set(articles.map((x) => x.topic).filter(Boolean)),
              ).map((t) => (
                <Link
                  key={t}
                  aria-current={topic === t}
                  href={"/blog?topic=" + encodeURIComponent(t)}
                >
                  {t}
                </Link>
              ))}
            </div>
            <div className="postGrid">
              {filtered.slice(index * 6, index * 6 + 6).map((x) => (
                <Link key={x.id} href={"/blog/" + x.id}>
                  {x.image && (
                    <ShopImage
                      src={x.image}
                      alt={x.title}
                      width={480}
                      height={320}
                      sizes="(max-width: 740px) 92vw, 30vw"
                      quality={72}
                    />
                  )}
                  <span>{x.topic}</span>
                  <h3>{x.title}</h3>
                  {x.body.slice(0, 95)}…
                </Link>
              ))}
            </div>
            <Pages
              total={Math.ceil(filtered.length / 6)}
              index={index}
              go={(n) =>
                (location.href =
                  "/blog?topic=" + encodeURIComponent(topic) + "&n=" + n)
              }
            />
          </>
        )}
      </div>
      <aside>
        <h3>{v.popular}</h3>
        {[...articles]
          .sort((a, b) => b.views - a.views)
          .slice(0, 5)
          .map((x) => (
            <Link key={x.id} href={"/blog/" + x.id}>
              {x.title}
            </Link>
          ))}
      </aside>
    </div>
  );
}
export function Outfit({
  p,
  d,
  add,
}: {
  p: P;
  d: Data;
  add: (ids: string[]) => Promise<void>;
}) {
  const [picks, choose] = useState<Record<string, string>>({});
  const v = prefs(d.settings, "product", p.id);
  const items = [
    p,
    ...(v.outfitIds
      ? selectedProducts(d.products, v.outfitIds, p.id).slice(0, 3)
      : d.products
          .filter(
            (x) =>
              x.categoryId !== p.categoryId &&
              ["شلوار", "کیف", "کفش", "اکسسوری"].includes(x.category.name),
          )
          .slice(0, 3)),
  ];
  const included = items.filter((x) => picks[x.id]);
  return items.length > 1 ? (
    <section className="outfit">
      <h2>{v.outfitTitle}</h2>
      <div className="cards">
        {items.map((x) => (
          <div key={x.id}>
            <Link href={"/product/" + x.slug}>
              <ShopImage
              className="hero"
              src={x.images[0]?.url}
              alt={x.name}
              width={320}
              height={426}
              sizes="(max-width: 740px) 46vw, 22vw"
              quality={72}
            />
              <h3>{x.name}</h3>
            </Link>
            <select
              aria-label={"انتخاب " + x.name}
              value={picks[x.id] || ""}
              onChange={(e) => choose({ ...picks, [x.id]: e.target.value })}
            >
              <option value="">انتخاب رنگ و سایز</option>
              {x.variants
                .filter((v) => v.stock)
                .map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.color} • {v.size}
                  </option>
                ))}
            </select>
          </div>
        ))}
      </div>
      <button
        className="primary"
        disabled={included.length < 2}
        onClick={() => add(included.map((x) => picks[x.id]))}
      >
        {v.add} • {money(included.reduce((n, x) => n + (x.sale ?? x.price), 0))}
      </button>
    </section>
  ) : null;
}
