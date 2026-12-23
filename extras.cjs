module.exports = async function extras(db) {
  const demo = process.env.DEMO === "1";
  const entries = [
    [
      "winter",
      "banner",
      "کالکشن فصل",
      "کت‌ها و لایه‌های گرم بالرین",
      "/season.webp",
      "/collection/season",
    ],
    [
      "accessories",
      "banner",
      "جزئیات استایل",
      "کیف، کفش و اکسسوری",
      "/accessories.webp",
      "/collection/accessory",
    ],
    [
      "season",
      "collection",
      "منتخب فصل",
      "",
      "",
      "",
      "balerin-2-3250 balerin-3-3980 balerin-8-2100 balerin-4-1280",
    ],
    [
      "accessory",
      "collection",
      "کیف و اکسسوری",
      "",
      "",
      "",
      "balerin-0-1890 balerin-6-1750 balerin-7-490",
    ],
    [
      "measure",
      "post",
      "چطور اندازه کت را انتخاب کنیم؟",
      "کتی را که روی شانه‌ها خوب می‌نشیند روی سطح صاف بگذارید. از درز سرشانه تا درز دیگر را اندازه بگیرید. فاصله دو زیر بغل را دو برابر کنید و با دور سینه جدول همان مدل بسنجید. برای پوشیدن بافت زیر کت، اندازه را با کت زمستانی خود مقایسه کنید.",
      "/2.webp",
    ],
    [
      "style",
      "post",
      "سه رنگ برای یک استایل روزمره",
      "کت شتری و شلوار مشکی را با بلوز شیری امتحان کنید. برای تنوع، یک کیف زرشکی کوچک اضافه کنید و رنگ کفش را با شلوار هماهنگ نگه دارید.",
      "/3.webp",
    ],
  ];
  if (
    demo &&
    !(await db.setting.findUnique({ where: { id: "initialized" } }))
  ) {
    for (const [id, kind, title, body, image, link = "", codes = ""] of entries)
      await db.content.upsert({
        where: { id },
        update: {},
        create: { id, kind, title, body, image, link, codes },
      });
    for (const [id, value] of [
      ["initialized", "1"],
      ["free", "4000000"],
      ["eta", "آماده‌سازی حدود ۲ تا ۴ روز کاری"],
    ])
      await db.setting.upsert({
        where: { id },
        create: { id, value },
        update: {},
      });
    for (const p of await db.product.findMany({
      include: { category: true },
    })) {
      if (!p.slug.startsWith("balerin-")) continue;
      const i = Number(p.slug.split("-")[1]);
      await db.product.update({
        where: { id: p.id },
        data: {
          fabric: [
            "چرم",
            "ساتن",
            "فاستونی",
            "کتان",
            "دورس",
            "کرپ",
            "چرم",
            "آلیاژ",
            "بافت",
          ][i],
          weight: [0, 6, 7].includes(i) ? "" : "متوسط",
          wash: [0, 6, 7].includes(i)
            ? "تمیز کردن با دستمال نرم"
            : "طبق برچسب مراقبت محصول",
          length: p.sizeChart.includes("قد") ? "طبق جدول هر سایز" : "",
          restocked: i === 1 || i === 5 ? new Date() : null,
        },
      });
    }
    await db.productVariant.updateMany({
      where: { product: { slug: "balerin-4-1280" }, size: "L", stock: 5 },
      data: { stock: 0 },
    });
  }
};
