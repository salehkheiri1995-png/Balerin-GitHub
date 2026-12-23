import Excel from "exceljs";
import { z } from "zod";
import { db, guard, identity, check, str } from "../../../../lib";
import { stockAlerts } from "../../../../alerts";
async function manager() {
  const a = (await identity(true))?.admin;
  check(a && ["SUPER_ADMIN", "ADMIN"].includes(a.role));
  return a;
}
export async function GET() {
  try {
    await manager();
    const book = new Excel.Workbook(),
      sheet = book.addWorksheet("بالرین");
    sheet.addRow([
      "کد",
      "نام",
      "دسته",
      "قیمت",
      "قیمت ویژه",
      "سایز",
      "رنگ",
      "تعداد",
      "تصویر",
      "خلاصه",
      "شرح",
      "ویژگی",
    ]);
    for (const p of await db.product.findMany({
      include: {
        category: true,
        images: { orderBy: { position: "asc" } },
        variants: true,
      },
    }))
      for (const v of p.variants)
        sheet.addRow([
          p.slug,
          p.name,
          p.category.name,
          p.price,
          p.sale,
          v.size,
          v.color,
          v.stock,
          p.images[0]?.url,
          p.summary,
          p.description,
          p.features,
        ]);
    sheet.columns.forEach((c) => (c.width = 23));
    return new Response(new Uint8Array(await book.xlsx.writeBuffer()), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": "attachment; filename=balerin.xlsx",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return new Response(null, { status: 403 });
  }
}
export async function POST(req: Request) {
  let row = 0;
  try {
    await guard("excel");
    const a = await manager();
    const buf = await req.arrayBuffer();
    check(buf.byteLength <= 4000000);
    const book = new Excel.Workbook();
    await book.xlsx.load(buf);
    const sheet = book.worksheets[0];
    check(sheet && sheet.rowCount > 1 && sheet.rowCount <= 10001);
    const amount = z.coerce.number().int().min(0).max(1000000000);
    const changed = new Set<string>();
    const count = await db.$transaction(
      async (t) => {
        const seen = new Set<string>(),
          common = new Map<string, string>();
        for (row = 2; row <= sheet.rowCount; row++) {
          const line = sheet.getRow(row);
          const [
            code,
            n,
            c,
            pr,
            sl,
            s,
            col,
            q,
            img,
            summary,
            description,
            features,
          ] = Array.from({ length: 12 }, (_, i) =>
            line.getCell(i + 1).text.trim(),
          );
          if (!code && !n) continue;
          const slug = str.regex(/^[a-z0-9-]+$/).parse(code),
            name = str.parse(n),
            size = str.parse(s),
            color = str.parse(col),
            price = amount.positive().parse(pr),
            sale = sl ? amount.positive().lt(price).parse(sl) : null,
            stock = amount.parse(str.parse(q));
          const key = JSON.stringify([slug, size, color]);
          check(!seen.has(key));
          seen.add(key);
          const meta = JSON.stringify([
            name,
            c,
            price,
            sale,
            summary,
            description,
            features,
          ]);
          check(!common.has(slug) || common.get(slug) === meta);
          common.set(slug, meta);
          const category = await t.category.findUniqueOrThrow({
            where: { name: c },
          });
          const base = {
            name,
            price,
            sale,
            categoryId: category.id,
            summary: str.parse(summary || name),
            description: str.max(8000).parse(description || name),
            features: str.parse(features || name),
          };
          const url = str
            .regex(/^(https:\/\/[^\s]+|\/(?!\/)[\w./-]+)$/)
            .parse(img);
          const p = await t.product.upsert({
            where: { slug },
            create: { slug, ...base, images: { create: { url } } },
            update: base,
          });
          const where = {
            productId_size_color: { productId: p.id, color, size },
          };
          const old = await t.productVariant.findUnique({ where });
          await t.productVariant.upsert({
            where,
            create: { productId: p.id, size, color, stock },
            update: { stock },
          });
          if (old?.stock === 0 && stock > 0) {
            changed.add(p.id);
            await t.product.update({
              where: { id: p.id },
              data: { restocked: new Date() },
            });
          }
        }
        check(seen.size);
        await t.auditLog.create({
          data: { actor: a.login, action: "import", target: String(seen.size) },
        });
        return seen.size;
      },
      { timeout: 90000 },
    );
    for (const id of changed) await stockAlerts(id);
    return Response.json({ count });
  } catch {
    return Response.json(
      { error: "فایل یا اطلاعات ردیف " + row + " معتبر نیست" },
      { status: 400 },
    );
  }
}
