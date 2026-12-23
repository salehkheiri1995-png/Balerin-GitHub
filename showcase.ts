export const defaults: Record<string, string> = {
  پرفروش: "پرفروش‌ترین‌ها",
  تخفیف: "تخفیف‌های ویژه",
  شارژ: "دوباره موجود شد",
  بازدید: "آخرین بازدیدهای شما",
};
export type Row = {
  key: string;
  title: string;
  visible: boolean;
  menu: boolean;
  limit: number;
  cover: boolean;
  cta: string;
};
type Entry = { id: string; kind: string; title: string };
export function layout(settings: Record<string, string>, content: Entry[]) {
  const groups = content.filter((c) =>
    ["collection", "campaign"].includes(c.kind),
  );
  const keys = (settings.sections || "کالکشن،پرفروش،تخفیف،شارژ")
    .split(/[,،]/)
    .map((x) => x.trim())
    .concat("بازدید")
    .flatMap((k) => (k === "کالکشن" ? groups.map((c) => c.id) : [k]));
  const saved: Row[] = JSON.parse(settings.showcase || "[]");
  return [...new Set([...saved.map((r) => r.key), ...keys])]
    .filter((k) => keys.includes(k))
    .map((key) => {
      const row = saved.find((r) => r.key === key);
      return {
        key,
        title:
          groups.find((c) => c.id === key)?.title ||
          row?.title ||
          defaults[key],
        visible: row?.visible ?? true,
        menu: row?.menu ?? true,
        limit: row?.limit ?? 8,
        cover: row?.cover ?? false,
        cta: row?.cta || "دیدن همه",
      };
    });
}
export function inMenu(settings: Record<string, string>, id: string) {
  return !(JSON.parse(settings.showcase || "[]") as Row[]).some(
    (r) => r.key === id && !r.menu,
  );
}
export function ranked<T extends { slug: string }>(items: T[], codes: string) {
  if (!codes) return items;
  const order = new Map(codes.split(/[,،\s]+/).map((key, i) => [key, i]));
  return items
    .filter((x) => order.has(x.slug))
    .sort((a, b) => order.get(a.slug)! - order.get(b.slug)!);
}
