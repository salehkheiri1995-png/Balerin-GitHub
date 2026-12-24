"use client";
import { prefs, picks } from "../interior";
import { PageCover } from "./inside";
import { Fragment, useState, useEffect, useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ranked } from "../showcase";
import { ShopImage, ShopPicture } from "./shop-image";
const AccountPanel = dynamic(() => import("./account-panel"));
const SignIn = dynamic(() => import("./sign-in"));
const CheckoutAddresses = dynamic(() =>
  import("./address-ui").then((m) => m.CheckoutAddresses),
);
const PhoneVerifyCard = dynamic(() =>
  import("./member-tools").then((m) => m.PhoneVerifyCard),
);
import {
  Heart,
  ShoppingBag,
  UserRound,
  Search,
  Truck,
  SlidersHorizontal,
  ChevronDown,
  Camera,
  Plus,
  Minus,
  ArrowDownWideNarrow,
  Trash2,
} from "lucide-react";
import { money, fa, quote } from "../money";
import { send, fields } from "./action";
import {
  Hero,
  Shelves,
  Footer,
  Info,
  Live,
  useTools,
  Progress,
  Details,
  Stars,
  swatches,
} from "./boutique";
import { Menu } from "lucide-react";
import { matches } from "../offers";
import { ancestorsOf, descendantIds } from "../category-tree";
import {
  isAddressComplete,
  shippingAllowedForAddress,
  shippingFeeFor,
} from "../shipping-address";
import { Mega, Crumb, Intro, GridChoice, Pages, Outfit } from "./inside";
import { Track, CheckoutSteps, review } from "./returns-ui";
import Icon from "./icons";
import { useCompare, Chart, Gallery } from "./selection";
import type { StoreData } from "../data";
const legal: Record<string, string[]> = {
  terms: [
    "شرایط خرید",
    "پیش از پرداخت، مشخصات کالا، اندازه و نشانی گیرنده را بررسی کنید. وضعیت سفارش و شماره پیگیری پس از تأیید پرداخت در حساب شما قابل مشاهده است.",
  ],
  privacy: [
    "حریم خصوصی",
    "شماره همراه، آدرس و سوابق خرید برای ورود، ارسال و پشتیبانی سفارش نگهداری می‌شوند. اطلاعات کارت بانکی در فروشگاه ذخیره نمی‌شود.",
  ],
  returns: [
    "شرایط بازگشت",
    "برای درخواست بازگشت با شماره سفارش و توضیح مشکل از طریق اینستاگرام بوتیک پیام دهید. تا دریافت راهنمای ارسال، بسته‌بندی و برچسب کالا را نگه دارید.",
  ],
};
import { homepage } from "../homepage";
export default function Store({ data }: { data: StoreData }) {
  const { page, route, products, categories, user, shipping, settings, query } =
    data;
  const v = prefs(
    settings,
    page || "shop",
    page === "product" ? products.find((x) => x.slug === route)?.id : route,
  );
  const h = homepage(settings),
    isFront = !page && !query.q;
  const baseSort = isFront ? h.sort : v.sort || "جدیدترین",
    baseCols = isFront ? h.columns : v.columns || 4,
    baseStock = isFront ? h.stock : !!v.stock;
  const cards = !isFront && page !== "product";
  type Product = (typeof products)[number];
  const router = useRouter();
  const [cart, setCart] = useState<Record<string, number>>(() =>
      Object.fromEntries(
        user?.cart?.items.map((i) => [i.variantId, i.qty]) || [],
      ),
    ),
    [cartReady, setCartReady] = useState(Boolean(user)),
    [likes, setLikes] = useState<string[]>(
      () => user?.likes.map((i) => i.productId) || [],
    ),
    [filter, show] = useState(false),
    [group, G] = useState(query.group || ""),
    [cols, columns] = useState(
      [2, 3, 4].includes(+query.cols) ? +query.cols : baseCols,
    ),
    [size, S] = useState(query.size || ""),
    [color, C] = useState(query.color || ""),
    [low, L] = useState(query.low || ""),
    [high, H] = useState(query.high || ""),
    [sort, sortBy] = useState(
      query.sort === "best" ? "پرفروش‌ترین" : query.sort || baseSort,
    ),
    [index, I] = useState(Math.max(0, Math.floor(Number(query.n) || 0))),
    [available, stockOnly] = useState(
      query.stock === undefined ? baseStock : query.stock === "1",
    ),
    [discount, saleOnly] = useState(query.sale === "1"),
    [quantity, Q] = useState(1),
    [isQuestion, setIsQuestion] = useState(false),
    [ship, F] = useState(shipping[0]?.id),
    [address, A] = useState(
      user?.addresses.find((x) => x.primary)?.id || user?.addresses.at(-1)?.id,
    ),
    [coupon, K] = useState({ id: "", percent: 0 }),
    [couponError, setCouponError] = useState(""),
    [couponBusy, setCouponBusy] = useState(false),
    [sizeAlert, setSizeAlert] = useState(false),
    [showFloatingBuy, setShowFloatingBuy] = useState(false),
    [gateway, setGateway] = useState(data.gateways[0]?.id),
    [busy, B] = useState(false);
  const buyBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setGateway((prev) =>
      data.gateways.some((g) => g.id === prev) ? prev : data.gateways[0]?.id,
    );
  }, [data.gateways]);

  useEffect(() => {
    if (!user) return;
    let preferred: string | null = null;
    try {
      preferred = sessionStorage.getItem("balerin.selectedAddress");
      if (preferred) sessionStorage.removeItem("balerin.selectedAddress");
    } catch {}
    A((prev) =>
      preferred && user.addresses.some((x) => x.id === preferred)
        ? preferred
        : user.addresses.some((x) => x.id === prev)
          ? prev
          : user.addresses.find((x) => x.primary)?.id ||
            user.addresses.at(-1)?.id,
    );
  }, [user]);

  useEffect(() => {
    if (page === "product") {
      Q(1);
      S(query.size || "");
      C(query.color || "");
      setSizeAlert(false);
      setShowFloatingBuy(false);
    }
  }, [page, route]);

  useEffect(() => {
    let guest: Record<string, number> = {};
    let favorites: string[] = [];
    try {
      guest = JSON.parse(localStorage.getItem("bag") || "{}");
    } catch {}
    try {
      favorites = JSON.parse(localStorage.getItem("likes") || "[]");
    } catch {}
    const saved = Object.fromEntries(
      user?.cart?.items.map((i) => [i.variantId, i.qty]) || [],
    );
    const paid = user?.orders.some(
      (o) => o.id === query.paid && o.payment?.reference,
    );
    const merged = paid ? saved : { ...saved, ...guest };
    if (Object.keys(guest).length || paid) setCart(merged);
    if (favorites.length)
      setLikes((prev) => [...new Set([...favorites, ...prev])]);
    setCartReady(true);
    if (user) {
      if (Object.keys(guest).length)
        send("cart", { cart: merged })
          .then(() => localStorage.removeItem("bag"))
          .catch(() => {});
      if (favorites.length)
        Promise.all(
          favorites.map((id) => send("like", { id, on: true })),
        )
          .then(() => localStorage.removeItem("likes"))
          .catch(() => {});
    }
  }, [user?.id, query.paid]);

  async function update(next: Record<string, number>) {
    const prev = cart;
    setCart(next);
    if (user) {
      try {
        await send("cart", { cart: next });
      } catch {
        setCart(prev);
        throw Error("Cart sync failed");
      }
    } else {
      localStorage.setItem("bag", JSON.stringify(next));
    }
  }
  function heart(id: string) {
    const on = likes.includes(id);
    return (
      <button
        title="علاقه‌مندی"
        className="heart"
        onClick={async () => {
          const next = on ? likes.filter((x) => x !== id) : [...likes, id];
          setLikes(next);
          if (user) {
            try {
              await send("like", { id, on: !on });
            } catch {
              setLikes(likes);
            }
          } else {
            localStorage.setItem("likes", JSON.stringify(next));
          }
        }}
      >
        <Heart fill={on ? "#77233e" : "none"} />
      </button>
    );
  }
  const price = (p: Product) => p.sale ?? p.price;
  const cost = (p: Product) => (
    <div className="cost">
      {money(price(p))} {p.sale && <del>{fa(p.price)}</del>}
    </div>
  );
  const variants = products.flatMap((p) =>
    p.variants.map((v) => ({ ...v, p })),
  );
  const rows = variants.filter((v) => cart[v.id]);
  const hasStockIssue = rows.some((v) => v.stock < cart[v.id] || v.stock <= 0);
  const sum = rows.reduce((n, v) => n + price(v.p) * cart[v.id], 0);
  const tools = useTools(data, cart, update, sum);
  const home = !page && !query.q;
  const collection =
    page === "collection" ? data.content.find((c) => c.id === route) : null;
  const selectedAddress = user?.addresses.find((x) => x.id === address);
  const addressReady = isAddressComplete(selectedAddress);
  const eligibleShipping = shipping.filter((s) =>
    shippingAllowedForAddress(s, selectedAddress),
  );
  const activeShipping =
    eligibleShipping.find((s) => s.id === ship) || eligibleShipping[0];
  const activeShipId = activeShipping?.id || "";
  const effectiveShipFee = activeShipping
    ? shippingFeeFor(sum, activeShipping, Number(settings.free))
    : 0;
  const totals = quote(sum, effectiveShipFee, coupon.percent);
  const category = categories.find((c) => c.id === route);
  const routeCategoryIds = category ? descendantIds(categories, route) : null;
  const groupCategoryIds = group ? descendantIds(categories, group) : null;
  const compare = useCompare(products, prefs(settings, "compare"));
  const activeFilters = [
    group,
    size,
    color,
    low,
    high,
    available,
    discount,
  ].filter(Boolean).length;
  const scoped = products.filter(
    (x) =>
      (page !== "collection" ||
        (collection && (!collection.codes || matches(collection, x.slug)))) &&
      (!routeCategoryIds || routeCategoryIds.has(x.categoryId)) &&
      (page !== "favorites" || likes.includes(x.id)),
  );
  const choices = scoped.flatMap((x) => x.variants);
  const options = (values: string[]) =>
    [...new Set(values)].map((x) => <option key={x}>{x}</option>);
  const items = scoped.filter(
    (p) =>
      (!groupCategoryIds || groupCategoryIds.has(p.categoryId)) &&
      (!discount || !!p.sale) &&
      (!query.q ||
        [p.name, p.slug, p.brand, p.category.name, p.summary]
          .join(" ")
          .includes(query.q)) &&
      price(p) >= Number(low) &&
      (!high || price(p) <= Number(high)) &&
      p.variants.some(
        (v) =>
          (!available || v.stock > 0) &&
          (!size || size === v.size) &&
          (!color || color === v.color),
      ),
  );
  if (collection && sort === "ترتیب مجموعه") {
    const ordered = ranked(items, collection.codes);
    if (ordered !== items) items.splice(0, items.length, ...ordered);
  } else if (sort === "پرفروش‌ترین")
    items.sort((a, b) => b.salesRank - a.salesRank);
  else if (sort === "پربازدیدترین") items.sort((a, b) => b.views - a.views);
  else if (sort !== "جدیدترین")
    items.sort(
      (a, b) => (price(a) - price(b)) * (sort === "ارزان‌ترین" ? 1 : -1),
    );
  const p = products.find((x) => x.slug === route);
  useEffect(() => {
    if (page !== "product" || !p) return;
    const key = "view-" + p.id;
    if (Date.now() - Number(sessionStorage.getItem(key)) < 1800000) return;
    sessionStorage.setItem(key, String(Date.now()));
    send("view", { id: p.id }).catch(() => sessionStorage.removeItem(key));
  }, [page, p]);
  useEffect(() => {
    if (page !== "product" || !p || !v.floatingBuy) {
      setShowFloatingBuy(false);
      return;
    }
    const el = buyBtnRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setShowFloatingBuy(!entry.isIntersecting),
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [page, p?.id, v.floatingBuy]);
  const chosen = p?.variants.find(
    (v) => v.color === (color || p.variants[0]?.color) && v.size === size,
  );
  const buyDisabled =
    busy ||
    (!!chosen &&
      quantity + (cart[chosen.id] || 0) > Math.min(50, chosen.stock));
  async function handleBuy() {
    if (!chosen) {
      setSizeAlert(true);
      document
        .getElementById("sizes")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSizeAlert(false);
    B(true);
    try {
      await update({
        ...cart,
        [chosen.id]: (cart[chosen.id] || 0) + quantity,
      });
      router.push("/cart");
    } catch {
    } finally {
      B(false);
    }
  }
  const login = (
    <SignIn
      copy={prefs(settings, "account")}
      logo={h.logo}
      theme={settings.theme}
      products={products}
      initial={query.auth}
      mail={data.mailLogin}
      sms={data.smsLogin}
      manage={query.manage === "1"}
      checkout={page === "checkout"}
      isManager={Boolean(data.manager)}
      tab={query.tab}
      back={
        products.some((x) => x.slug === query.back) ? query.back : undefined
      }
    />
  );
  const addresses = user ? (
    <CheckoutAddresses user={user} selectedId={address} onSelect={A} />
  ) : null;
  const listing = ["", "shop", "collection", "category", "favorites"].includes(
    page,
  );
  const perPage = (home ? h.pageSize : v.count) || (cols === 3 ? 15 : 16);
  const safeIndex = Math.min(
    index,
    Math.max(0, Math.ceil(items.length / perPage) - 1),
  );
  useEffect(() => {
    if (!listing) return;
    const u = new URL(location.href);
    const params = {
      group,
      size,
      color,
      low,
      high,
      sort: sort === baseSort ? "" : sort,
      stock: available ? "1" : baseStock ? "0" : "",
      sale: discount ? "1" : "",
      n: index ? String(index) : "",
      cols: cols === baseCols ? "" : String(cols),
    };
    for (const [k, v] of Object.entries(params))
      if (v) u.searchParams.set(k, v);
      else u.searchParams.delete(k);
    if (location.href !== u.href) history.replaceState(null, "", u);
  }, [
    listing,
    group,
    size,
    color,
    low,
    high,
    sort,
    available,
    discount,
    index,
    cols,
  ]);
  const chips: [string, () => void][] = [
    [categories.find((x) => x.id === group)?.name || "", () => G("")],
    [size, () => S("")],
    [color, () => C("")],
    [low ? "از " + fa(+low) : "", () => L("")],
    [high ? "تا " + fa(+high) : "", () => H("")],
    [available ? "موجود" : "", () => stockOnly(false)],
    [discount ? "تخفیف‌دار" : "", () => saleOnly(false)],
  ];
  return (
    <>
      {h.strip && (
        <div
          className="strip"
          style={{
            background: "var(--skin-top," + h.stripColor + ")",
            color: "var(--skin-topInk," + h.stripText + ")",
          }}
        >
          <Truck size={17} />
          {h.stripHref ? (
            <a href={h.stripHref}>
              {settings.banner || "ارسال به سراسر ایران با پست پیشتاز"}
            </a>
          ) : (
            settings.banner || "ارسال به سراسر ایران با پست پیشتاز"
          )}
        </div>
      )}
      <header className="wrap">
        <button className="hamb" aria-label="منو" onClick={tools.menu}>
          <Menu />
        </button>
        <Live d={data} />
        <a className="logo" href="/" aria-label={h.alt || "صفحه اصلی"}>
          <ShopPicture
            desktopSrc={h.logo}
            mobileSrc={h.mobileLogo || undefined}
            alt={h.alt}
            desktopWidth={156}
            desktopHeight={156}
            mobileWidth={114}
            mobileHeight={114}
            sizes="(max-width: 740px) 114px, 156px"
            quality={85}
            priority
          />
        </a>
        <div className="tools">
          {data.manager && user ? (
            <>
              <a href="/account">
                <UserRound />
                <span>{h.profile}</span>
              </a>
              <a href="/admin" title="پنل مدیریت" className="adminQuickLink">
                <span>مدیریت</span>
              </a>
            </>
          ) : (
            <a href={data.manager ? "/admin" : "/account"}>
              <UserRound />
              <span>{data.manager ? "مدیریت" : user ? h.profile : h.signin}</span>
            </a>
          )}
          {h.favorites && (
            <a href="/favorites" title="علاقه‌مندی‌ها">
              <Heart />
            </a>
          )}
          <a
            href="/cart"
            title="سبد خرید"
            onClick={(e) => {
              e.preventDefault();
              tools.bag();
            }}
          >
            <ShoppingBag />
            <b>{fa(Object.values(cart).reduce((s, q) => s + q, 0))}</b>
          </a>
        </div>
      </header>
      {h.nav && (
        <nav>
          <Mega d={data} />
          <div className="wrap">
            {[
              { id: "", name: h.all },
              ...(h.customNav ? [] : categories.filter((c) => !c.parentId)),
            ].map((c) => (
              <a
                key={c.id}
                className={listing && route === c.id ? "active" : ""}
                href={c.id ? "/category/" + c.id : "/shop"}
              >
                <Icon name={c.name} />
                {c.name}
              </a>
            ))}
            {h.extra.map(
              (x, i) =>
                x.enabled !== false && (
                  <a key={i} href={x.value}>
                    {x.title}
                  </a>
                ),
            )}{" "}
          </div>
        </nav>
      )}
      {tools.ui}
      <main className={"wrap page-" + (page || "home")}>
        {!(page === "account" && (!user || query.manage === "1")) &&
          v.trail && <Crumb d={data} />}
        {page && <PageCover d={data} />}
        <Info d={data} />
        {["cart", "checkout", "pay"].includes(page) && (
          <CheckoutSteps
            step={page === "cart" ? 0 : page === "pay" ? 3 : user ? 2 : 1}
          />
        )}
        {listing && !home && (
          <Intro
            d={data}
            list={scoped}
            group={group}
            change={(v) => {
              G(v);
              I(0);
            }}
          />
        )}
        {page === "compare" ? compare.table : h.compare && compare.bar}
        {listing &&
          (home ? h.blocks : [{ value: "catalog", enabled: true }]).map(
            (block) =>
              block.enabled === false ? null : block.value === "shelves" ? (
                (!activeFilters ||
                  (h.stock && available && activeFilters === 1)) && (
                  <Shelves key="shelves" data={data} />
                )
              ) : block.value !== "catalog" ? (
                <Hero key={block.value} data={data} part={block.value} />
              ) : (
                <Fragment key="catalog">
                  <div className="bar" id="catalog">
                    {home ? (
                      <h2>
                        <i>✦</i>
                        {h.headline}
                      </h2>
                    ) : (
                      <h1>
                        <i>✦</i>
                        {(page && v.heading) ||
                          (page === "favorites"
                            ? "علاقه‌مندی‌ها"
                            : query.q
                              ? "نتایج «" + query.q + "»"
                              : collection?.title ||
                                category?.name ||
                                (page === "shop" ? h.all : h.headline))}
                      </h1>
                    )}
                    <div>
                      {(home || v.grid) && (
                        <GridChoice
                          cols={cols}
                          set={(v) => {
                            columns(v);
                            I(0);
                          }}
                        />
                      )}
                      {(home ||
                        v.sizes ||
                        v.colors ||
                        v.prices ||
                        v.available ||
                        v.discount) && (
                        <button
                          className="outline"
                          onClick={() => show(!filter)}
                        >
                          <SlidersHorizontal />
                          {h.filterLabel}
                          {activeFilters > 0
                            ? " (" + fa(activeFilters) + ")"
                            : ""}
                        </button>
                      )}
                      {(home || v.sorting) && (
                        <label className="outline">
                          <ArrowDownWideNarrow />
                          <select
                            aria-label="مرتب‌سازی"
                            value={sort}
                            onChange={(e) => {
                              sortBy(e.target.value);
                              I(0);
                            }}
                          >
                            {options([
                              ...(collection ? ["ترتیب مجموعه"] : []),
                              "جدیدترین",
                              "پربازدیدترین",
                              "پرفروش‌ترین",
                              "ارزان‌ترین",
                              "گران‌ترین",
                            ])}
                          </select>
                          <ChevronDown />
                        </label>
                      )}
                    </div>
                  </div>
                  {category &&
                    v.sub &&
                    categories
                      .filter((c) => c.parentId === route)
                      .map((c) => (
                        <a
                          className="outline"
                          key={c.id}
                          href={"/category/" + c.id}
                        >
                          {c.name}
                        </a>
                      ))}
                  <div className="chips">
                    {(home || v.showCount) && (
                      <span>{fa(items.length)} محصول</span>
                    )}
                    {chips
                      .filter(([v]) => v)
                      .map(([v, fn], i) => (
                        <button
                          key={i}
                          onClick={() => {
                            fn();
                            I(0);
                          }}
                        >
                          {v} ×
                        </button>
                      ))}
                  </div>
                  <div className={filter ? "listingExpanded" : "listingGrid"}>
                    {filter && (
                      <>
                        <button
                          className="shade"
                          aria-label="بستن فیلتر"
                          onClick={() => show(false)}
                        />
                        <div className="filters" onChange={() => I(0)}>
                          <button
                            className="filterClose"
                            onClick={() => show(false)}
                          >
                            بستن ×
                          </button>
                          {(home || v.sizes) && (
                            <select
                              value={size}
                              onChange={(e) => S(e.target.value)}
                            >
                              <option value="">
                                {home ? "همه سایزها" : v.sizeLabel}
                              </option>
                              {options(choices.map((v) => v.size))}
                            </select>
                          )}
                          {(home || v.colors) && (
                            <select
                              value={color}
                              onChange={(e) => C(e.target.value)}
                            >
                              <option value="">
                                {home ? "همه رنگ‌ها" : v.colorLabel}
                              </option>
                              {options(choices.map((v) => v.color))}
                            </select>
                          )}
                          {(home || v.prices) && (
                            <>
                              <input
                                type="number"
                                placeholder={home ? "از قیمت (تومان)" : v.low}
                                value={low}
                                onChange={(e) => L(e.target.value)}
                              />
                              <input
                                type="number"
                                placeholder={home ? "تا قیمت (تومان)" : v.high}
                                value={high}
                                onChange={(e) => H(e.target.value)}
                              />
                            </>
                          )}
                          {(home || v.available) && (
                            <label>
                              <input
                                type="checkbox"
                                checked={available}
                                onChange={(e) => stockOnly(e.target.checked)}
                              />{" "}
                              {home ? "فقط کالاهای موجود" : v.only}
                            </label>
                          )}
                          {(home || v.discount) && (
                            <label>
                              <input
                                type="checkbox"
                                checked={discount}
                                onChange={(e) => saleOnly(e.target.checked)}
                              />{" "}
                              {home ? "فقط تخفیف‌دارها" : v.sale}
                            </label>
                          )}
                          <button
                            className="primary"
                            onClick={() => show(false)}
                          >
                            نمایش {fa(items.length)} محصول
                          </button>
                          <button
                            onClick={() => {
                              G("");
                              stockOnly(false);
                              saleOnly(false);
                              S("");
                              C("");
                              H("");
                              L("");
                              I(0);
                            }}
                          >
                            {home ? "حذف فیلترها" : v.clear}
                          </button>
                        </div>
                      </>
                    )}
                    <div>
                      <div className={"cards columns" + cols}>
                        {items
                          .slice(safeIndex * perPage, (safeIndex + 1) * perPage)
                          .map((p, position) => {
                            const matching = color
                                ? p.images.filter((x) => x.color === color)
                                : [],
                              photos = matching.length ? matching : p.images;
                            return (
                              <article key={p.id}>
                                <a
                                  href={
                                    "/product/" +
                                    p.slug +
                                    (matching.length
                                      ? "?color=" + encodeURIComponent(color)
                                      : "")
                                  }
                                >
                                  <div className="photo">
                                    <ShopImage
                                      src={photos[0]?.url}
                                      alt={p.name}
                                      width={420}
                                      height={560}
                                      sizes="(max-width: 740px) 46vw, (max-width: 1000px) 30vw, 22vw"
                                      quality={72}
                                    />
                                    {h.second &&
                                      (!cards || v.second) &&
                                      photos[1] && (
                                        <ShopImage
                                          className="secondPhoto"
                                          src={photos[1].url}
                                          alt=""
                                          width={420}
                                          height={560}
                                          sizes="(max-width: 740px) 1px, 22vw"
                                          quality={70}
                                        />
                                      )}
                                  </div>
                                  <span className="folio">{String(safeIndex*perPage+position+1).padStart(2,"0")}</span>
                                  <h3>{p.name}</h3>
                                  {cost(p)}
                                </a>
                                {h.hearts && (!cards || v.heart) && heart(p.id)}
                                {(h.compare || h.quick) && (
                                  <div className="cardActions">
                                    {h.compare &&
                                      (!cards || v.compare) &&
                                      compare.button(p.id)}
                                    {h.quick && (!cards || v.quick) && (
                                      <button onClick={() => tools.quick(p)}>
                                        {h.quickLabel}
                                      </button>
                                    )}
                                  </div>
                                )}
                                {!p.variants.some((v) => v.stock) ? (
                                  <small>{h.unavailable}</small>
                                ) : p.sale ? (
                                  <small>
                                    {fa(
                                      Math.round(
                                        100 - (100 * p.sale) / p.price,
                                      ),
                                    )}
                                    ٪
                                  </small>
                                ) : null}
                              </article>
                            );
                          })}
                      </div>
                      {!items.length && (
                        <p>
                          {h.empty} <a href="/shop">{h.all}</a>
                        </p>
                      )}
                      <Pages
                        prev={home ? undefined : v.prev}
                        next={home ? undefined : v.next}
                        total={Math.ceil(items.length / perPage)}
                        index={safeIndex}
                        go={(n) => {
                          I(n);
                          document.getElementById("catalog")?.scrollIntoView();
                        }}
                      />
                    </div>
                  </div>
                </Fragment>
              ),
          )}
        {p && page === "product" && (
          <>
            {v.trail && (
              <div className="crumb">
                <a href="/">فروشگاه</a>
                {ancestorsOf(categories, p.categoryId).map((c) => (
                  <Fragment key={c.id}>
                    {" / "}
                    <a href={"/category/" + c.id}>{c.name}</a>
                  </Fragment>
                ))}
                {" / "}
                {p.name}
              </div>
            )}
            <div className="mobileTitle" aria-hidden="true">
              <strong>{p.name}</strong>
              {cost(p)}
            </div>
            <div className="split detail">
              <article>
                <Gallery
                  key={color}
                  zoom={v.zoom}
                  p={p}
                  color={color || p.variants[0]?.color}
                />
                {v.heart && heart(p.id)}
              </article>
              <section className="box">
                <div className="line">
                  {v.code && (
                    <span>
                      {v.codeText} <bdi>{p.slug}</bdi>
                    </span>
                  )}
                  {v.compare && compare.button(p.id)}
                </div>
                <h1>{p.name}</h1>
                {cost(p)}
                {v.savings && p.sale && (
                  <strong>
                    {v.saveText} {money(p.price - p.sale)}
                  </strong>
                )}
                {v.summary && <p>{p.summary}</p>}
                <div className="colors">
                  {v.colorText}{" "}
                  {Array.from(new Set(p.variants.map((v) => v.color))).map(
                    (c) => (
                      <button
                        key={c}
                        aria-pressed={c === (color || p.variants[0]?.color)}
                        onClick={() => {
                          C(c);
                          Q(1);
                          S("");
                        }}
                      >
                        <i
                          style={{
                            background:
                              swatches[c] ||
                              Object.entries(swatches).find(([k]) =>
                                c.includes(k),
                              )?.[1] ||
                              "#ddd",
                          }}
                        />
                        {c}
                      </button>
                    ),
                  )}
                </div>
                <div className="line">
                  <h3 id="sizes">{v.sizeText}</h3>
                  {v.chart && (
                    <Chart
                      p={p}
                      size={size}
                      guide={v.guide}
                      measure={v.measure}
                      tip={v.tip}
                    />
                  )}
                </div>
                {p.variants
                  .filter((v) => v.color === (color || p.variants[0]?.color))
                  .map((v) => (
                    <button
                      key={v.id}
                      aria-pressed={size === v.size}
                      data-size={v.size}
                      className={size === v.size ? "primary" : "outline"}
                      disabled={!v.stock}
                      onClick={() => {
                        S(v.size);
                        Q(1);
                        setSizeAlert(false);
                      }}
                    >
                      {v.size}
                    </button>
                  ))}
                {sizeAlert && !chosen && (
                  <p className="sizeAlert" role="alert">
                    لطفاً ابتدا سایز مورد نظر را انتخاب کنید.
                  </p>
                )}
                <p>
                  {chosen
                    ? v.stockNumber
                      ? "موجودی " + fa(chosen.stock)
                      : "موجود"
                    : v.choose}
                </p>
                {chosen && (
                  <div className="line">
                    <div className="qty">
                      <button
                        aria-label="افزایش تعداد"
                        disabled={
                          quantity + (cart[chosen.id] || 0) >=
                          Math.min(chosen.stock, 50)
                        }
                        onClick={() => Q(quantity + 1)}
                      >
                        <Plus />
                      </button>
                      {fa(quantity)}
                      <button
                        aria-label="کاهش تعداد"
                        disabled={quantity === 1}
                        onClick={() => Q(quantity - 1)}
                      >
                        <Minus />
                      </button>
                    </div>
                    {money(quantity * price(p))}
                  </div>
                )}
                <button
                  ref={buyBtnRef}
                  className="primary buy"
                  disabled={buyDisabled}
                  onClick={handleBuy}
                >
                  <span>{chosen ? v.buy : v.pick}</span>
                  <span className="dockPrice">
                    {money(price(p) * quantity)}
                  </span>
                </button>
                {(v.cartLink || v.returnLink) && (
                  <p className="detailLinks">
                    {v.cartLink && <a href="/cart">{v.cartLink}</a>}
                    {v.returnLink && <a href="/returns">{v.returnLink}</a>}
                  </p>
                )}
                <Details p={p} d={data} />
                {v.spec && (
                  <>
                    <h3>{v.specTitle}</h3>
                    <table className="specs">
                      <tbody>
                        {[
                          [v.fabric, p.fabric],
                          [v.length, p.length],
                          [v.weight, p.weight],
                          [v.wash, p.wash],
                        ].map(
                          ([k, v]) =>
                            v && (
                              <tr key={k}>
                                <th>{k}</th>
                                <td>{v}</td>
                              </tr>
                            ),
                        )}
                      </tbody>
                    </table>
                  </>
                )}
                {v.brand && <p>برند {p.brand}</p>}
                {v.features && <p>{p.features}</p>}
                {v.body && <p>{p.description}</p>}
                {v.reviews && (
                  <>
                    <h3>
                      {v.reviewTitle} ({fa(p.reviews.length)})
                    </h3>
                    {p.reviews.map((r) => (
                      <div className="reviewItem" key={r.id}>
                        {r.verified && <b>خریدار تأییدشده • </b>}
                        {r.photo && (
                          <ShopImage
                            width={125}
                            height={125}
                            sizes="125px"
                            quality={72}
                            src={r.photo}
                            alt="عکس مشتری"
                          />
                        )}
                        {r.question
                          ? "پرسش • "
                          : r.rating && "★".repeat(r.rating)}{" "}
                        {r.body}
                        {r.answer && (
                          <blockquote>
                            {v.reply} • {r.answer}
                          </blockquote>
                        )}
                      </div>
                    ))}
                    {user ? (
                      <form
                        className="reviewForm"
                        onSubmit={async (e) => {
                          await review(e, p.id);
                        }}
                      >
                        <Stars required={!isQuestion} />
                        {v.ask && (
                          <label className="reviewCheck">
                            <input
                              type="checkbox"
                              name="question"
                              checked={isQuestion}
                              onChange={(e) => setIsQuestion(e.target.checked)}
                            />
                            <span>پرسش درباره سایز، رنگ یا جنس</span>
                          </label>
                        )}
                        {v.photos && (
                          <label className="reviewUpload">
                            <span>عکس اختیاری</span>
                            <input type="file" accept="image/*" name="photo" />
                          </label>
                        )}
                        <textarea name="body" required />
                        <button>{v.submit}</button>
                      </form>
                    ) : (
                      <a href="/account">{v.login}</a>
                    )}
                  </>
                )}
              </section>
            </div>
            {v.outfit && (
              <Outfit
                p={p}
                d={data}
                add={async (ids) => {
                  const next = { ...cart };
                  for (const id of ids) {
                    const v = variants.find((x) => x.id === id)!;
                    if ((next[id] || 0) >= Math.min(v.stock, 50))
                      return alert("موجودی کافی نیست");
                    next[id] = (next[id] || 0) + 1;
                  }
                  await update(next);
                  tools.bag();
                }}
              />
            )}
            {v.related &&
              (v.similarIds
                ? picks(products, v.similarIds, p.id).length > 0
                : products.some(
                    (x) => x.categoryId === p.categoryId && x.id !== p.id,
                  )) && (
                <section className="related">
                  <h2>{v.similar}</h2>
                  <div className="cards">
                    {(v.similarIds
                      ? picks(products, v.similarIds, p.id)
                      : products.filter(
                          (x) => x.categoryId === p.categoryId && x.id !== p.id,
                        )
                    )
                      .slice(0, v.limit)
                      .map((x) => (
                        <article key={x.id}>
                          <a href={"/product/" + x.slug}>
                            <div className="photo">
                              <ShopImage
                                src={x.images[0]?.url}
                                alt={x.name}
                                width={360}
                                height={480}
                                sizes="(max-width: 740px) 46vw, 22vw"
                                quality={72}
                              />
                            </div>
                            <h3>{x.name}</h3>
                            {cost(x)}
                          </a>
                          {v.compare && compare.button(x.id)}
                        </article>
                      ))}
                  </div>
                </section>
              )}
            {v.floatingBuy && (
              <div
                className={
                  "floatingBuyBar" + (showFloatingBuy ? " visible" : "")
                }
                aria-hidden={!showFloatingBuy}
              >
                <div className="floatingBuyInfo">
                  {p.images[0]?.url && (
                    <ShopImage
                      src={p.images[0].url}
                      alt={p.name}
                      width={44}
                      height={54}
                      sizes="44px"
                      quality={70}
                    />
                  )}
                  <div>
                    <strong>{p.name}</strong>
                    <span>
                      {chosen
                        ? `${chosen.color} • سایز ${chosen.size}${quantity > 1 ? ` × ${fa(quantity)}` : ""}`
                        : `${color || p.variants[0]?.color || ""} • ${v.choose}`}
                    </span>
                  </div>
                </div>
                <div className="floatingBuyActions">
                  <strong className="floatingBuyPrice">
                    {money(price(p) * quantity)}
                  </strong>
                  <button
                    type="button"
                    className="primary floatingBuyBtn"
                    disabled={buyDisabled}
                    tabIndex={showFloatingBuy ? 0 : -1}
                    onClick={handleBuy}
                  >
                    <ShoppingBag size={18} />
                    <span>{chosen ? v.buy : v.pick}</span>
                  </button>
                </div>
              </div>
            )}
          </>
        )}
        {page === "product" && p && <Shelves data={data} p={p} />}
        {["cart", "checkout"].includes(page) &&
          (page === "checkout" && !user ? (
            login
          ) : (
            <div className="checkoutShell">
              <div className="checkoutMain">
                <section className="box checkoutCard">
                  <div className="checkoutHead">
                    <h1>{page === "cart" ? v.cart : v.checkout}</h1>
                    {!!rows.length && (
                      <span className="checkoutCount">
                        {fa(rows.reduce((n, item) => n + cart[item.id], 0))}{" "}
                        کالا
                      </span>
                    )}
                  </div>
                  {!cartReady && (
                    <p className="mutedText" style={{ paddingBlock: 16 }}>
                      در حال بارگذاری سبد خرید…
                    </p>
                  )}
                  {cartReady && !rows.length && (
                    <div className="emptyList">
                      <ShoppingBag />
                      <p>سبد خرید شما در حال حاضر خالی است.</p>
                      <Link href="/shop">{v.emptyBag} ←</Link>
                    </div>
                  )}
                  <div className="bagList">
                    {rows.map((v) => (
                      <div key={v.id} className="bagRow">
                        <img
                          className="bagThumb"
                          src={v.p.images[0]?.url || "/brand.webp"}
                          alt={v.p.name}
                        />
                        <div className="bagInfo">
                          <Link
                            href={"/product/" + v.p.slug}
                            className="bagTitle"
                          >
                            {v.p.name}
                          </Link>
                          <small>
                            {v.color} • سایز {v.size}
                          </small>
                          <strong>{money(price(v.p) * cart[v.id])}</strong>
                          {v.stock <= 0 ? (
                            <span className="bagWarn">
                              این کالا ناموجود شده است؛ لطفاً از سبد حذف کنید.
                            </span>
                          ) : cart[v.id] > v.stock ? (
                            <span className="bagWarn">
                              موجودی فعلی این تنوع {fa(v.stock)} عدد است؛ تعداد
                              را کاهش دهید.
                            </span>
                          ) : null}
                        </div>
                        <div className="bagControls">
                          <div className="qty">
                            {[1, -1].map((n) => (
                              <button
                                key={n}
                                aria-label={n === 1 ? "افزایش" : "کاهش"}
                                disabled={
                                  n === 1 &&
                                  cart[v.id] >= Math.min(v.stock, 50)
                                }
                                onClick={() => {
                                  const next = { ...cart };
                                  next[v.id] += n;
                                  if (!next[v.id]) delete next[v.id];
                                  void update(next).catch(() => {});
                                }}
                              >
                                {n === 1 ? <Plus /> : <Minus />}
                              </button>
                            ))}
                            <b>{fa(cart[v.id])}</b>
                          </div>
                          <button
                            type="button"
                            className="addrDangerBtn"
                            aria-label="حذف از سبد"
                            onClick={() => {
                              const next = { ...cart };
                              delete next[v.id];
                              void update(next).catch(() => {});
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {page === "checkout" && !!rows.length && (
                  <section className="box checkoutCard">{addresses}</section>
                )}

                {!!rows.length && (
                  <section className="box checkoutCard">
                    <fieldset className="shipping-list clean">
                      <legend>
                        <Truck size={18} />
                        انتخاب شیوه ارسال
                      </legend>
                      {!shipping.length && (
                        <p className="addrError">
                          در حال حاضر روش ارسال فعالی ثبت نشده است.
                        </p>
                      )}
                      {shipping.map((s) => {
                        const allowed = shippingAllowedForAddress(
                          s,
                          selectedAddress,
                        );
                        const cost = shippingFeeFor(
                          sum,
                          s,
                          Number(settings.free),
                        );
                        const checked = activeShipId === s.id;
                        return (
                          <label
                            key={s.id}
                            className={
                              "shipCard" +
                              (checked ? " shipSelected" : "") +
                              (!allowed ? " shipDisabled" : "")
                            }
                          >
                            <input
                              type="radio"
                              name="shipping"
                              value={s.id}
                              checked={checked}
                              disabled={!allowed}
                              onChange={() => F(s.id)}
                            />
                            <span className="shipInfo">
                              <span className="shipTitle">
                                <strong>{s.id}</strong>
                                {s.eta && <small>{s.eta}</small>}
                              </span>
                              {s.description && (
                                <span className="shipDesc">{s.description}</span>
                              )}
                              {s.cities && (
                                <span className="shipScope">
                                  {allowed
                                    ? "محدوده ارسال: " + s.cities
                                    : "فقط برای " + s.cities + " فعال است"}
                                </span>
                              )}
                            </span>
                            <span className="shipPrice">
                              {cost === 0 ? (
                                <>
                                  <b>رایگان</b>
                                  {s.fee > 0 && <del>{fa(s.fee)}</del>}
                                </>
                              ) : (
                                <b>{money(cost)}</b>
                              )}
                            </span>
                          </label>
                        );
                      })}
                    </fieldset>
                  </section>
                )}

                {page === "checkout" && !!rows.length && user && !user.phoneVerified && (
                  <section className="box checkoutCard">
                    <PhoneVerifyCard u={user} />
                  </section>
                )}

                {page === "checkout" && !!rows.length && (
                  <section className="box checkoutCard">
                    <div className="checkoutSubGrid">
                      <div>
                        <h3>کد تخفیف</h3>
                        <form
                          className="couponRow"
                          onSubmit={async (e) => {
                            const formData = fields(e);
                            const code = String(formData.id || "").trim();
                            setCouponError("");
                            if (!code) {
                              setCouponError("لطفاً کد تخفیف را وارد کنید.");
                              return;
                            }
                            setCouponBusy(true);
                            try {
                              const res = await fetch("/api", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ op: "coupon", id: code }),
                              });
                              const result = await res.json().catch(() => ({}));
                              if (!res.ok) {
                                setCouponError(
                                  result.error || "کد تخفیف معتبر نیست.",
                                );
                                return;
                              }
                              K(result);
                            } catch {
                              setCouponError(
                                "ارتباط با سرور برقرار نشد. دوباره تلاش کنید.",
                              );
                            } finally {
                              setCouponBusy(false);
                            }
                          }}
                        >
                          <input
                            name="id"
                            dir="ltr"
                            placeholder={v.promo}
                            onChange={() => {
                              if (couponError) setCouponError("");
                            }}
                          />
                          <button className="outline" disabled={couponBusy}>
                            {couponBusy ? "بررسی…" : v.apply}
                          </button>
                        </form>
                        {couponError && (
                          <p className="addrError" role="alert">
                            {couponError}
                          </p>
                        )}
                        {coupon.id && totals.discount > 0 && (
                          <div className="couponAppliedRow">
                            <span className="couponApplied">
                              کد {coupon.id} ({fa(coupon.percent)}٪) اعمال شد:{" "}
                              {money(totals.discount)}
                            </span>
                            <button
                              type="button"
                              className="addrDangerBtn"
                              onClick={() => {
                                K({ id: "", percent: 0 });
                                setCouponError("");
                              }}
                            >
                              حذف کد
                            </button>
                          </div>
                        )}
                      </div>
                      <fieldset className="gateway-list clean">
                        <legend>{v.gateway}</legend>
                        <div className="gatewayGrid">
                          {data.gateways.map((g) => (
                            <label
                              key={g.id}
                              className={
                                "gatewayCard" +
                                (gateway === g.id ? " on" : "")
                              }
                            >
                              <input
                                type="radio"
                                name="gateway"
                                checked={gateway === g.id}
                                onChange={() => setGateway(g.id)}
                              />
                              <span>{g.label}</span>
                            </label>
                          ))}
                        </div>
                        {!gateway && <p className="addrError">{v.noGateway}</p>}
                      </fieldset>
                    </div>
                  </section>
                )}
              </div>

              {!!rows.length && (
                <aside className="checkoutAside">
                  <section className="box checkoutCard stickySummary">
                    <h2>{v.orderSummary}</h2>
                    <Progress sum={sum} threshold={Number(settings.free)} />
                    <div className="summaryRows">
                      <div>
                        <span>{v.subtotal}</span>
                        <strong>{money(sum)}</strong>
                      </div>
                      {totals.discount > 0 && (
                        <div className="summaryDisc">
                          <span>تخفیف</span>
                          <strong>− {money(totals.discount)}</strong>
                        </div>
                      )}
                      <div>
                        <span>
                          هزینه ارسال{" "}
                          {activeShipping ? `(${activeShipping.id})` : ""}
                        </span>
                        <strong>
                          {effectiveShipFee === 0
                            ? "رایگان"
                            : money(effectiveShipFee)}
                        </strong>
                      </div>
                      <div className="summaryGrand">
                        <span>{v.total}</span>
                        <strong>{money(totals.total)}</strong>
                      </div>
                    </div>
                    {page === "cart" ? (
                      <Link
                        href="/checkout"
                        className={
                          "primary fullBtn" + (hasStockIssue ? " disabled" : "")
                        }
                        onClick={(e) => {
                          if (hasStockIssue) {
                            e.preventDefault();
                            alert(
                              "موجودی یکی از کالاهای سبد تغییر کرده است. لطفاً ابتدا تعداد آن را اصلاح یا حذف کنید.",
                            );
                          }
                        }}
                      >
                        {v.continue}
                      </Link>
                    ) : (
                      <>
                        <button
                          className="primary fullBtn"
                          disabled={
                            !user?.phoneVerified ||
                            !address ||
                            !addressReady ||
                            hasStockIssue ||
                            busy ||
                            !activeShipId ||
                            !gateway
                          }
                          onClick={async () => {
                            B(true);
                            try {
                              location.href = (
                                await send("checkout", {
                                  gateway,
                                  address,
                                  phone: selectedAddress?.phone,
                                  shipping: activeShipId,
                                  cart,
                                  total: totals.total,
                                  coupon: coupon.id,
                                })
                              ).url;
                            } catch {
                            } finally {
                              B(false);
                            }
                          }}
                        >
                          {busy ? "در حال انتقال به درگاه…" : v.pay}
                        </button>
                        {user && !user.phoneVerified && (
                          <small className="payHint">
                            برای ثبت سفارش، ابتدا شماره موبایل خود را در کادر بالا با کد پیامکی تأیید کنید.
                          </small>
                        )}
                        {hasStockIssue && (
                          <small className="payHint">
                            موجودی یکی از کالاهای سبد کمتر از تعداد انتخابی است.
                            ابتدا آن را اصلاح یا حذف کنید.
                          </small>
                        )}
                        {(!address || !addressReady) && (
                          <small className="payHint">
                            برای ادامه پرداخت، نشانی کامل همراه با شماره موبایل
                            و کد پستی ۱۰ رقمی را ثبت یا تکمیل کنید.
                          </small>
                        )}
                        {address && addressReady && !activeShipId && (
                          <small className="payHint">
                            روش ارسال فعالی برای استان/شهر انتخاب‌شده موجود
                            نیست.
                          </small>
                        )}
                      </>
                    )}
                  </section>
                </aside>
              )}
            </div>
          ))}
        {page === "pay" && (() => {
          const pendingOrder = data.payOrder;
          return (
            <section className="box narrow">
              <h2>پرداخت آزمایشی</h2>
              <p>
                {route?.startsWith("mock-zibal-") ? "زیبال" : "زرین‌پال"} • پولی
                برداشت نمی‌شود.
              </p>
              {pendingOrder && (
                <div className="paySummary">
                  <div>
                    <span>شماره سفارش</span>
                    <strong dir="ltr">
                      #{(pendingOrder.publicCode || pendingOrder.id).slice(-8).toUpperCase()}
                    </strong>
                  </div>
                  <div>
                    <span>گیرنده</span>
                    <strong>{pendingOrder.recipient}</strong>
                  </div>
                  <div>
                    <span>مبلغ قابل پرداخت</span>
                    <strong>{money(pendingOrder.total)}</strong>
                  </div>
                </div>
              )}
              <button
                className="primary"
                disabled={busy}
                onClick={async () => {
                  B(true);
                  try {
                    const r = await send("mock", { authority: route });
                    location.href = "/account?paid=" + r.id;
                  } catch {
                    B(false);
                  }
                }}
              >
                {busy ? "در حال تأیید…" : "تأیید پرداخت آزمایشی"}
              </button>{" "}
              <a href="/cart">{v.cancel}</a>
            </section>
          );
        })()}
        {page === "tracking" && <Track copy={v} />}
        {page === "account" &&
          (!user || query.manage === "1" || query.auth === "reset" ? (
            login
          ) : (
            <AccountPanel
              data={data}
              likes={likes}
              add={async (id) => {
                const v = variants.find((x) => x.id === id);
                if (!v || (cart[id] || 0) >= Math.min(v.stock, 50))
                  return alert("موجودی کافی نیست");
                await update({ ...cart, [id]: (cart[id] || 0) + 1 });
                location.assign("/cart");
              }}
            />
          ))}
        {legal[page] && (
          <section className="box">
            <h1>{v.pageTitle || legal[page][0]}</h1>
            {settings[page] || legal[page][1]}
            {page === "returns" && (
              <p>
                {v.returnHelp} <a href="/account">سفارش‌های من ←</a>
              </p>
            )}
          </section>
        )}
        {page && v.after && (
          <section className="box innerAfter">{v.after}</section>
        )}
      </main>
      <Footer d={data} />
    </>
  );
}
