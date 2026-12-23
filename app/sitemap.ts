import { db, site } from "../lib";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  return [
    "",
    "terms",
    "shop",
    "about",
    "contact",
    "blog",
    "social",
    "guide",
    "faq",
    "shipping",
    ...(
      await db.content.findMany({
        where: { active: true, kind: { in: ["post", "collection"] } },
      })
    ).map((x) => (x.kind === "post" ? "blog/" : "collection/") + x.id),
    "privacy",
    "returns",
    ...(await db.category.findMany()).map((x) => "category/" + x.id),
    ...(await db.product.findMany({ where: { active: true } })).map(
      (x) => "product/" + x.slug,
    ),
  ].map((path) => ({ url: site + "/" + path }));
}
