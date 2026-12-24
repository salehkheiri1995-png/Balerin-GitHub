import { encrypt, decrypt } from "./settings-secret";
import { db, dev, check } from "./lib";
import { loadSandbox } from "./sandbox-config";
import type { Prisma } from "@prisma/client";
const id = "private.payment";
const ids = ["zarinpal", "zibal"] as const;
type Id = (typeof ids)[number];
type Saved = {
  preferred: Id;
  enabled: Record<Id, boolean>;
  codes: Partial<Record<Id, string>>;
};
async function read(t: Prisma.TransactionClient) {
  const row = await t.setting.findUnique({ where: { id } });
  const s: Saved = row
    ? JSON.parse(row.value)
    : {
        preferred: "zarinpal",
        enabled: { zarinpal: true, zibal: true },
        codes: {},
      };
  return s;
}
function fallback() {
  return {
    zarinpal: (
      process.env.ZARINPAL_MERCHANT_ID || process.env.MERCHANT_ID
    )?.trim(),
    zibal: process.env.ZIBAL_MERCHANT?.trim(),
  };
}
export async function loadPayment() {
  const [s, sandbox] = await Promise.all([read(db), loadSandbox()]);
  const env = fallback();
  const zibalKey = s.codes.zibal ? decrypt(s.codes.zibal) : env.zibal;
  const zarinKey = s.codes.zarinpal ? decrypt(s.codes.zarinpal) : env.zarinpal;
  return {
    ...s,
    zibalKey,
    zarinKey,
    sandbox: sandbox.payment,
    simulate: sandbox.payment || (dev && !zarinKey && !zibalKey),
  };
}
export async function adminPayment() {
  const [s, sandbox] = await Promise.all([read(db), loadSandbox()]);
  return {
    preferred: s.preferred,
    enabled: s.enabled,
    dev,
    sandbox: sandbox.payment,
    configured: ids.map((id) => ({
      id,
      saved: !!s.codes[id],
      fallback: !!fallback()[id],
    })),
  };
}
export async function savePayment(
  t: Prisma.TransactionClient,
  b: Record<string, string>,
) {
  const s = await read(t);
  check(b.preferred === "zarinpal" || b.preferred === "zibal");
  s.preferred = b.preferred;
  for (const name of ids) {
    check(["on", "off"].includes(b[name]));
    s.enabled[name] = b[name] === "on";
    const code = (b[name + "Code"] || "").trim();
    if (b[name + "Clear"] === "on") delete s.codes[name];
    else if (code) {
      check(/^[a-zA-Z0-9._-]{5,160}$/.test(code) && (dev || code !== "zibal"));
      s.codes[name] = encrypt(code);
    }
  }
  if (!s.enabled[s.preferred])
    s.preferred = ids.find((x) => s.enabled[x]) || s.preferred;
  const value = JSON.stringify(s);
  await t.setting.upsert({
    where: { id },
    create: { id, value },
    update: { value },
  });
}
