import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const catalog=JSON.parse(readFileSync("catalog-release/catalog.json","utf8"));
test("public catalog is complete and has no customer or session tables",()=>{
 expect(Object.keys(catalog).sort()).toEqual(["categories","content","hashes","products","settings"]);
 const slugs=new Set<string>();
 let variants=0, images=0, trial=0;
 for(const p of catalog.products){
   slugs.add(p.slug);
   images+=p.images.length;
   variants+=p.variants.length;
   if(p.slug.startsWith("trial-balerin-100-")){
     trial++;
     expect(p.id).toBe(p.slug);
     for(const v of p.variants)expect(p.images.filter((i:{color:string})=>i.color===v.color).length).toBeGreaterThanOrEqual(3);
   }
   for(const i of p.images)expect(catalog.hashes[i.url]).toBeTruthy();
 }
 expect([slugs.size,trial,variants,images]).toEqual([109,100,642,732]);
 for(const s of catalog.settings)expect(["eta","free","initialized"]).toContain(s.id);
 const collections=new Set<string>();
 for(const c of catalog.content){
   if(c.kind==="collection"){
     collections.add("/collection/"+c.id);
     for(const code of c.codes.trim().split(/\s+/))expect(slugs.has(code)).toBe(true);
   }
   for(const url of [c.image,c.mobile].filter(Boolean))expect(catalog.hashes[url]).toBeTruthy();
 }
 expect(collections.size).toBe(8);
 const banners=catalog.content.filter((c:{kind:string})=>c.kind==="banner");
 expect(banners.length).toBe(2);
 for(const b of banners)expect(collections.has(b.link)).toBe(true);
});
test("published files match the catalog",()=>{
 for(const [url,expected] of Object.entries(catalog.hashes)){
   expect(createHash("sha256").update(readFileSync("public"+url)).digest("hex")).toBe(expected);
 }
},30000);
