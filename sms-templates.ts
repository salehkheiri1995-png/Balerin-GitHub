export const events = ["login", "order", "paid", "shipped", "stock"] as const;
export type SmsEvent = (typeof events)[number];
export type Template = { enabled: boolean; text: string };
export const examples = {
  code: "۱۲۳۴۵۶",
  order: "BL-1024",
  amount: "۵۲۵٬۰۰۰ تومان",
  tracking: "۲۴۱۰۱۰۲۳۴۵",
  product: "مانتوی لینن",
  color: "کرم",
  size: "M",
};
export type Token = keyof typeof examples;
export const labels: Record<Token, string> = {
  code: "کد ورود",
  order: "شماره سفارش",
  amount: "مبلغ با واحد",
  tracking: "رهگیری مرسوله",
  product: "نام محصول",
  color: "رنگ",
  size: "سایز",
};
export const definitions: Record<
  SmsEvent,
  { title: string; fields: Token[]; text: string }
> = {
  login: {
    title: "ورود",
    fields: ["code"],
    text: "بالرین | کد ورود شما {code} است. اعتبار کد ۲ دقیقه است. آن را در اختیار دیگران قرار ندهید.",
  },
  order: {
    title: "ثبت سفارش",
    fields: ["order", "amount"],
    text: "بالرین | سفارش {order} به مبلغ {amount} ثبت شد و در انتظار پرداخت است.",
  },
  paid: {
    title: "پرداخت موفق",
    fields: ["order", "amount"],
    text: "بالرین | پرداخت {amount} برای سفارش {order} تأیید شد.",
  },
  shipped: {
    title: "ارسال سفارش",
    fields: ["order", "tracking", "amount"],
    text: "بالرین | سفارش {order} ارسال شد. کد رهگیری مرسوله: {tracking}",
  },
  stock: {
    title: "موجود شدن محصول",
    fields: ["product", "color", "size"],
    text: "بالرین | {product}، رنگ {color}، سایز {size} دوباره موجود شد.",
  },
};
export function problem(event: SmsEvent, text: string, max = 480) {
  if (!text.trim() || text.length > max)
    return "متن باید بین ۱ تا " + max.toLocaleString("fa-IR") + " نویسه باشد.";
  const rest = definitions[event].fields.reduce(
    (s, f) => s.split("{" + f + "}").join(""),
    text,
  );
  if (/[{}]/.test(rest))
    return "متغیر نامعتبر است. از دکمه‌های زیر متن استفاده کنید.";
  if (event === "login" && !text.includes("{code}"))
    return "متن ورود باید شامل {code} باشد.";
  return "";
}
export function render(text: string, values: Partial<Record<Token, string>>) {
  return text.replace(/\{(\w+)\}/g, (_, k: Token) => values[k] || "ثبت نشده");
}
