const { strict: assert } = require("node:assert");
function validate(env) {
  const { DOMAIN, SITE, DATABASE_URL, REDIS_URL, POSTGRES_PASSWORD, PAYMENT_SETTINGS_KEY, ADMIN_PASSWORD, DEMO } = env;
  assert(DOMAIN && DOMAIN !== "your-domain.ir" && /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(DOMAIN), "DOMAIN");
  assert(SITE === "https://" + DOMAIN, "SITE");
  assert(DEMO === "0", "DEMO must be disabled");
  assert(typeof ADMIN_PASSWORD === "string" && ADMIN_PASSWORD.trim().length >= 16 && Buffer.byteLength(ADMIN_PASSWORD) <= 72, "ADMIN_PASSWORD");
  assert(/^[a-f0-9]{64}$/i.test(PAYMENT_SETTINGS_KEY || "") && new Set(PAYMENT_SETTINGS_KEY).size > 4, "PAYMENT_SETTINGS_KEY");
  assert(POSTGRES_PASSWORD && POSTGRES_PASSWORD.length >= 24 && ADMIN_PASSWORD !== POSTGRES_PASSWORD, "POSTGRES_PASSWORD");
  const db = new URL(DATABASE_URL);
  assert(db.protocol === "postgresql:" && db.hostname === "db" && db.pathname === "/balerin" && db.username === "balerin" && decodeURIComponent(db.password) === POSTGRES_PASSWORD, "DATABASE_URL");
  assert(REDIS_URL === "redis://cache:6379", "REDIS_URL");
}
module.exports = validate;
if (require.main === module) {
  try { validate(process.env); console.log("Production configuration validated"); }
  catch (e) { console.error("Invalid deployment configuration", e.code === "ERR_ASSERTION" ? e.message : "URL"); process.exitCode = 1; }
}
