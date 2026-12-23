import type { Content } from "@prisma/client";
export function matches(c: Pick<Content, "codes">, slug: string) {
  return c.codes.split(/[,،\s]+/).includes(slug);
}
export function effective(
  p: { price: number; sale: number | null; slug: string },
  offers: Content[],
  now = Date.now(),
) {
  let value = p.sale ?? p.price;
  for (const c of offers)
    if (
      c.kind === "campaign" &&
      c.active &&
      c.starts &&
      c.ends &&
      +c.starts <= now &&
      now < +c.ends &&
      (!c.codes || matches(c, p.slug))
    )
      value = Math.min(value, Math.ceil((p.price * (100 - c.percent)) / 100));
  return value;
}
export function delivery(sum: number, fee: number, threshold: number) {
  return threshold > 0 && sum >= threshold ? 0 : fee;
}
