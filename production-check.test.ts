import { test,expect } from "vitest";
import { randomBytes } from "node:crypto";
const validate = require("./production-check.cjs");
const random = () => randomBytes(32).toString("hex");
const dbPassword = random();
const env = {
  DOMAIN: "store.example.org", SITE: "https://store.example.org",
  POSTGRES_PASSWORD: dbPassword, ADMIN_PASSWORD: random(), PAYMENT_SETTINGS_KEY: random(),
  REDIS_URL: "redis://cache:6379", DATABASE_URL: "postgresql://balerin:"+dbPassword+"@db:5432/balerin", DEMO:"0"
};
test("production compose settings",()=>expect(()=>validate(env)).not.toThrow());
for (const key of Object.keys(env)) test("reject missing "+key,()=>expect(()=>validate({...env,[key]:""})).toThrow());
test("reject demo mode",()=>expect(()=>validate({...env,DEMO:"1"})).toThrow());
