import { z } from "zod";
import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { db, check, dev } from "./lib";
import { encrypt, decrypt } from "./settings-secret";
import { loadSandbox } from "./sandbox-config";
import {
  definitions,
  events,
  render,
  type Token,
  type SmsEvent,
} from "./sms-templates";
import {
  emailDefault,
  emailProblem,
  type EmailTemplate,
} from "./email-template";
const id = "private.smtp",
  prefix = "private.mail.";
const address = z.string().trim().email().max(180);
type Settings = {
  host: string;
  port: number;
  mode: "tls" | "starttls" | "local";
  username: string;
  secret?: string;
  from: string;
  name: string;
  version: string;
};
async function read(t: Prisma.TransactionClient): Promise<Settings | null> {
  const row = await t.setting.findUnique({ where: { id } });
  return row ? JSON.parse(row.value) : null;
}
export async function mailPanel() {
  const [s, sandbox] = await Promise.all([read(db), loadSandbox()]);
  return {
    dev,
    sandbox: sandbox.email,
    env: !!process.env.SMTP_URL,
    configured: !!s,
    hasPassword: !!s?.secret,
    host: s?.host || "",
    port: s?.port ?? 587,
    mode: s?.mode ?? "starttls",
    username: s?.username || "",
    from: s?.from || "",
    name: s?.name ?? "بوتیک بالرین",
    version: s?.version || "env",
  };
}
export async function saveMail(
  t: Prisma.TransactionClient,
  b: Record<string, string>,
) {
  const old = await read(t);
  check(b.version === (old?.version || "env"));
  if (b.reset === "on") {
    await t.setting.deleteMany({ where: { id } });
    return;
  }
  const host = z
    .string()
    .trim()
    .toLowerCase()
    .max(253)
    .regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9-]+$/)
    .parse(b.host);
  const port = z.coerce.number().int().min(1).max(65535).parse(b.port);
  const mode = z.enum(["starttls", "tls", "local"]).parse(b.mode);
  const username = z
    .string()
    .trim()
    .max(200)
    .regex(/^[^\r\n]*$/)
    .parse(b.username);
  const password = z.string().max(512).parse(b.password);
  const from = address.parse(b.from);
  const name = z
    .string()
    .trim()
    .max(80)
    .regex(/^[^\r\n]*$/)
    .parse(b.name);
  if (mode === "local")
    check(
      dev && host === "127.0.0.1" && port === 1025 && !username && !password,
    );
  else check([25, 465, 587, 2525].includes(port) && /\.[a-z]{2,}$/.test(host));
  const same =
    old &&
    old.host === host &&
    old.port === port &&
    old.mode === mode &&
    old.username === username;
  const secret = password ? encrypt(password) : same ? old.secret : undefined;
  check(!!username === !!secret);
  const value = JSON.stringify({
    host,
    port,
    mode,
    username,
    secret,
    from,
    name,
    version: randomUUID(),
  });
  await t.setting.upsert({
    where: { id },
    create: { id, value },
    update: { value },
  });
}
export async function emailTemplate(event: SmsEvent): Promise<EmailTemplate> {
  const row = await db.setting.findUnique({ where: { id: prefix + event } });
  return row ? JSON.parse(row.value) : emailDefault(event);
}
export async function saveEmailTemplate(
  t: Prisma.TransactionClient,
  b: Record<string, string>,
) {
  const event = z.enum(events).parse(b.id),
    enabled = z.boolean().parse(b.enabled),
    subject = z.string().trim().parse(b.subject),
    text = z.string().trim().parse(b.text);
  check(!emailProblem(event, subject, text));
  const id = prefix + event,
    value = JSON.stringify({ enabled, text, subject });
  await t.setting.upsert({
    where: { id },
    create: { id, value },
    update: { value },
  });
}
async function deliver(
  to: string,
  kind: string,
  subject: string,
  text: string,
  version?: string,
) {
  address.parse(to);
  const [s, sandbox] = await Promise.all([read(db), loadSandbox()]);
  if (version !== undefined) check(version === (s?.version || "env"));
  const simulated = sandbox.email || (dev && !s && !process.env.SMTP_URL);
  let success = simulated;
  if (!simulated) {
    try {
      if (s || (process.env.SMTP_URL && process.env.MAIL_FROM)) {
        const mail = (await import("nodemailer")).default;
        if (s?.mode === "local")
          check(dev && s.host === "127.0.0.1" && s.port === 1025 && !s.secret);
        const transport = s
          ? mail.createTransport({
              host: s.host,
              port: s.port,
              secure: s.mode === "tls",
              requireTLS: s.mode === "starttls",
              ignoreTLS: s.mode === "local",
              auth: s.secret
                ? { user: s.username, pass: decrypt(s.secret) }
                : undefined,
              connectionTimeout: 7000,
              greetingTimeout: 7000,
              socketTimeout: 10000,
              disableFileAccess: true,
              disableUrlAccess: true,
            })
          : mail.createTransport(process.env.SMTP_URL!);
        const info = await transport.sendMail({
          from: s ? { address: s.from, name: s.name } : process.env.MAIL_FROM!,
          to,
          subject,
          text,
        });
        success = info.accepted.length === 1;
      }
    } catch {
      success = false;
    }
  }
  await db.smsLog.create({
    data: {
      phone: to,
      kind:
        "ایمیل • " +
        kind +
        (simulated
          ? sandbox.email
            ? " • حالت تست"
            : " • شبیه‌سازی"
          : s?.mode === "local"
            ? " • محلی"
            : ""),
      success,
    },
  });
  return { success, simulated };
}
export async function testMail(b: Record<string, string>) {
  return deliver(
    address.parse(b.to),
    "تست مدیر",
    "بررسی اتصال ایمیل بالرین",
    "این ایمیل برای آزمایش تنظیمات SMTP بوتیک بالرین ارسال شده است.",
    z.string().min(1).parse(b.version),
  );
}
export async function eventEmail(
  to: string,
  event: SmsEvent,
  values: Partial<Record<Token, string>>,
  spec?: EmailTemplate,
) {
  const config = spec ?? (await emailTemplate(event));
  if (!config.enabled)
    return { success: false, simulated: false, skipped: true };
  return {
    ...(await deliver(
      to,
      definitions[event].title,
      config.subject,
      render(config.text, values),
    )),
    skipped: false,
  };
}
