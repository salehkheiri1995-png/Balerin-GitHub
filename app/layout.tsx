import "@fontsource/vazirmatn/arabic-400.css";
import "@fontsource/vazirmatn/arabic-700.css";
import "./style.css";
import "./catalog.css";
import "./boutique.css";
import "./refine.css";
import "./panels.css";
import "./auth.css";
import "./workspace.css";
import "./home.css";
import "./skin.css";
import "./presets.css";
import "./looks.css";
import { Suspense, cache } from "react";
import NavProgress from "./nav-progress";
import { design, variables, flags } from "../theme-controls";
import { db, site } from "../lib";
import { homepage } from "../homepage";
export const dynamic = "force-dynamic";
const getShellSettings = cache(async () => {
  const rows = await db.setting.findMany({
    where: { id: { in: ["homepage", "theme"] } },
  });
  return Object.fromEntries(rows.map((r) => [r.id, r.value]));
});
export async function generateMetadata() {
  const map = await getShellSettings();
  const h = homepage({ homepage: map.homepage || "" });
  return {
    metadataBase: new URL(site),
    title: h.seo,
    description: h.description,
    icons: { icon: h.icon },
  };
}
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const map = await getShellSettings();
  const v = map.theme ? design(map.theme) : null;
  const style = v ? (variables(v) as React.CSSProperties) : undefined;
  return (
    <html lang="fa" dir="rtl">
      <body
        data-cut={v?.preset || "classic"}
        data-skin={v ? flags(v) : undefined}
        data-shop={v ? "yes" : undefined}
        style={style}
      >
        <Suspense fallback={null}>
          <NavProgress />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
