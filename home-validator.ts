import { z } from "zod";
import {
  base,
  blockNames,
  Home,
  pictures,
  sorts,
  destination,
  imagePath,
} from "./homepage";
export function validateHome(raw: string) {
  const src = z
    .record(z.string(), z.unknown())
    .parse(JSON.parse(z.string().max(150000).parse(raw)));
  const pairs = Object.entries(base).map(([k, v]) => {
    const x = src[k];
    if (Array.isArray(v)) {
      const list = z
        .array(
          z.object({
            title: z.string().trim().min(1).max(140),
            value: z.string().trim().min(1).max(1200),
            icon: z
              .enum(["truck", "size", "return", "heart", "bag"])
              .optional(),
            image: z.string().max(600).regex(imagePath).optional(),
            enabled: z.boolean().optional(),
          }),
        )
        .max(60)
        .parse(x);
      if (k === "blocks") {
        if (
          list.length !== 4 ||
          Object.keys(blockNames).some(
            (id) => !list.some((r) => r.value === id),
          )
        )
          throw Error();
      } else if (k !== "questions")
        for (const r of list) {
          z.string().regex(destination).parse(r.value);
          if (k === "circles" && !r.image) throw Error();
        }
      return [k, list];
    }
    if (typeof v === "boolean") return [k, z.boolean().parse(x)];
    if (typeof v === "number")
      return [
        k,
        z
          .number()
          .int()
          .min(0)
          .max(60)
          .refine((n) =>
            k === "columns"
              ? [2, 3, 4].includes(n)
              : k === "interval"
                ? n !== 1
                : true,
          )
          .parse(x),
      ];
    const value = z
      .string()
      .trim()
      .max(k.startsWith("dock") ? 14 : 600)
      .parse(x);
    if (
      [
        "logo",
        "footLogo",
        "icon",
        "headline",
        "seo",
        "all",
        "helpTitle",
        "quickLabel",
        "filterLabel",
        "subscribe",
        "mega",
      ].includes(k) &&
      !value
    )
      throw Error();
    if (pictures.includes(k) && value) z.string().regex(imagePath).parse(value);
    if (k === "stripHref" && value) z.string().regex(destination).parse(value);
    if (k === "instagram" && value)
      z.string()
        .url()
        .regex(/^https:\/\//)
        .parse(value);
    if (k === "email" && value) z.string().email().parse(value);
    if (k === "phone" && value)
      z.string()
        .regex(/^[+\d۰-۹ ()-]+$/)
        .parse(value);
    if (k === "sort" && !sorts.includes(value)) throw Error();
    if (["stripColor", "stripText", "footColor", "footText"].includes(k))
      z.string()
        .regex(/^#[a-f0-9]{6}$/i)
        .parse(value);
    return [k, value];
  });
  return Object.fromEntries(pairs) as Home;
}
