import { site } from "../lib";
export const dynamic = "force-dynamic";
export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/api",
        "/checkout",
        "/cart",
        "/account",
        "/pay",
        "/callback",
        "/invoice",
      ],
    },
    sitemap: site + "/sitemap.xml",
  };
}
