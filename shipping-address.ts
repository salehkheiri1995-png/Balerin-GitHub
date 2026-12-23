import { identifier, normalizeDigits } from "./identifier";

export const IRAN_PROVINCE_CITIES: readonly {
  name: string;
  cities: readonly string[];
}[] = [
  { name: "تهران", cities: ["تهران", "شهریار", "اسلام‌شهر", "ورامین", "پردیس", "قدس", "ملارد", "رباط‌کریم", "پاکدشت", "دماوند", "فیروزکوه", "قرچک", "پرند", "اندیشه", "باقرشهر", "کهریزک", "ری"] },
  { name: "البرز", cities: ["کرج", "فردیس", "کمال‌شهر", "ماهدشت", "محمدشهر", "نظرآباد", "هشتگرد", "اشتهارد", "طالقان", "ساوجبلاغ", "چهارباغ", "گرمدره"] },
  { name: "اصفهان", cities: ["اصفهان", "کاشان", "نجف‌آباد", "خمینی‌شهر", "شاهین‌شهر", "فولادشهر", "مبارکه", "گلپایگان", "نطنز", "اردستان", "نایین", "فلاورجان", "دولت‌آباد", "بهارستان", "تیران", "چادگان", "خور"] },
  { name: "فارس", cities: ["شیراز", "مرودشت", "جهرم", "فسا", "کازرون", "لار", "داراب", "استهبان", "سپیدان", "نورآباد", "اقلید", "آباده", "نی‌ریز", "زرقان", "صفاشهر", "سروستان", "قیر"] },
  { name: "خراسان رضوی", cities: ["مشهد", "نیشابور", "سبزوار", "تربت حیدریه", "قوچان", "کاشمر", "تربت جام", "گناباد", "چناران", "سرخس", "فریمان", "درگز", "خواف", "طرقبه", "شاندیز", "بردسکن"] },
  { name: "خراسان شمالی", cities: ["بجنورد", "شیروان", "اسفراین", "آشخانه", "جاجرم", "فاروج", "گرمه", "صفی‌آباد"] },
  { name: "خراسان جنوبی", cities: ["بیرجند", "قائن", "فردوس", "طبس", "نهبندان", "سرایان", "سربیشه", "درمیان"] },
  { name: "آذربایجان شرقی", cities: ["تبریز", "مراغه", "مرند", "اهر", "میانه", "سراب", "بناب", "جلفا", "عجب‌شیر", "آذرشهر", "هشترود", "شبستر", "اسکو", "کلیبر", "بستان‌آباد", "خسروشهر"] },
  { name: "آذربایجان غربی", cities: ["ارومیه", "خوی", "مهاباد", "میاندوآب", "سلماس", "بوکان", "نقده", "پیرانشهر", "ماکو", "تکاب", "شاهین‌دژ", "اشنویه", "سردشت"] },
  { name: "اردبیل", cities: ["اردبیل", "پارس‌آباد", "مشگین‌شهر", "خلخال", "گرمی", "بیله‌سوار", "نمین", "نیر", "سرعین"] },
  { name: "ایلام", cities: ["ایلام", "دهلران", "مهران", "ایوان", "آبدانان", "دره‌شهر", "سرابله", "بدره"] },
  { name: "بوشهر", cities: ["بوشهر", "برازجان", "بندر کنگان", "بندر دیلم", "گناوه", "خورموج", "اهرم", "عسلویه", "جم", "دشتستان"] },
  { name: "چهارمحال و بختیاری", cities: ["شهرکرد", "بروجن", "لردگان", "فارسان", "اردل", "کوهرنگ", "سامان", "بن"] },
  { name: "خوزستان", cities: ["اهواز", "آبادان", "خرمشهر", "دزفول", "شوشتر", "مسجدسلیمان", "بهبهان", "اندیمشک", "شوش", "بندر ماهشهر", "امیدیه", "ایذه", "رامهرمز", "هویزه", "هندیجان"] },
  { name: "زنجان", cities: ["زنجان", "ابهر", "خرمدره", "ماهنشان", "خدابنده", "ایجرود", "طارم", "سلطانیه"] },
  { name: "سمنان", cities: ["سمنان", "شاهرود", "دامغان", "گرمسار", "مهدی‌شهر", "سرخه", "آرادان", "ایوانکی"] },
  { name: "سیستان و بلوچستان", cities: ["زاهدان", "زابل", "ایرانشهر", "چابهار", "سراوان", "نیک‌شهر", "خاش", "کنارک", "سرباز", "میرجاوه", "راسک"] },
  { name: "قزوین", cities: ["قزوین", "تاکستان", "آبیک", "بوئین‌زهرا", "اقبالیه", "محمدیه", "آوج"] },
  { name: "قم", cities: ["قم", "جعفریه", "قنوات", "کهک", "سلفچگان"] },
  { name: "کردستان", cities: ["سنندج", "سقز", "مریوان", "بیجار", "قروه", "کامیاران", "دیواندره", "بانه", "دهگلان", "سروآباد"] },
  { name: "کرمان", cities: ["کرمان", "سیرجان", "رفسنجان", "جیرفت", "بم", "زرند", "شهربابک", "بردسیر", "کهنوج", "بافت", "انار", "راور"] },
  { name: "کرمانشاه", cities: ["کرمانشاه", "اسلام‌آباد غرب", "کنگاور", "سنقر", "صحنه", "هرسین", "پاوه", "جوانرود", "سرپل ذهاب", "قصرشیرین", "گیلانغرب"] },
  { name: "کهگیلویه و بویراحمد", cities: ["یاسوج", "گچساران", "دهدشت", "دوگنبدان", "لیکک", "باشت", "چرام"] },
  { name: "گلستان", cities: ["گرگان", "گنبد کاووس", "علی‌آباد کتول", "بندر ترکمن", "آق‌قلا", "کلاله", "کردکوی", "مینودشت", "آزادشهر", "گمیشان"] },
  { name: "گیلان", cities: ["رشت", "بندر انزلی", "لاهیجان", "لنگرود", "رضوانشهر", "تالش", "رودسر", "آستارا", "فومن", "صومعه‌سرا", "آستانه اشرفیه", "املش", "سیاهکل", "ماسال"] },
  { name: "لرستان", cities: ["خرم‌آباد", "بروجرد", "دورود", "کوهدشت", "الیگودرز", "ازنا", "پلدختر", "نورآباد", "سلسله", "دلفان"] },
  { name: "مازندران", cities: ["ساری", "بابلسر", "آمل", "بابل", "قائم‌شهر", "نوشهر", "چالوس", "تنکابن", "رامسر", "محمودآباد", "بهشهر", "نکا", "نور", "کلاردشت", "فریدونکنار"] },
  { name: "مرکزی", cities: ["اراک", "ساوه", "خمین", "محلات", "دلیجان", "تفرش", "شازند", "آشتیان", "زرندیه", "کمیجان"] },
  { name: "هرمزگان", cities: ["بندرعباس", "بندر لنگه", "قشم", "کیش", "میناب", "بندر خمیر", "حاجی‌آباد", "رودان", "جاسک", "پارسیان"] },
  { name: "همدان", cities: ["همدان", "ملایر", "نهاوند", "اسدآباد", "تویسرکان", "کبودرآهنگ", "رزن", "بهار", "لالجین"] },
  { name: "یزد", cities: ["یزد", "میبد", "اردکان", "مهریز", "بافق", "تفت", "اشکذر", "ابرکوه", "خاتم", "بهاباد"] },
];

export const IRAN_PROVINCES = IRAN_PROVINCE_CITIES.map((p) => p.name);

export function citiesOfProvince(province: string): readonly string[] {
  const norm = normalizeFa(province);
  return (
    IRAN_PROVINCE_CITIES.find((p) => normalizeFa(p.name) === norm)?.cities || []
  );
}

export type AddressParts = {
  recipient: string;
  phone: string;
  province: string;
  city: string;
  street: string;
  plaque: string;
  unit: string;
  postal: string;
};

export type ShippingRule = {
  id: string;
  fee: number;
  eta?: string;
  description?: string;
  cities?: string;
  active?: boolean;
  freeEligible?: boolean;
  freeOver?: number | null;
  sortOrder?: number;
};

export function normalizeFa(value: string) {
  return value
    .trim()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\u200c+/g, " ")
    .replace(/\s+/g, " ");
}

export function normalizeMobile(value: string) {
  const cleaned = identifier(value || "");
  return cleaned.includes("@") ? "" : cleaned;
}

export function isValidMobile(value: string) {
  return /^09\d{9}$/.test(normalizeMobile(value));
}

export function normalizePostal(value: string) {
  return normalizeDigits(value || "").replace(/[\s-]/g, "");
}

export function isValidPostal(value: string) {
  return /^\d{10}$/.test(normalizePostal(value));
}

export function formatStreetAddress(
  parts: Pick<AddressParts, "province" | "city" | "street" | "plaque" | "unit">,
) {
  const loc = [parts.province, parts.city].filter(Boolean).join("، ");
  const house = [
    parts.street,
    parts.plaque ? "پلاک " + parts.plaque : "",
    parts.unit ? "واحد " + parts.unit : "",
  ]
    .filter(Boolean)
    .join("، ");
  return [loc, house].filter(Boolean).join(" — ");
}

export function formatAddressDetail(parts: AddressParts) {
  const segments = [
    formatStreetAddress(parts),
    parts.postal ? "کد پستی: " + parts.postal : "",
    parts.recipient
      ? "گیرنده: " +
        parts.recipient +
        (parts.phone ? " (" + parts.phone + ")" : "")
      : parts.phone
        ? "تماس: " + parts.phone
        : "",
  ].filter(Boolean);
  return segments.join(" • ");
}

export function validateAddressInput(raw: Record<string, unknown>): AddressParts & {
  detail: string;
} {
  const strVal = (k: string) =>
    typeof raw[k] === "string" ? raw[k].trim() : "";
  const recipient = strVal("recipient");
  const phone = normalizeMobile(strVal("phone"));
  const province = normalizeFa(strVal("province"));
  const city = normalizeFa(strVal("city"));
  const street = strVal("street");
  const plaque = normalizeDigits(strVal("plaque")).slice(0, 20);
  const unit = normalizeDigits(strVal("unit")).slice(0, 20);
  const postal = normalizePostal(strVal("postal"));

  if (recipient.length < 2 || recipient.length > 60)
    throw Error("نام و نام خانوادگی گیرنده را کامل وارد کنید");
  if (!isValidMobile(phone))
    throw Error("شماره موبایل معتبر گیرنده الزامی است (مثال: 09123456789)");
  if (province.length < 2 || province.length > 40)
    throw Error("استان را انتخاب کنید");
  if (city.length < 2 || city.length > 40)
    throw Error("نام شهر را وارد کنید");
  if (street.length < 5 || street.length > 220)
    throw Error("نشانی دقیق (خیابان، محله، کوچه) باید حداقل ۵ حرف باشد");
  if (!isValidPostal(postal))
    throw Error("کد پستی معتبر ۱۰ رقمی بدون خط تیره الزامی است");

  const parts: AddressParts = {
    recipient,
    phone,
    province,
    city,
    street,
    plaque,
    unit,
    postal,
  };
  return { ...parts, detail: formatAddressDetail(parts) };
}

export function isAddressComplete(a?: Partial<AddressParts> | null) {
  if (!a) return false;
  return (
    (a.recipient || "").trim().length >= 2 &&
    isValidMobile(a.phone || "") &&
    (a.province || "").trim().length >= 2 &&
    (a.city || "").trim().length >= 2 &&
    (a.street || "").trim().length >= 5 &&
    isValidPostal(a.postal || "")
  );
}

export function defaultContactPhone(user?: {
  phone?: string;
  alternate?: string | null;
} | null) {
  if (!user) return "";
  if (user.phone && isValidMobile(user.phone)) return normalizeMobile(user.phone);
  if (user.alternate && isValidMobile(user.alternate))
    return normalizeMobile(user.alternate);
  return "";
}

export function resolveOrderPhone(opts: {
  explicitPhone?: string;
  addressPhone?: string;
  userPhone?: string;
  userAlternate?: string | null;
}) {
  if (opts.explicitPhone && opts.explicitPhone.trim()) {
    const m = normalizeMobile(opts.explicitPhone);
    if (!isValidMobile(m))
      throw Error("شماره موبایل تماس برای تحویل سفارش معتبر نیست");
    return m;
  }
  for (const candidate of [
    opts.addressPhone,
    opts.userPhone,
    opts.userAlternate,
  ]) {
    if (candidate && isValidMobile(candidate)) return normalizeMobile(candidate);
  }
  throw Error("برای ثبت سفارش وارد کردن شماره موبایل معتبر الزامی است");
}

export function shippingCityList(cities?: string) {
  if (!cities) return [];
  return cities
    .split(/[,،\n]+/)
    .map(normalizeFa)
    .filter(Boolean);
}

export function shippingAllowedForAddress(
  method: Pick<ShippingRule, "cities">,
  address?: { province?: string; city?: string; detail?: string } | null,
) {
  const allowed = shippingCityList(method.cities);
  if (!allowed.length || !address) return true;
  const prov = normalizeFa(address.province || "");
  const city = normalizeFa(address.city || "");
  const detail = normalizeFa(address.detail || "");
  return allowed.some(
    (token) =>
      (prov && (prov === token || prov.includes(token))) ||
      (city && (city === token || city.includes(token))) ||
      (!prov && !city && detail.includes(token)),
  );
}

export function shippingFeeFor(
  sum: number,
  method: Pick<ShippingRule, "fee" | "freeEligible" | "freeOver">,
  globalFreeThreshold: number,
) {
  if (method.fee <= 0) return 0;
  if (method.freeEligible === false) return method.fee;
  const threshold =
    method.freeOver && method.freeOver > 0
      ? method.freeOver
      : globalFreeThreshold;
  return threshold > 0 && sum >= threshold ? 0 : method.fee;
}
