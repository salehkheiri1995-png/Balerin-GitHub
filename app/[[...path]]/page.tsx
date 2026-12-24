import {prefs,pages} from "../../interior";import { loadStore } from "../../data";
import { loadPayment } from "../../payment-config";
import { db, identity, catalog, site, limit } from "../../lib";
import Store from "../store";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
type Props = {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string>>;
};
export async function generateMetadata({ params }: Props) {
  const [page, key] = (await params).path || [];
if(!page||!Object.hasOwn(pages,page))return {}
const item=page==="product"&&key?await db.product.findFirst({where:{slug:key,active:true}}):null
const root="inside."+page
const settings=await db.setting.findMany({where:{id:{in:[root,root+"."+(item?.id||key)]}}})
const v=prefs(Object.fromEntries(settings.map(x=>[x.id,x.value])),page,item?.id||key)
const label=item?.name||(page==="category"&&key?(await db.category.findUnique({where:{id:key}}))?.name:page==="collection"&&key?(await db.content.findFirst({where:{id:key,active:true}}))?.title:null)||pages[page]
return {title:v.seo||label+" | بوتیک بالرین",description:v.description||item?.summary||v.intro||undefined,...(item?{alternates:{canonical:"/product/"+item.slug}}:{})}
}
export default async function Page({ params, searchParams }: Props) {
  const [page = "", key, extra] = (await params).path || [],
    query = await searchParams;
  if (
    (page === "pay" && !(await loadPayment()).simulate) ||
    extra ||
    ![
      "",
      "product",
      "category",
      "cart",
      "account",
      "social",
      "favorites",
      "blog",
      "about",
      "contact",
      "shipping",
      "faq",
      "guide",
      "tracking",
      "collection",
      "shop",
      "compare",
      "checkout",
      "pay",
      "terms",
      "privacy",
      "returns",
    ].includes(page)
  )
    notFound();
  if (query.q)
    await limit(
      "search" + ((await headers()).get("x-real-ip") || "local"),
      120,
      60,
    );
  const uid = (await identity())?.userId;
  const store = await loadStore(uid, page, key || "", query);
  const { products, categories } = store;
  const p = products.find((x) => x.slug === key);
  if (
    (key &&
      !["category", "product", "blog", "collection", "pay"].includes(page)) ||
    (page === "collection" &&
      !store.content.some(
        (x) => x.id === key && ["collection", "campaign"].includes(x.kind),
      )) ||
    (page === "blog" &&
      key &&
      !store.content.some((x) => x.id === key && x.kind === "post")) ||
    (page === "product" && !p) ||
    (page === "category" && !categories.some((c) => c.id === key))
  )
    notFound();
  const data = { ...store, page, route: key || "", query };
  return (
    <>
      {p && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Product",
              name: p.name,
              image: p.images.map((i) => new URL(i.url, site).href),
              description: p.summary,
              offers: {
                "@type": "Offer",
                priceCurrency: "IRR",
                price: (p.sale ?? p.price) * 10,
                availability:
                  "https://schema.org/" +
                  (p.variants.some((v) => v.stock) ? "InStock" : "OutOfStock"),
                url: site + "/product/" + p.slug,
              },
            }).replaceAll("<", "\\u003c"),
          }}
        />
      )}
      <Store data={data} />
    </>
  );
}
export type Data = Parameters<typeof Store>[0]["data"];
