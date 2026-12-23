import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
function key() {
  const v = process.env.PAYMENT_SETTINGS_KEY || "";
  if (!/^[a-f0-9]{64}$/i.test(v)) throw Error("Missing settings key");
  return Buffer.from(v, "hex");
}
export function encrypt(value: string) {
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
}
export function decrypt(value: string) {
  const bytes = Buffer.from(value, "base64");
  const d = createDecipheriv("aes-256-gcm", key(), bytes.subarray(0, 12));
  d.setAuthTag(bytes.subarray(12, 28));
  return Buffer.concat([d.update(bytes.subarray(28)), d.final()]).toString(
    "utf8",
  );
}
