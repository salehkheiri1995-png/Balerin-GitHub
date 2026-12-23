export const tones: Record<string, string> = {
  panel: "پس‌زمینه پنل بنر",
  paper: "پس‌زمینه سایت",
  ink: "متن اصلی",
  line: "خطوط و کادرها",
  top: "نوار اطلاع‌رسانی",
  topInk: "متن نوار",
  head: "سربرگ",
  headInk: "متن سربرگ",
  menu: "منوی دسته‌ها",
  menuInk: "متن منو",
  bannerInk: "متن بنر",
  action: "دکمه‌های اصلی",
  actionInk: "متن دکمه",
  tile: "کارت کالا",
  tileInk: "اسم کالا",
  price: "قیمت",
  badge: "نشان تخفیف",
  product: "بخش مشخصات محصول",
  productInk: "متن مشخصات",
  buy: "دکمه خرید",
  rail: "ردیف‌های ویترین",
  railInk: "متن ویترین",
  dock: "نوار پایین موبایل",
  dockInk: "متن نوار موبایل",
  bottom: "پاورقی",
  bottomInk: "متن پاورقی",
};
export const structures: Record<string, [string, ...string[]]> = {
  banner: ["سبک بنر", "تصویر سراسری", "دو بخشی", "قاب شناور"],
  caption: ["متن کارت محصول", "راست‌چین", "وسط‌چین"],
  category: ["چیدمان دسته‌ها", "تصویر و عنوان", "کپسولی", "تصویر کشیده"],
  density: ["فاصله بین کالاها", "استاندارد", "فشرده", "باز"],
  card: ["سبک کارت", "ساده", "کادر‌دار", "سایه‌دار"],
  ratio: ["کادر تصویر", "عمودی", "مربع", "کشیده"],
  fit: ["نمایش عکس", "پر کردن کادر", "تصویر کامل"],
  circle: ["تصاویر دسته", "دایره", "مربع نرم", "مربع"],
  side: ["گالری در دسکتاپ", "سمت راست", "سمت چپ"],
  mobile: ["ستون موبایل", "دو ستون", "یک ستون"],
  hero: ["متن بنر در دسکتاپ", "راست", "وسط", "چپ"],
  bar: ["منوی دسکتاپ", "معمولی", "چسبان"],
};
export const defaultBrand = {
  brand: "بوتیک بالرین",
  tagline: "پوشاک و اکسسوری زنانه",
  color: "#65243b",
  font: "Vazirmatn",
  radius: "14",
  layout: "classic",
};
export type Design = typeof defaultBrand & {
  preset: string;
  tones: Record<string, string>;
  structure: Record<string, string>;
};
export function design(value: string): Design {
  return {
    ...defaultBrand,
    preset: "classic",
    tones: {},
    structure: {},
    ...JSON.parse(value || "{}"),
  };
}
export function variables(v: Design) {
  return {
    "--wine": v.color,
    "--shopRadius": v.radius + "px",
    "--shopWidth":
      v.layout === "wide"
        ? "1660px"
        : v.layout === "compact"
          ? "1110px"
          : "1380px",
    fontFamily: v.font + ",sans-serif",
    ...Object.fromEntries(
      Object.keys(tones)
        .filter((k) => v.tones[k])
        .map((k) => ["--skin-" + k, v.tones[k]]),
    ),
  };
}
export function flags(v: Design) {
  return Object.keys(structures)
    .map((k) => k + (v.structure[k] || 0))
    .join(" ");
}
