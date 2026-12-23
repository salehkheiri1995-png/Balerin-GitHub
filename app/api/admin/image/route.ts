import { identity, guard, check } from "../../../../lib";
import { randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import sharp from "sharp";
export async function POST(req: Request) {
  try {
    await guard("upload");
    check(
      ["ADMIN", "SUPER_ADMIN"].includes(
        (await identity(true))?.admin?.role || "",
      ),
    );
    const source = await req.arrayBuffer();
    check(source.byteLength <= 8 * 1024 * 1024);
    const image = await sharp(Buffer.from(source), {
      limitInputPixels: 20000000,
    })
      .resize({ width: 1600, withoutEnlargement: true })
      .webp()
      .toBuffer();
    await mkdir("uploads", { recursive: true });
    const name = randomUUID() + ".webp";
    await writeFile("uploads/" + name, image);
    return Response.json({ url: "/media/" + name });
  } catch {
    return Response.json({ error: "تصویر پذیرفته نشد" }, { status: 400 });
  }
}
