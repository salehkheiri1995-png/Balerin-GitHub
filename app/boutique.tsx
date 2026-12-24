"use client";
import { prefs, picks } from "../interior";
import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import {
  Menu,
  Search,
  ShoppingBag,
  Heart,
  Home,
  UserRound,
  ArrowLeft,
  X,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Truck,
  RefreshCw,
  Ruler,
  Share2,
} from "lucide-react";
import type { StoreData } from "../data";
import { money, fa } from "../money";
import { Journal } from "./inside";
import { layout, ranked, inMenu } from "../showcase";
import { descendantIds, flattenCategoryTree } from "../category-tree";
import { ShopImage, ShopPicture } from "./shop-image";
import { send, fields } from "./action";
type P = StoreData["products"][number];
const url = (p: P) => "/product/" + p.slug;
const cost = (p: P) => money(p.sale ?? p.price);
import { homepage, type Entry, type Home as HomePrefs } from "../homepage";
function linked(rows: Entry[]) {
  return rows.map(
    (x, i) =>
      x.enabled !== false && (
        <a key={i} href={x.value}>
          {x.title}
        </a>
      ),
  );
}
const links: Record<string, string> = {
  about: "درباره بالرین",
  contact: "تماس و پیشنهادها",
  blog: "مجله بالرین",
  faq: "سؤالات متداول",
  guide: "راهنمای خرید",
  shipping: "ارسال و هزینه‌ها",
  tracking: "پیگیری سفارش",
  returns: "بازگشت کالا",
  terms: "شرایط خرید",
  privacy: "حریم خصوصی",
};
export function Hero({ data: d, part }: { data: StoreData; part: string }) {
  const h = homepage(d.settings);
  const slides = d.content.filter((x) => x.kind === "banner");
  const [index, set] = useState(0),
    start = useRef(0);
  const s = slides[index];
  useEffect(() => {
    if (
      part !== "hero" ||
      !h.interval ||
      slides.length < 2 ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timer = setInterval(
      () => set((i) => (i + 1) % slides.length),
      h.interval * 1000,
    );
    return () => clearInterval(timer);
  }, [part, h.interval, slides.length]);
  function step(n: number) {
    set((index + n + slides.length) % slides.length);
  }
  return (
    <>
      {part === "hero" && s && (<div className="runway">
        <section
          className="campaign"
          onTouchStart={(e) => (start.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const delta = e.changedTouches[0].clientX - start.current;
            if (Math.abs(delta) > 40) step(Math.sign(delta));
          }}
        >
          <ShopPicture
            desktopSrc={s.image}
            mobileSrc={s.mobile || undefined}
            alt={s.title || ""}
            desktopWidth={1440}
            desktopHeight={540}
            mobileWidth={740}
            mobileHeight={420}
            sizes="(max-width: 740px) 100vw, (max-width: 1200px) 92vw, 76vw"
            quality={80}
            priority
          />
          <a className="heroLink" href={s.link} aria-label={`${s.title} — ${s.topic || "مشاهده مجموعه"}`}>
            <span>{h.signature}</span>
            <h1>{s.title}</h1>
            <p>{s.body}</p>
            <strong>
              {s.topic || "مشاهده مجموعه"} <ArrowLeft />
            </strong>
          </a>
          {(h.arrows || !h.interval) && slides.length > 1 && (
            <div>
              <button aria-label="بنر قبلی" onClick={() => step(-1)}>
                <ChevronRight />
              </button>
              {slides.map((x, i) => (
                <button
                  key={x.id}
                  aria-label={x.title}
                  aria-pressed={i === index}
                  onClick={() => set(i)}
                />
              ))}
              <button aria-label="بنر بعدی" onClick={() => step(1)}>
                <ChevronLeft />
              </button>
            </div>
          )}
        </section>
        {h.nav && <aside className="editRail" aria-label="کالکشن‌ها">
          {d.content.filter(x=>x.kind==="collection" && x.image && inMenu(d.settings,x.id)).slice(0,4).map((x,i)=>
            <a href={"/collection/"+x.id} key={x.id}>
              <ShopImage src={x.image} alt="" width={120} height={160} sizes="(max-width: 740px) 24vw, 120px" quality={70} />
              <span><b>{String(i+1).padStart(2,"0")}</b>{x.title}</span>
            </a>)}
        </aside>}
        </div>
      )}
      {part === "rounds" && (
        <div className="rounds">
          {h.roundCustom
            ? h.circles.map(
                (x, i) =>
                  x.enabled !== false && (
                    <a key={i} href={x.value}>
                      <ShopImage src={x.image} alt="" width={140} height={140} sizes="(max-width: 740px) 84px, 140px" quality={72} />
                      {x.title}
                    </a>
                  ),
              )
            : d.categories
                .filter((c) => !c.parentId)
                .map((c) => {
                  const ids = descendantIds(d.categories, c.id);
                  const p = d.products.find((x) => ids.has(x.categoryId));
                  return (
                    p && (
                      <a key={c.id} href={"/category/" + c.id}>
                        <ShopImage src={p.images[0]?.url} alt="" width={140} height={140} sizes="(max-width: 740px) 84px, 140px" quality={72} />
                        {c.name}
                      </a>
                    )
                  );
                })}
        </div>
      )}
    </>
  );
}
export function Rail({
  title,
  items,
  id,
  href,
  limit = 8,
  cta = "دیدن همه",
}: {
  limit?: number;
  cta?: string;
  title: string;
  items: P[];
  id?: string;
  href?: string;
}) {
  return items.length ? (
    <section id={id} className="shelf">
      <div className="line">
        <h2>{title}</h2>
        {href && (
          <a href={href} aria-label={`${cta} ${title}`}>
            {cta} ←
          </a>
        )}
      </div>
      <div>
        {items.slice(0, limit).map((p) => (
          <a href={url(p)} key={p.id}>
            <ShopImage
              src={p.images[0]?.url}
              alt={p.name}
              width={360}
              height={480}
              sizes="(max-width: 740px) 44vw, (max-width: 1000px) 30vw, 22vw"
              quality={72}
            />
            <h3>{p.name}</h3>
            {cost(p)}
          </a>
        ))}
      </div>
    </section>
  ) : null;
}
export function Shelves({ data: d, p }: { data: StoreData; p?: P }) {
  const [history, set] = useState<string[]>([]);
  useEffect(() => {
    const list: string[] = JSON.parse(localStorage.getItem("recent") || "[]");
    set(list.filter((id) => id !== p?.id));
    if (p)
      localStorage.setItem(
        "recent",
        JSON.stringify(
          [p.id, ...list.filter((id) => id !== p.id)].slice(0, 12),
        ),
      );
  }, [p]);
  const ps = d.products;
  const recent = history.flatMap((id) => ps.filter((x) => x.id === id));
  if (!p)
    return (
      <div className="homeRows">
        {layout(d.settings, d.content).map((r) => {
          if (!r.visible) return null;
          const c = d.content.find((x) => x.id === r.key);
          const banner = d.content.find(
            (x) => x.kind === "banner" && x.link === "/collection/" + r.key,
          );
          const image = c?.image || banner?.image;
          const href = c
            ? "/collection/" + c.id
            : r.key === "پرفروش"
              ? "/shop?sort=best"
              : r.key === "تخفیف"
                ? "/shop?sale=1"
                : undefined;
          const items = c
            ? ranked(ps, c.codes)
            : r.key === "پرفروش"
              ? ps.filter((x) => x.units > 0).sort((a, b) => b.units - a.units)
              : r.key === "تخفیف"
                ? ps.filter((x) => x.sale)
                : r.key === "شارژ"
                  ? ps
                      .filter(
                        (x) => x.restocked && x.variants.some((v) => v.stock),
                      )
                      .sort(
                        (a, b) =>
                          +new Date(b.restocked!) - +new Date(a.restocked!),
                      )
                  : recent;
          return items.length ? (
            <div key={r.key}>
              {r.cover && image && (
                <a className="rowCover" href={href} aria-label={`مشاهده ${r.title}`}>
                  <ShopPicture
                    desktopSrc={image}
                    mobileSrc={c?.mobile || banner?.mobile || undefined}
                    alt={r.title}
                    desktopWidth={1280}
                    desktopHeight={420}
                    mobileWidth={740}
                    mobileHeight={320}
                    sizes="(max-width: 740px) 92vw, 88vw"
                    quality={75}
                  />
                </a>
              )}
              <Rail
                title={r.title}
                cta={r.cta}
                limit={r.limit}
                items={items}
                href={href}
                id={c?.id === "accessory" ? "accessories" : c?.id}
              />
            </div>
          ) : null;
        })}
      </div>
    );
  const v = prefs(d.settings, "product", p.id);
  return (
    <>
      {v.match && (
        <Rail
          title={v.matchTitle}
          items={
            v.outfitIds
              ? picks(ps, v.outfitIds, p.id)
              : ps
                  .filter(
                    (x) =>
                      x.categoryId !== p.categoryId &&
                      ["کیف", "کفش", "اکسسوری", "شلوار"].includes(
                        x.category.name,
                      ),
                  )
                  .slice(0, 4)
          }
        />
      )}
      {v.recent && (
        <Rail
          title={v.recentTitle}
          items={history.flatMap((id) => ps.filter((x) => x.id === id))}
        />
      )}
    </>
  );
}
export function Live({ d }: { d: StoreData }) {
  const h = homepage(d.settings);
  const [q, set] = useState(d.query.q || ""),
    [open, toggle] = useState(false);
  const results = d.products
    .filter((x) =>
      [x.name, x.slug, x.category.name, x.summary].join(" ").includes(q.trim()),
    )
    .slice(0, 6);
  return (
    <form
      action="/"
      className="search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) toggle(false);
      }}
    >
      <button aria-label="جستجو">
        <Search />
      </button>
      <input
        name="q"
        autoComplete="off"
        placeholder={h.placeholder}
        value={q}
        onFocus={() => toggle(true)}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") toggle(false);
        }}
      />
      {open && q.trim() && (
        <div className="results">
          {results.map((x) => (
            <a key={x.id} href={url(x)}>
              <img width="44" src={x.images[0]?.url} alt="" />
              {x.name}
              <small>{cost(x)}</small>
            </a>
          ))}
          {!results.length ? h.noResult : <button>{h.results}</button>}
        </div>
      )}
    </form>
  );
}
export function Progress({
  threshold,
  sum,
}: {
  threshold: number;
  sum: number;
}) {
  return threshold > 0 ? (
    <div className="progress">
      {threshold > sum
        ? money(threshold - sum) + " تا ارسال رایگان"
        : "ارسال این سفارش رایگان است"}
      <progress value={sum} max={threshold} />
    </div>
  ) : null;
}
export function useTools(
  d: StoreData,
  cart: Record<string, number>,
  update: (next: Record<string, number>) => Promise<void>,
  sum: number,
) {
  const [panel, set] = useState(""),
    [quick, pick] = useState<P>(),
    [answer, reply] = useState(""),
    modal = useRef<HTMLDialogElement>(null);
  function open(kind: string) {
    set(kind);
    modal.current?.showModal();
  }
  const bag = () => open("سبد خرید");
  const menu = () => open("دسته‌بندی‌ها");
  const h = homepage(d.settings);
  return {
    menu,
    bag,
    quick: (x: P) => {
      pick(x);
      open("خرید سریع");
    },
    ui: (
      <>
        {h.dock && d.page !== "product" && (
          <div className="dock">
            <a href="/">
              <Home />
              {h.dockHome}
            </a>
            <button onClick={menu}>
              <Menu />
              {h.dockMenu}
            </button>
            <button onClick={bag}>
              <ShoppingBag />
              {h.dockBag} {fa(Object.values(cart).reduce((a, b) => a + b, 0))}
            </button>
            <a href="/favorites">
              <Heart />
              {h.dockLikes}
            </a>
            <a href="/account">
              <UserRound />
              {h.dockAccount}
            </a>
          </div>
        )}
        {h.helper && (
          <button
            className="helper"
            aria-label={h.helpTitle}
            onClick={() => open("دستیار خرید")}
          >
            <MessageCircle />
          </button>
        )}
        <dialog
          className="drawer"
          ref={modal}
          onClick={(e) => {
            if (e.target === modal.current) modal.current.close();
          }}
        >
          <section>
            <div className="line">
              <h2>
                {panel === "دستیار خرید"
                  ? h.helpTitle
                  : panel === "دسته‌بندی‌ها"
                    ? h.mega
                    : panel === "خرید سریع"
                      ? h.quickLabel
                      : panel}
              </h2>
              <button
                aria-label="بستن پنجره"
                onClick={() => modal.current?.close()}
              >
                <X />
              </button>
            </div>
            {panel === "دسته‌بندی‌ها" && (
              <>
                <a href="/shop">{h.all}</a>
                {d.content
                  .filter(
                    (c) => c.kind === "collection" && inMenu(d.settings, c.id),
                  )
                  .map((c) => (
                    <a key={c.id} href={"/collection/" + c.id}>
                      {c.title}
                    </a>
                  ))}
                {!h.customNav &&
                  flattenCategoryTree(d.categories).map((x) => (
                    <a
                      key={x.id}
                      href={"/category/" + x.id}
                      style={
                        x.depth > 0
                          ? { paddingInlineStart: x.depth * 14 }
                          : undefined
                      }
                    >
                      {x.depth > 0 ? "↳ " : ""}
                      {x.name}
                    </a>
                  ))}
                {linked(h.extra)}
                {linked(h.mobileLinks)}
              </>
            )}
            {panel === "خرید سریع" && quick && (
              <>
                <img width="165" src={quick.images[0]?.url} alt="" />
                <h3>{quick.name}</h3>
                {cost(quick)}
                <p>{h.quickHint}</p>
                {quick.variants.map((v) => (
                  <button
                    className="outline"
                    key={v.id}
                    disabled={(cart[v.id] || 0) >= Math.min(50, v.stock)}
                    onClick={async () => {
                      await update({ ...cart, [v.id]: (cart[v.id] || 0) + 1 });
                      set("سبد خرید");
                    }}
                  >
                    {v.color} • {v.size}
                  </button>
                ))}
                <a href={url(quick)}>مشاهده جزئیات و جدول سایز</a>
              </>
            )}
            {panel === "سبد خرید" && (
              <>
                {d.products.flatMap((p) =>
                  p.variants
                    .filter((v) => cart[v.id])
                    .map((v) => (
                      <div className="line" key={v.id}>
                        <img width="56" src={p.images[0]?.url} alt="" />
                        <a href={url(p)}>
                          {p.name}
                          <br />
                          {v.color} • {v.size}
                          <br />
                          {money(cart[v.id] * (p.sale ?? p.price))}
                        </a>
                        <button
                          disabled={cart[v.id] >= Math.min(v.stock, 50)}
                          onClick={() =>
                            update({ ...cart, [v.id]: cart[v.id] + 1 })
                          }
                        >
                          ＋
                        </button>
                        {fa(cart[v.id])}
                        <button
                          onClick={() => {
                            const next = { ...cart };
                            if (!--next[v.id]) delete next[v.id];
                            update(next);
                          }}
                        >
                          −
                        </button>
                      </div>
                    )),
                )}
                {sum ? (
                  <>
                    <Progress sum={sum} threshold={Number(d.settings.free)} />
                    <h3>جمع کالاها {money(sum)}</h3>
                    <Link
                      href="/cart"
                      onClick={() => modal.current?.close()}
                    >
                      ویرایش سبد خرید
                    </Link>
                    <Link
                      className="primary"
                      href="/checkout"
                      onClick={() => modal.current?.close()}
                    >
                      تسویه حساب
                    </Link>
                  </>
                ) : (
                  <a href="/shop">سبد شما خالی است • مشاهده محصولات</a>
                )}
              </>
            )}
            {panel === "دستیار خرید" && (
              <>
                {h.questions.map(
                  (q, i) =>
                    q.enabled !== false && (
                      <button
                        className="outline"
                        key={i}
                        onClick={() => reply(q.value)}
                      >
                        {q.title}
                      </button>
                    ),
                )}
                <p aria-live="polite">{answer}</p>
                {linked(h.helpLinks)}
                {h.instagram && <a href={h.instagram}>{h.chat}</a>}
              </>
            )}
          </section>
        </dialog>
      </>
    ),
  };
}

function Message({
  news,
  copy,
}: {
  news?: HomePrefs;
  copy?: Record<string, string>;
}) {
  const [sent, set] = useState(false);
  return sent ? (
    <p role="status">{news ? news.subscribed : copy?.sent}</p>
  ) : (
    <form
      className="message"
      onSubmit={async (e) => {
        await send(news ? "newsletter" : "feedback", fields(e));
        set(true);
      }}
    >
      <input
        name="contact"
        type="text"
        placeholder={news ? news.newsPlaceholder : copy?.contactHint}
        required
        maxLength={200}
      />
      {!news && (
        <textarea
          name="body"
          placeholder={copy?.messageHint}
          required
          maxLength={300}
        />
      )}
      <button className="primary">
        {news ? news.subscribe : copy?.sendText}
      </button>
    </form>
  );
}
export function Info({ d }: { d: StoreData }) {
  const { page, settings: s, content } = d;
  const h = homepage(s),
    copy = prefs(s, page);
  if (page === "blog") return <Journal d={d} />;
  if (page === "social")
    return (
      <section className="infoBox">
        <h1>{copy.pageTitle || h.socialLabel}</h1>
        {h.instagram && (
          <a className="primary" href={h.instagram}>
            {h.handle}
          </a>
        )}
        {linked(h.socialLinks)}
        <p>{s.social}</p>
      </section>
    );
  if (!["about", "contact", "guide", "shipping", "faq"].includes(page))
    return null;
  return (
    <section className="information">
      <h1>{copy.pageTitle || links[page]}</h1>
      {s["image_" + page] && (
        <img className="pageImage" src={s["image_" + page]} alt="" />
      )}
      <p>{s[page]}</p>
      {page === "about" && !s.about && (
        <p>
          بالرین بوتیک پوشاک زنانه است. اینجا می‌توانید لباس‌ها را با کیف، کفش و
          اکسسوری هماهنگ کنید و پیش از خرید، اندازه و مشخصات مدل‌ها را کنار هم
          ببینید.
        </p>
      )}
      {page === "contact" && (
        <>
          <h3>{copy.visit}</h3>
          <p>
            {s.hours && <span>{s.hours} • </span>}
            {s.address || "پیش از مراجعه، آدرس و ساعت کار را از بوتیک بپرسید."}
          </p>
          {h.instagram && <a href={h.instagram}>{h.handle}</a>}
          <h3>{copy.feedback}</h3>
          <Message copy={copy} />
        </>
      )}
      {page === "guide" && (
        <ol>
          {copy.steps
            .split("\n")
            .filter(Boolean)
            .map((t, i) => (
              <li key={i}>
                {fa(i + 1)}. {t}
              </li>
            ))}
        </ol>
      )}
      {page === "faq" &&
        copy.questions
          .split("\n")
          .filter(Boolean)
          .map((line) => line.split("|"))
          .map(([q, ...answers], i) => (
            <details key={i}>
              <summary>{q}</summary>
              {answers.join("|")}
            </details>
          ))}
      {page === "shipping" && (
        <>
          <p>{s.eta}</p>
          <div className="shippingInfoGrid">
            {d.shipping.map((x) => (
              <div className="shipInfoCard" key={x.id}>
                <div className="shipTitle">
                  <strong>{x.id}</strong>
                  <span>{x.fee ? money(x.fee) : "رایگان"}</span>
                </div>
                {x.eta && <small>زمان تحویل: {x.eta}</small>}
                {x.description && <p>{x.description}</p>}
                <small>
                  محدوده ارسال: {x.cities ? x.cities : "سراسر کشور"}
                  {x.freeEligible === false
                    ? " • غیرمشمول ارسال رایگان"
                    : x.freeOver
                      ? " • رایگان بالای " + money(x.freeOver)
                      : ""}
                </small>
              </div>
            ))}
          </div>
          {Number(s.free) > 0 && (
            <p>
              {copy.shippingHint} {money(+s.free)} {copy.beforeCode}
            </p>
          )}
        </>
      )}
    </section>
  );
}
export function Footer({ d }: { d: StoreData }) {
  const h = homepage(d.settings);
  const icons = {
    truck: Truck,
    size: Ruler,
    return: RefreshCw,
    heart: Heart,
    bag: ShoppingBag,
  };
  return (
    <>
      {h.perks && h.benefits.some((x) => x.enabled !== false) && (
        <div className="perks wrap">
          {h.benefits.map((x, i) => {
            const Icon = icons[x.icon as keyof typeof icons] || Truck;
            return (
              x.enabled !== false && (
                <a key={i} href={x.value}>
                  <Icon />
                  {x.title}
                </a>
              )
            );
          })}
        </div>
      )}
      {h.footer && (
        <footer
          className="foot"
          style={{
            color: "var(--skin-bottomInk," + h.footText + ")",
            background: "var(--skin-bottom," + h.footColor + ")",
          }}
        >
          <div>
            <ShopImage
          width={106}
          height={106}
          sizes="106px"
          quality={80}
          src={h.footLogo}
          alt={h.alt}
        />
            <p>{h.intro}</p>
            {h.instagram && <a href={h.instagram}>{h.handle}</a>}
            {h.socialLabel && <a href="/social">{h.socialLabel}</a>}
            {linked(h.socialLinks)}
            {h.phone && (
              <a dir="ltr" href={"tel:" + h.phone}>
                {h.phone}
              </a>
            )}
            {h.email && <a href={"mailto:" + h.email}>{h.email}</a>}
            <p>{d.settings.hours}</p>
            {d.settings.address}
          </div>
          {h.left.some((x) => x.enabled !== false) && (
            <div>
              <h3>{h.first}</h3>
              {linked(h.left)}
            </div>
          )}
          {h.right.some((x) => x.enabled !== false) && (
            <div>
              <h3>{h.secondTitle}</h3>
              {linked(h.right)}
            </div>
          )}
          {h.newsletter && (
              <div className="subscribe">
              <h3>{h.newsTitle}</h3>
              <p>{h.newsBody}</p>
              <Message news={h} />
            </div>
          )}
          {h.legal && <small style={{ gridColumn: "1/-1" }}>{h.legal}</small>}
        </footer>
      )}
    </>
  );
}
export function Details({ p, d }: { p: P; d: StoreData }) {
  const config = prefs(d.settings, "product", p.id);
  const votes = p.reviews.filter((r) => r.rating);
  const [notice, set] = useState("");
  return (
    <>
      <div className="line">
        {config.rating && (
          <span>
            {votes.length
              ? "★ " +
                (
                  votes.reduce((n, r) => n + r.rating!, 0) / votes.length
                ).toLocaleString("fa", { maximumFractionDigits: 1 })
              : "بدون امتیاز"}{" "}
            • {fa(p.buyers)} خریدار
          </span>
        )}
        {config.share && (
          <button
            onClick={async () => {
              if (navigator.share)
                await navigator
                  .share({ url: location.href, title: p.name })
                  .catch(() => {});
              else {
                await navigator.clipboard.writeText(location.href);
                set("لینک کپی شد");
              }
            }}
          >
            <Share2 /> اشتراک‌گذاری
          </button>
        )}
      </div>
      {config.eta && <p>{d.settings.eta}</p>}
      {config.watch &&
        p.variants
          .filter((v) => !v.stock)
          .map((v) => (
            <button
              key={v.id}
              className="outline"
              onClick={async () => {
                if (!d.user) {
                  location.href = "/account?back=" + p.slug;
                  return;
                }
                await send("watch", { id: v.id });
                set("درخواست اطلاع‌رسانی ثبت شد");
              }}
            >
              {v.color} {v.size} • {config.watchText}
            </button>
          ))}
      <p role="status">{notice}</p>
    </>
  );
}
export function Stars({ required = true }: { required?: boolean }) {
  const [value, set] = useState(0);
  return (
    <div className="stars">
      امتیاز شما{" "}
      {Array.from({ length: 5 }, (_, i) => (
        <label key={i}>
          <input
            required={required}
            type="radio"
            name="rating"
            value={i + 1}
            aria-label={String(i + 1)}
            onChange={() => set(i + 1)}
          />
          <span style={{ color: i < value ? "#a66d1d" : "#bbb" }}>★</span>
        </label>
      ))}
    </div>
  );
}
export const swatches: Record<string, string> = {
  شیری: "#f4ecd9",
  ذغالی: "#444",
  طوسی: "#aaa",
  شتری: "#bc916e",
  مشکی: "#161616",
  طلایی: "#d5ab50",
  زرشکی: "#78233c",
  شامپاینی: "#e4ccac",
  کرم: "#eee3d1",
  سفید: "#fff",
  قرمز: "#c22",
  سبز: "#536955",
  آبی: "#3876a5",
  نقره‌ای: "#bec1c6",
  قهوه‌ای: "#684032",
  بژ: "#d3b697",
  عاجی: "#fffcee",
  شرابی: "#61192b",
  بنفش: "#67368f",
  صورتی: "#e88aab",
  اسپرسو: "#452825",
  نسکافه‌ای: "#bf9e81",
  سرمه‌ای: "#192948",
  زیتونی: "#797946",
  پسته‌ای: "#adbb81",
  زرد: "#e7c52a",
  کاراملی: "#a86a41",
  جین: "#456d9c",
  استخوانی: "#efe7da",
  خاکی: "#9d9169",
  مرواریدی: "#e5e1df",
  یاقوتی: "#a3103e",
  لاجوردی: "#18488d",
  عسلی: "#bd7c41",
  پلنگی: "#a27749",
  خاکستری: "#838383",
};
