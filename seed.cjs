const db = new (require("@prisma/client").PrismaClient)();
async function main() {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < 14) throw Error("ADMIN_PASSWORD");
  await db.adminUser.upsert({
    where: { login: "admin" },
    create: {
      login: "admin",
      password: await require("bcryptjs").hash(password, 12),
      role: "SUPER_ADMIN",
    },
    update: {},
  });
  if (await db.category.count()) return;
  for (const name of [
    "کت",
    "دامن",
    "ست",
    "شلوار",
    "هودی",
    "کیف",
    "کفش",
    "اکسسوری",
  ])
    await db.category.create({ data: { name } });
  await db.shippingMethod.create({
    data: {
      id: "پست پیشتاز",
      fee: 85000,
      eta: "۲ تا ۴ روز کاری",
      description: "ارسال به سراسر کشور همراه با کد رهگیری پستی",
      active: true,
      freeEligible: true,
      sortOrder: 0,
    },
  });
  if (process.env.DEMO !== "1") return;
  await db.coupon.create({ data: { id: "BALERIN", percent: 10 } });
  for (const [i, name, category, color, price, sale] of [
    [7, "گوشواره حلقه‌ای لونا", "اکسسوری", "طلایی", 490],
    [6, "کفش بالرین پاپیونی", "کفش", "مشکی", 1750],
    [5, "شلوار پارچه‌ای واید", "شلوار", "مشکی", 1350],
    [8, "ست بافت کاردیگان", "ست", "شیری", 2100],
    [4, "هودی دورس ملانژ", "هودی", "طوسی", 1280],
    [0, "کیف دوشی چرم مدل آوا", "کیف", "زرشکی", 1890],
    [1, "دامن ساتن ماکسی", "دامن", "شامپاینی", 1490],
    [2, "کت اورسایز راه‌راه", "کت", "ذغالی", 3250, 2600],
    [3, "ترنچ کت کمربنددار", "کت", "شتری", 3980],
  ]) {
    const sizes =
      i === 6
        ? ["37", "38", "39"]
        : i === 0 || i === 7
          ? ["تک سایز"]
          : ["S", "M", "L"];
    await db.product.create({
      data: {
        name,
        sizeChart: require("./charts.json")[i],
        slug: "balerin-" + i + "-" + price,
        category: { connect: { name: category } },
        price: price * 1000,
        sale: sale ? sale * 1000 : null,
        summary: name + "، رنگ " + color,
        description:
          "مدل نمونه از مجموعه بالرین. پیش از سفارش برای اندازه‌های دقیق با بوتیک در تماس باشید.",
        features: "رنگ " + color + " • " + sizes.join(" / "),
        images: { create: { url: "/" + i + ".webp" } },
        variants: { create: sizes.map((size) => ({ size, color, stock: 5 })) },
      },
    });
  }
}
main()
  .then(() => require("./extras.cjs")(db))
  .then(async () => {
    for (const order of await db.order.findMany({
      where: { publicCode: null },
    }))
      await db.order.update({
        where: { id: order.id },
        data: { publicCode: require("crypto").randomBytes(12).toString("hex") },
      });
    for (const img of await db.productImage.findMany({
      where: {
        url: { startsWith: "/trial-galleries/", endsWith: ".jpg" },
      },
    }))
      await db.productImage.update({
        where: { id: img.id },
        data: { url: img.url.slice(0, -4) + ".webp" },
      });
    for (const item of await db.content.findMany({
      where: {
        OR: [
          { image: { startsWith: "/trial-galleries/", endsWith: ".jpg" } },
          { mobile: { startsWith: "/trial-galleries/", endsWith: ".jpg" } },
        ],
      },
    }))
      await db.content.update({
        where: { id: item.id },
        data: {
          ...(item.image.endsWith(".jpg")
            ? { image: item.image.slice(0, -4) + ".webp" }
            : {}),
          ...(item.mobile.endsWith(".jpg")
            ? { mobile: item.mobile.slice(0, -4) + ".webp" }
            : {}),
        },
      });
    if (process.env.DEMO !== "1") return;
    for (const [id, link] of [
      ["winter", "season"],
      ["accessories", "accessory"],
    ])
      await db.content.updateMany({
        where: { id, link: { startsWith: "/#" } },
        data: { link: "/collection/" + link },
      });
    const set = await db.product.findFirst({
      where: { name: "ست بافت کاردیگان" },
    });
    const season = await db.content.findUnique({ where: { id: "season" } });
    if (set && season && season.codes.includes("balerin-8-2100"))
      await db.content.update({
        where: { id: "season" },
        data: { codes: season.codes.replace("balerin-8-2100", set.slug) },
      });
    for (const [id, topic] of [
      ["measure", "راهنمای سایز"],
      ["style", "استایل"],
    ])
      await db.content.updateMany({
        where: { id, topic: "" },
        data: { topic },
      });
  })
  .finally(() => db.$disconnect());
