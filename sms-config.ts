import { db, dev, check } from "./lib";
import type { Prisma } from "@prisma/client";
import { encrypt, decrypt } from "./settings-secret";
import { loadSandbox } from "./sandbox-config";
import { z } from "zod";

const id = "private.sms";
const providers = z.enum([
  "kavenegar",
  "smsir",
  "melipayamak",
  "farazsms",
  "ghasedak",
  "parsgreen",
  "custom",
]);
export type SmsProvider = z.infer<typeof providers>;

const providerInfo: Record<
  SmsProvider,
  { name: string; site: string; senderRequired: boolean; hint: string }
> = {
  kavenegar: {
    name: "کاوه‌نگار (Kavenegar)",
    site: "kavenegar.com",
    senderRequired: false,
    hint: "کلید API از پنل کاوه‌نگار. در صورت خالی بودن شماره خط، از خط پیش‌فرض استفاده می‌شود.",
  },
  smsir: {
    name: "اس‌ام‌اس دات آی‌آر (SMS.ir)",
    site: "sms.ir",
    senderRequired: true,
    hint: "کلید API (x-api-key) و شماره خط اختصاصی از پنل sms.ir را وارد کنید.",
  },
  melipayamak: {
    name: "ملی‌پیامک (Melipayamak)",
    site: "melipayamak.com",
    senderRequired: true,
    hint: "کلید وب‌سرویس REST از کنسول ملی‌پیامک (console.melipayamak.com) و شماره خط فرستنده.",
  },
  farazsms: {
    name: "فراز اس‌ام‌اس / آی‌پی‌پنل (FarazSMS / IPPanel)",
    site: "ippanel.com",
    senderRequired: true,
    hint: "کلید دسترسی (API Key) از پنل فراز اس‌ام‌اس / مدیانا / آی‌پی‌پنل و شماره خط فرستنده.",
  },
  ghasedak: {
    name: "قاصدک (Ghasedak)",
    site: "ghasedak.me",
    senderRequired: true,
    hint: "کلید API قاصدک و شماره خط فرستنده (مثلاً 30005088).",
  },
  parsgreen: {
    name: "پارس‌گرین (ParsGreen)",
    site: "parsgreen.ir",
    senderRequired: false,
    hint: "امضای API (Signature / ApiKey) از پنل پارس‌گرین و شماره خط (اختیاری).",
  },
  custom: {
    name: "سایر پنل‌های پیامکی (آدرس API دلخواه)",
    site: "HTTP JSON Webhook",
    senderRequired: false,
    hint: "آدرس HTTPS وب‌سرویس هر پنل پیامکی دیگر. درخواست POST JSON با فیلدهای apiKey, sender, receptor, to, message ارسال می‌شود.",
  },
};

type Config = {
  provider: SmsProvider;
  lines: Partial<
    Record<SmsProvider, { sender: string; secret?: string; endpoint?: string }>
  >;
};

export function digits(v: string) {
  return v.trim().replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) & 15));
}

function isSafeHttpsUrl(raw: string) {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:") return false;
    const h = u.hostname.toLowerCase();
    if (
      h === "localhost" ||
      h.endsWith(".local") ||
      h.endsWith(".internal") ||
      /^(\d+\.){3}\d+$/.test(h) ||
      h.includes(":")
    )
      return false;
    return /\.[a-z]{2,}$/.test(h);
  } catch {
    return false;
  }
}

async function read(t: Prisma.TransactionClient): Promise<Config> {
  const row = await t.setting.findUnique({ where: { id } });
  if (!row) return { provider: "kavenegar", lines: {} };
  const parsed = JSON.parse(row.value);
  const provider = providers.safeParse(parsed?.provider).success
    ? (parsed.provider as SmsProvider)
    : "kavenegar";
  return { provider, lines: parsed?.lines || {} };
}

function line(s: Config, p: SmsProvider) {
  const record = s.lines[p];
  const fallback = p === "kavenegar" ? process.env.SMS_KEY?.trim() : undefined;
  const sender =
    record?.sender ??
    (p === "kavenegar" ? process.env.SMS_SENDER?.trim() || "" : "");
  return {
    sender,
    secret: record?.secret,
    endpoint: record?.endpoint || "",
    fallback,
  };
}

export async function smsPanel() {
  const [s, sandbox] = await Promise.all([read(db), loadSandbox()]);
  return {
    provider: s.provider,
    dev,
    sandbox: sandbox.sms,
    providers: providers.options.map((p) => {
      const { sender, secret, endpoint, fallback } = line(s, p);
      return {
        id: p,
        name: providerInfo[p].name,
        site: providerInfo[p].site,
        senderRequired: providerInfo[p].senderRequired,
        hint: providerInfo[p].hint,
        sender,
        endpoint,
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
  const sender = digits(z.string().parse(b.sender ?? ""));
  const key = z
    .string()
    .trim()
    .max(512)
    .parse(b.apiKey ?? "");
  const endpoint = z
    .string()
    .trim()
    .max(400)
    .parse(b.endpoint ?? "");
  check(!key || /^[!-~]{5,512}$/.test(key), "فرمت کلید API معتبر نیست");
  check(!sender || /^\d{3,16}$/.test(sender), "شماره فرستنده باید بین ۳ تا ۱۶ رقم باشد");
  if (p === "custom") {
    const nextEndpoint = endpoint || s.lines[p]?.endpoint || "";
    check(
      !nextEndpoint || isSafeHttpsUrl(nextEndpoint),
      "آدرس وب‌سرویس سفارشی باید با https:// و دامنه عمومی معتبر باشد",
    );
  }
  const secret =
    b.clear === "on" ? undefined : key ? encrypt(key) : s.lines[p]?.secret;
  if (p === "smsir" && secret)
    check(
      Number.isSafeInteger(Number(sender)) && Number(sender) > 0,
      "برای ارسال از SMS.ir شماره خط معتبر لازم است",
    );
  if (["melipayamak", "farazsms", "ghasedak"].includes(p) && secret)
    check(sender.length >= 3, "شماره خط فرستنده برای این سرویس‌دهنده الزامی است");
  if (p === "custom" && secret) {
    const nextEndpoint = endpoint || s.lines[p]?.endpoint || "";
    check(isSafeHttpsUrl(nextEndpoint), "آدرس وب‌سرویس HTTPS الزامی است");
  }
  s.provider = p;
  s.lines[p] = {
    sender,
    secret,
    ...(p === "custom" ? { endpoint: endpoint || s.lines[p]?.endpoint || "" } : {}),
  };
  const value = JSON.stringify(s);
  await t.setting.upsert({
    where: { id },
    create: { id, value },
    update: { value },
  });
}

export async function sendProvider(
  provider: SmsProvider,
  key: string,
  sender: string,
  phone: string,
  message: string,
  endpoint = "",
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
  if (provider === "melipayamak") {
    const r = await fetch(
      "https://console.melipayamak.com/api/send/simple/" +
        encodeURIComponent(key),
      {
        ...opts,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from: sender, to: phone, text: message }),
      },
    );
    if (!r.ok) return false;
    const result = await r.json();
    return Boolean(result?.recId && Number(result.recId) > 0);
  }
  if (provider === "farazsms") {
    const r = await fetch(
      "https://api2.ippanel.com/api/v1/sms/send/webservice/single",
      {
        ...opts,
        headers: { apikey: key, "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient: [phone],
          sender,
          message,
        }),
      },
    );
    if (!r.ok) return false;
    const result = await r.json();
    return result?.code === 200 || result?.status === "OK" || Boolean(result?.data?.message_id);
  }
  if (provider === "ghasedak") {
    const r = await fetch("https://api.ghasedak.me/v2/sms/send/simple", {
      ...opts,
      headers: { apikey: key },
      body: new URLSearchParams({
        message,
        receptor: phone,
        linenumber: sender,
      }),
    });
    if (!r.ok) return false;
    const result = await r.json();
    return result?.result?.code === 200;
  }
  if (provider === "parsgreen") {
    const r = await fetch("https://sms.parsgreen.ir/Apiv2/Message/SendSms", {
      ...opts,
      headers: {
        Authorization: "basic apikey:" + key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        SmsBody: message,
        Mobiles: [phone],
        ...(sender ? { SmsNumber: sender } : {}),
      }),
    });
    if (!r.ok) return false;
    const result = await r.json();
    return Boolean(result?.R_Success);
  }
  if (provider === "custom") {
    if (!isSafeHttpsUrl(endpoint)) return false;
    const r = await fetch(endpoint, {
      ...opts,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + key,
        "x-api-key": key,
      },
      body: JSON.stringify({
        apiKey: key,
        sender,
        receptor: phone,
        to: phone,
        mobile: phone,
        message,
        text: message,
      }),
    });
    return r.ok;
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
  const [s, sandbox] = await Promise.all([read(db), loadSandbox()]);
  const p = s.provider;
  const { sender, secret, endpoint, fallback } = line(s, p);
  const simulated = sandbox.sms || (dev && !secret && !fallback);
  if (expected)
    check(
      expected.provider === p &&
        expected.mode === (simulated ? "demo" : "live"),
    );
  let success = simulated;
  if (!simulated) {
    try {
      const key = secret ? decrypt(secret) : fallback;
      if (key)
        success = await sendProvider(p, key, sender, phone, message, endpoint);
    } catch {
      success = false;
    }
  }
  await db.smsLog.create({
    data: {
      phone,
      kind:
        kind +
        " • " +
        providerInfo[p].name +
        (simulated ? (sandbox.sms ? " • حالت تست" : " • شبیه‌سازی") : ""),
      success,
    },
  });
  return { success, simulated };
}
