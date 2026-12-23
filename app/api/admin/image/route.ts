import { identity, guard, check } from "../../../../lib";
import { randomUUID } from "crypto";
import { lookup } from "dns/promises";
import { mkdir, writeFile } from "fs/promises";
import { isIP } from "net";
import sharp from "sharp";

const MAX_BYTES = 8 * 1024 * 1024;

function isPrivateIp(ip: string) {
  if (ip === "::1" || ip === "::") return true;
  const lower = ip.toLowerCase();
  if (lower.startsWith("fc") || lower.startsWith("fd") || lower.startsWith("fe80:"))
    return true;
  const v4 = lower.startsWith("::ffff:") ? lower.slice(7) : ip;
  const parts = v4.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return false;
  return (
    parts[0] === 0 ||
    parts[0] === 10 ||
    parts[0] === 127 ||
    (parts[0] === 169 && parts[1] === 254) ||
    (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
    (parts[0] === 192 && parts[1] === 168) ||
    (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127)
  );
}

async function fetchRemoteImage(rawUrl: string) {
  const parsed = new URL(rawUrl);
  check(parsed.protocol === "https:");
  check(!parsed.username && !parsed.password);
  const host = parsed.hostname.toLowerCase();
  check(host !== "localhost" && !host.endsWith(".local"));
  if (isIP(host)) {
    check(!isPrivateIp(host));
  } else {
    const records = await lookup(host, { all: true });
    check(records.length > 0 && records.every((r) => !isPrivateIp(r.address)));
  }
  const res = await fetch(parsed.href, {
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  check(res.ok);
  const length = Number(res.headers.get("content-length") || "0");
  check(!length || length <= MAX_BYTES);
  const source = await res.arrayBuffer();
  check(source.byteLength > 0 && source.byteLength <= MAX_BYTES);
  return Buffer.from(source);
}

export async function POST(req: Request) {
  try {
    await guard("upload");
    check(
      ["ADMIN", "SUPER_ADMIN"].includes(
        (await identity(true))?.admin?.role || "",
      ),
    );
    const contentType = (req.headers.get("content-type") || "").toLowerCase();
    let input: Buffer;
    if (contentType.includes("application/json")) {
      const body = await req.json();
      check(typeof body?.url === "string" && body.url.length <= 2000);
      input = await fetchRemoteImage(body.url.trim());
    } else {
      const source = await req.arrayBuffer();
      check(source.byteLength > 0 && source.byteLength <= MAX_BYTES);
      input = Buffer.from(source);
    }
    const image = await sharp(input, {
      limitInputPixels: 20000000,
    })
      .rotate()
      .resize({ width: 1600, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    await mkdir("uploads", { recursive: true });
    const name = randomUUID() + ".webp";
    await writeFile("uploads/" + name, image);
    return Response.json({ url: "/media/" + name });
  } catch {
    return Response.json({ error: "تصویر پذیرفته نشد" }, { status: 400 });
  }
}
