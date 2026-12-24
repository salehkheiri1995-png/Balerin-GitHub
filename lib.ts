import { PrismaClient } from "@prisma/client";
import { cookies, headers } from "next/headers";
import Redis from "ioredis";
import { createHash, randomBytes } from "crypto";
import { z } from "zod";
const g = globalThis as any;
export const db: PrismaClient = (g.bdb ??= new PrismaClient());
export const dev = process.env.NODE_ENV === "development";
export const site = process.env.SITE || "http://localhost:3100";
export const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export const str = z.string().trim().min(1).max(300);
export function check(
  condition: unknown,
  msg = "اطلاعات واردشده معتبر نیست",
): asserts condition {
  if (!condition) throw Error(msg);
}
export async function identity(admin = false) {
  const raw = (await cookies()).get(admin ? "manager" : "sid")?.value;
  if (!raw) return null;
  const token = hash(raw);
  return db.session.findFirst({
    where: { ...(admin?{adminId:{not:null}}:{user:{blocked:false}}),token, expires: { gt: new Date() } },
    include: { user: true, admin: true },
  });
}
export async function login(id?: string, admin = false) {
  const jar = await cookies(),
    key = admin ? "manager" : "sid",
    token = randomBytes(32).toString("hex"),
    expires = new Date(Date.now() + (admin ? 8 : 720) * 3600000);
  await db.session.deleteMany({
    where: {
      OR: [
        { token: hash(jar.get(key)?.value || "") },
        ...(id
          ? [
              {
                ...(admin ? { adminId: id } : { userId: id }),
                expires: { lte: new Date() },
              },
            ]
          : []),
      ],
    },
  });
  if (!id) return jar.delete(key);
  await db.session.create({
    data: {
      token: hash(token),
      expires,
      ...(admin ? { adminId: id } : { userId: id }),
    },
  });
  jar.set(key, token, {
    expires,
    httpOnly: true,
    sameSite: "lax",
    secure: !dev,
    path: "/",
  });
}
export async function limit(key: string, max: number, seconds: number) {
  if (process.env.REDIS_URL) {
    const r: Redis = (g.bredis ??= new Redis(process.env.REDIS_URL, {
      maxRetriesPerRequest: 1,
    }));
    const count = await r.eval(
      "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end; return n",
      1,
      hash(key),
      seconds,
    );
    check(Number(count) <= max, "کمی بعد دوباره تلاش کنید");
  } else {
    check(dev);
    const m = (g.blimits ??= new Map()),
      now = Date.now(),
      entries = (m.get(key) || []).filter(
        (n: number) => now - n < seconds * 1000,
      );
    check(entries.length < max, "کمی بعد دوباره تلاش کنید");
    m.set(key, [...entries, now]);
  }
}
export async function clientIp() {
  return (await headers()).get("x-real-ip") || "local";
}
export async function guard(key: string) {
  const h = await headers();
  check(h.get("origin") === site);
  await limit(
    key + (h.get("x-real-ip") || "local"),
    key === "adminLogin" ? 10 : 90,
    60,
  );
}
export async function notify(id: string, event?: "order" | "paid" | "shipped") {
  const o = await db.order.findUniqueOrThrow({
    where: { id },
    include: { user: true },
  });
  const body =
    "بالرین | سفارش " +
    (o.publicCode || id) +
    " " +
    o.status +
    " " +
    o.tracking;
  await db.notification.create({ data: { userId: o.userId, body } });
  if (event&&o.user.orderAlerts&&!o.user.blocked) {
 const to=o.user.useAlternate&&o.user.alternate||o.user.phone;
    const { money } = await import("./money");
    const send = to.includes("@")
      ? (await import("./email-config")).eventEmail
      : (await import("./sms-events")).eventSms;
    await send(to, event, {
      order: o.publicCode || o.id,
      amount: money(o.total),
      tracking: o.tracking.trim(),
    });
  }
}
export const catalog = {
  images: { orderBy: { position: "asc" } },
  variants: true,
  category: true,
  reviews: { where: { approved: true } },
} as const;
