export const states = [
  "در انتظار پرداخت",
  "پرداخت‌شده",
  "در حال آماده‌سازی",
  "ارسال‌شده",
  "تحویل‌شده",
  "لغوشده",
];
export const fa = (n: number) => n.toLocaleString("fa-IR");
export const money = (n: number) => fa(n) + " تومان";
export function quote(sum: number, fee: number, percent: number) {
  const discount = Math.floor((sum * percent) / 100);
  return { discount, fee, total: sum - discount + fee };
}
