import { eventSms } from "./sms-events";
import { eventEmail } from "./email-config";
import { db } from "./lib";
export async function stockAlerts(productId: string) {
  const list = await db.watch.findMany({
    where: {
      variant: { productId, stock: { gt: 0 }, product: { active: true } },
    },
    include: { user: true, variant: { include: { product: true } } },
  });
  for (const w of list) {
    const body =
      "بالرین | " +
      w.variant.product.name +
      " " +
      w.variant.color +
      " " +
      w.variant.size +
      " دوباره موجود شد.";
    const to=w.user.useAlternate&&w.user.alternate||w.user.phone;const send = to.includes("@") ? eventEmail : eventSms;
    const result = !w.user.restockAlerts||w.user.blocked?{success:false,skipped:true}:await send(to, "stock", {
      product: w.variant.product.name,
      color: w.variant.color,
      size: w.variant.size,
    });
    if (result.success || result.skipped)
      await db.$transaction([
        db.notification.create({ data: { userId: w.userId, body } }),
        db.watch.deleteMany({ where: { id: w.id } }),
      ]);
  }
}
