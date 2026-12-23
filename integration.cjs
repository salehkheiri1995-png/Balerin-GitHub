const { request } = require("playwright"),
  assert = require("node:assert/strict");
const db = new (require("@prisma/client").PrismaClient)();
(async () => {
  assert(process.env.DATABASE_URL === "file:./local.db");
  const baseURL = "http://localhost:3100";
  const r = await request.newContext({
    baseURL,
    extraHTTPHeaders: { origin: baseURL },
  });
  const post = (op, fields = {}, admin = false) =>
    r.post(admin ? "/api/admin" : "/api", { data: { op, ...fields } });
  assert.equal(
    (await post("coupon", { id: "TEST", percent: "10" }, true)).status(),
    400,
  );
  assert(
    (
      await post(
        "adminLogin",
        { login: "admin", password: process.env.ADMIN_PASSWORD },
        true,
      )
    ).ok(),
  );
  for (const tab of [0, 1, 3, 12])
    assert((await (await r.get("/admin?tab=" + tab)).text()).includes("خروج"));
  const phone = "0912" + String(Math.random()).slice(2, 9);
  const { code } = await (await post("otp", { phone })).json();
  assert(code);
  assert.equal((await post("otp", { phone })).status(), 400);
  assert((await post("verify", { phone, code })).ok());
  assert.equal((await post("verify", { phone, code })).status(), 400);
  assert.equal(
    (
      await post("address", {
        recipient: "مریم تست",
        phone: "12345",
        province: "تهران",
        city: "تهران",
        street: "خیابان ولیعصر کوچه تست",
        postal: "1234567890",
      })
    ).status(),
    400,
  );
  assert(
    (
      await post("address", {
        recipient: "مریم تست",
        phone,
        province: "تهران",
        city: "تهران",
        street: "خیابان ولیعصر، کوچه آزمایشی",
        plaque: "۱۲",
        unit: "۳",
        postal: "1234567890",
      })
    ).ok(),
  );
  const address = await db.address.findFirstOrThrow({
    where: { user: { phone } },
  });
  assert.equal(address.phone, phone);
  assert.equal(address.postal, "1234567890");
  // Test admin shipping CRUD + city restriction enforcement
  assert(
    (
      await post(
        "shipping",
        {
          id: "پیک تست شیراز",
          fee: "95000",
          eta: "همان روز",
          cities: "شیراز",
          active: "on",
          freeEligible: "off",
        },
        true,
      )
    ).ok(),
  );
  const v = await db.productVariant.findFirstOrThrow({
    where: { stock: { gte: 2 }, product: { active: true } },
  });
  const payload = {
    shipping: "پست پیشتاز",
    address: address.id,
    coupon: "BALERIN",
  };
  // City-restricted shipping must be rejected for Tehran address
  assert.equal(
    (
      await post("checkout", {
        ...payload,
        shipping: "پیک تست شیراز",
        cart: { [v.id]: 1 },
      })
    ).status(),
    400,
  );
  assert(
    (await post("dropShipping", { id: "پیک تست شیراز" }, true)).ok(),
  );
  assert.equal(
    (
      await post("checkout", { ...payload, cart: { [v.id]: v.stock + 1 } })
    ).status(),
    400,
  );
  const { url } = await (
    await post("checkout", { ...payload, cart: { [v.id]: 1 } })
  ).json();
  const stock = async () =>
    (await db.productVariant.findUniqueOrThrow({ where: { id: v.id } })).stock;
  assert.equal(await stock(), v.stock);
  for (let i = 0; i < 2; i++)
    assert((await post("mock", { authority: url.split("/").pop() })).ok());
  assert.equal(await stock(), v.stock - 1);
  console.log("Admin, OTP, order, inventory and duplicate callback passed");
  await r.dispose();
})().finally(() => db.$disconnect());
