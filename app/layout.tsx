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
import { design, variables, flags } from "../theme-controls";
import { db, site } from "../lib";
import { homepage } from "../homepage";
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const data = await db.setting.findUnique({ where: { id: "homepage" } });
  const h = homepage({ homepage: data?.value || "" });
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
  const raw = await db.setting.findUnique({ where: { id: "theme" } });
  const v = raw ? design(raw.value) : null;
  const style = v ? (variables(v) as React.CSSProperties) : undefined;
  return (
    <html lang="fa" dir="rtl">
      <body
        data-cut={v?.preset || "classic"}
        data-skin={v ? flags(v) : undefined}
        data-shop={v ? "yes" : undefined}
        style={style}
      >
        {children}
      </body>
    </html>
  );
}
