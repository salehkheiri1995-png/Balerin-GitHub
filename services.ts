import { db, check, limit, dev } from "./lib";
import { z } from "zod";
import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
export async function reviewPhoto(req: Request, userId: string) {
  await limit("photo" + userId, 6, 3600);
  const data = Buffer.from(await req.arrayBuffer());
  check(data.length <= 5 * 1024 * 1024);
  const image = await sharp(data, { limitInputPixels: 18000000 })
    .rotate()
    .resize({ width: 1200, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();
  await mkdir("uploads", { recursive: true });
  const name = randomUUID() + ".webp";
  await writeFile("uploads/" + name, image);
  return "/media/" + name;
}
export async function publicTrack(code: string) {
  await limit("track:" + code, 20, 60);
  const order = await db.order.findUnique({
    where: {
      publicCode: z
        .string()
        .regex(/^[0-9a-f]{24}$/)
        .parse(code),
    },
    select: { status: true, shipping: true, tracking: true },
  });
  check(order, "کد پیگیری پیدا نشد");
  return order;
}
export const returnStates = [
  "ثبت شده",
  "تأیید اولیه",
  "دریافت کالا",
  "بازپرداخت ثبت شد",
  "رد شده",
];
export async function requestReturn(userId: string, b: unknown) {
  const { orderId, reason, method } = z
    .object({
      orderId: z.string().min(1),
      reason: z.string().trim().min(5).max(700),
      method: z.enum(["بازگشت به حساب خریدار", "اعتبار خرید", "تعویض کالا"]),
    })
    .parse(b);
  await db.order.findFirstOrThrow({
    where: {
      id: orderId,
      userId,
      status: { in: ["ارسال‌شده", "تحویل‌شده"] },
      payment: { reference: { not: null } },
    },
  });
  await db.returnCase.create({ data: { orderId, reason, method } });
  return {};
}
