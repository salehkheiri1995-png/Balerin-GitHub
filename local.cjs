const fs = require("fs"),
  crypto = require("crypto"),
  { execSync } = require("child_process");
if (!fs.existsSync(".env"))
  fs.writeFileSync(
    ".env",
    "DATABASE_URL=file:./local.db\nSITE=http://localhost:3100\nADMIN_PASSWORD=" +
      crypto.randomBytes(16).toString("hex") +
      "\n",
  );
if (!fs.readFileSync(".env", "utf8").includes("DATABASE_URL=file:"))
  throw Error("Local database only");
fs.writeFileSync(
  "prisma/local.prisma",
  fs
    .readFileSync("prisma/schema.prisma", "utf8")
    .replace("postgresql", "sqlite"),
);
fs.closeSync(fs.openSync("prisma/local.db", "a"));
process.env.DEMO = "1";
execSync(
  "npx prisma db push --schema prisma/local.prisma && node --env-file=.env seed.cjs",
  { stdio: "inherit" },
);
