import { readFile } from "fs/promises";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  if (/^[a-f0-9-]{36}\.webp$/.test(name))
    try {
      return new Response(new Uint8Array(await readFile("uploads/" + name)), {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    } catch {}
  return new Response(null, { status: 404 });
}
