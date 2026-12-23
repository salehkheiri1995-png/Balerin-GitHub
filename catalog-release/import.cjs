const { PrismaClient } = require("@prisma/client");
const fs = require("node:fs");
const { createHash } = require("node:crypto");
const assert = require("node:assert/strict");
const db = new PrismaClient();
const marker = { id: "private.balerin.catalog.v1" };
async function run() {
  assert(process.env.DEMO === "0" && process.env.DATABASE_URL?.startsWith("postgresql:"), "Production PostgreSQL required");
  const previous = await db.setting.findUnique({ where: marker });
  if (process.argv.includes("--status")) {
    // Read-only deployment check. Never seed or update the catalog in this mode.
    const [products, active, images, variants, collections, banners] = await Promise.all([
      db.product.count(), db.product.count({where:{active:true}}),
      db.productImage.count(), db.productVariant.count(),
      db.content.count({where:{kind:"collection"}}), db.content.count({where:{kind:"banner"}})
    ]);
    console.log(JSON.stringify({initialImport: previous?.value ?? "pending", products, active, images, variants, collections, banners}));
    return;
  }
  if (previous) {
    console.log("Catalog already initialized; preserving store changes");
    return;
  }
  const { products, categories, content, settings, hashes } = require("./catalog.json");
  assert.equal(products.length,109);
  assert.equal(products.filter(p=>/^trial-balerin-100-\d{3}$/.test(p.id)).length,100);
  for(const [url,hash] of Object.entries(hashes)) {
    assert(/^\/(trial-galleries\/)?[\w.-]+$/.test(url));
    assert.equal(createHash("sha256").update(fs.readFileSync("public"+url)).digest("hex"),hash,url);
  }
  await db.$transaction(async t=>{
    if(await t.setting.findUnique({where:marker}))return;
    if(await t.product.count() || await t.content.count() || await t.user.count() || await t.order.count()){
      await t.setting.create({data:{...marker,value:"existing"}});
      console.log("Existing store: import skipped");
      return;
    }
    const cats=await t.category.findMany();
    const map=new Map(categories.map(c=>[c.id,cats.find(r=>r.name===c.name)?.id]));
    assert([...map.values()].every(Boolean),"Missing category");
    await t.product.createMany({data:products.map(({images,variants,...p})=>({...p,categoryId:map.get(p.categoryId)}))});
    for(const [table,field] of [["productImage","images"],["productVariant","variants"]]){
      const rows=products.flatMap(p=>p[field].map(row=>({...row,productId:p.id})));
      await t[table].createMany({data:rows});
    }
    await t.content.createMany({data:content});
    for (const {id,value} of settings) {
      assert(["free","eta","initialized"].includes(id));
      await t.setting.upsert({where:{id},create:{id,value},update:{}});
    }
    await t.setting.create({data:{...marker,value:"installed"}});
  },{timeout:180000});
}
run().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>db.$disconnect());
