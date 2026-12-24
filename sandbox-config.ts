import type { Prisma } from "@prisma/client";
import { db } from "./lib";

const ID = "private.sandbox";

export type SandboxConfig = {
  payment: boolean;
  sms: boolean;
  email: boolean;
};

export async function loadSandbox(
  t: Pick<Prisma.TransactionClient, "setting"> = db,
): Promise<SandboxConfig> {
  try {
    const row = await t.setting.findUnique({ where: { id: ID } });
    if (!row?.value) return { payment: false, sms: false, email: false };
    const parsed = JSON.parse(row.value);
    if (parsed?._kind !== "sandbox")
      return { payment: false, sms: false, email: false };
    return {
      payment: Boolean(parsed.payment),
      sms: Boolean(parsed.sms),
      email: Boolean(parsed.email),
    };
  } catch {
    return { payment: false, sms: false, email: false };
  }
}

export async function saveSandbox(
  t: Prisma.TransactionClient,
  b: Record<string, unknown>,
): Promise<SandboxConfig> {
  const prev = await loadSandbox(t);
  const parseFlag = (v: unknown, fallback: boolean) =>
    v === undefined
      ? fallback
      : v === true || v === "on" || v === "true" || v === "1";
  const next: SandboxConfig = {
    payment: parseFlag(b.payment, prev.payment),
    sms: parseFlag(b.sms, prev.sms),
    email: parseFlag(b.email, prev.email),
  };
  const value = JSON.stringify({ _kind: "sandbox", ...next });
  await t.setting.upsert({
    where: { id: ID },
    create: { id: ID, value },
    update: { value },
  });
  return next;
}
