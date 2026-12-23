import { db, dev, check } from "./lib";
import type { Prisma } from "@prisma/client";
import { encrypt, decrypt } from "./settings-secret";
import { z } from "zod";
const id = "private.sms";
const providers = z.enum(["kavenegar", "smsir"]);
type Provider = z.infer<typeof providers>;
const names = { kavenegar: "کاوه‌نگار", smsir: "SMS.ir" };
type Config = {
  provider: Provider;
  lines: Partial<Record<Provider, { sender: string; secret?: string }>>;
};
export function digits(v: string) {
  return v.trim().replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) & 15));
}
async function read(t: Prisma.TransactionClient): Promise<Config> {
  const row = await t.setting.findUnique({ where: { id } });
  return row ? JSON.parse(row.value) : { provider: "kavenegar", lines: {} };
}
function line(s: Config, p: Provider) {
  const record = s.lines[p];
  const fallback = p === "kavenegar" ? process.env.SMS_KEY?.trim() : undefined;
  const sender =
    record?.sender ??
    (p === "kavenegar" ? process.env.SMS_SENDER?.trim() || "" : "");
  return { sender, secret: record?.secret, fallback };
}
export async function smsPanel() {
  const s = await read(db);
  return {
    provider: s.provider,
    dev,
    providers: providers.options.map((p) => {
      const { sender, secret, fallback } = line(s, p);
      return {
        id: p,
        name: names[p],
        sender,
        saved: !!secret,
        env: !!fallback,
      };
    }),
  };
}
export async function saveSms(
  t: Prisma.TransactionClient,
  b: Record<string, string>,
) {
  const s = await read(t),
    p = providers.parse(b.provider);
  const sender = digits(z.string().parse(b.sender));
  const key = z
    .string()
    .trim()
    .max(512)
    .parse(b.apiKey ?? "");
  check(!key || /^[!-~]{5,512}$/.test(key));
  check(!sender || /^\d{3,16}$/.test(sender));
  const secret =
    b.clear === "on" ? undefined : key ? encrypt(key) : s.lines[p]?.secret;
  if (p === "smsir" && secret)
    check(Number.isSafeInteger(Number(sender)) && Number(sender) > 0);
  s.provider = p;
  s.lines[p] = { sender, secret };
  const value = JSON.stringify(s);
  await t.setting.upsert({
    where: { id },
    create: { id, value },
    update: { value },
  });
}
export async function sendProvider(
  provider: Provider,
  key: string,
  sender: string,
  phone: string,
  message: string,
) {
  const opts = {
    method: "POST",
    redirect: "error" as const,
    signal: AbortSignal.timeout(9000),
    cache: "no-store" as const,
  };
  if (provider === "smsir") {
    const r = await fetch("https://api.sms.ir/v1/send/bulk", {
      ...opts,
      headers: { "x-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        lineNumber: Number(sender),
        mobiles: [phone],
        messageText: message,
        sendDateTime: null,
      }),
    });
    if (!r.ok) return false;
    const result = await r.json();
    return result.status === 1 && Number(result.data?.messageIds?.[0]) > 0;
  }
  const r = await fetch(
    "https://api.kavenegar.com/v1/" +
      encodeURIComponent(key) +
      "/sms/send.json",
    {
      ...opts,
      body: new URLSearchParams({ sender, receptor: phone, message }),
    },
  );
  return r.ok && (await r.json()).return?.status === 200;
}
export async function deliverSms(
  phone: string,
  kind: string,
  message: string,
  expected?: { provider: string; mode: string },
) {
  check(/^09\d{9}$/.test(phone));
  const s = await read(db),
    p = s.provider,
    { sender, secret, fallback } = line(s, p);
  const simulated = dev && !secret && !fallback;
  if (expected)
    check(
      expected.provider === p &&
        expected.mode === (simulated ? "demo" : "live"),
    );
  let success = simulated;
  try {
    const key = secret ? decrypt(secret) : fallback;
    if (key) success = await sendProvider(p, key, sender, phone, message);
  } catch {
    success = false;
  }
  await db.smsLog.create({
    data: {
      phone,
      kind: kind + " • " + names[p] + (simulated ? " • شبیه‌سازی" : ""),
      success,
    },
  });
  return { success, simulated };
}
