import { db, check, dev, site, notify } from "./lib";
import { states } from "./money";
import { randomUUID } from "crypto";
interface Gateway {
  start: (
    amount: number,
    id: string,
  ) => Promise<{ authority: string; url: string }>;
  verify: (amount: number, authority: string) => Promise<string>;
}
const names = { zarinpal: "زرین‌پال", zibal: "زیبال" };
type Provider = keyof typeof names;
export function providerName(a: string) {
  return (
    (a.startsWith("mock-") ? "آزمایشی • " : "") +
    (a.startsWith("zibal:") || a.startsWith("mock-zibal-")
      ? names.zibal
      : names.zarinpal)
  );
}

import { loadPayment } from "./payment-config";
function adapters({
  zibalKey,
  zarinKey,
  simulate,
  preferred,
  enabled,
}: Awaited<ReturnType<typeof loadPayment>>) {
  function getOptions() {
    return (Object.keys(names) as Provider[])
      .filter((id) => enabled[id])
      .sort((a, b) => Number(b === preferred) - Number(a === preferred))
      .filter(
        (id) =>
          simulate ||
          (id === "zibal"
            ? zibalKey && (dev || zibalKey !== "zibal")
            : zarinKey),
      )
      .map((id) => ({
        id,
        label:
          names[id] +
          (simulate
            ? " (شبیه‌سازی)"
            : id === "zibal" && zibalKey === "zibal"
              ? " (تستی)"
              : ""),
      }));
  }
  function mock(provider: Provider): Gateway {
    return {
      async start(amount, id) {
        check(simulate);
        const authority = "mock-" + provider + "-" + randomUUID();
        return { authority, url: "/pay/" + authority };
      },
      async verify(amount, a) {
        check(simulate && a.startsWith("mock-") && amount > 0);
        return "demo-" + a;
      },
    };
  }
  async function request(path: string, amount: number, data: object) {
    const res = await fetch(
      "https://payment.zarinpal.com/pg/v4/payment/" + path + ".json",
      {
        method: "POST",
        redirect: "error",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchant_id: zarinKey,
          amount: amount * 10,
          currency: "IRR",
          ...data,
        }),
        signal: AbortSignal.timeout(12000),
      },
    );
    check(res.ok);
    return (await res.json()).data;
  }
  const zarin: Gateway = {
    async start(amount, id) {
      const d = await request("request", amount, {
        description: "Balerin " + id,
        callback_url: site + "/callback",
      });
      check(d.code === 100 && typeof d.authority === "string");
      return {
        authority: d.authority,
        url:
          "https://payment.zarinpal.com/pg/StartPay/" +
          encodeURIComponent(d.authority),
      };
    },
    async verify(amount, authority) {
      const d = await request("verify", amount, { authority });
      check(
        [100, 101].includes(d.code) &&
          d.ref_id &&
          (!d.amount || Number(d.amount) === amount * 10),
      );
      return String(d.ref_id);
    },
  };
  async function zibalPost(path: string, body: object) {
    check(zibalKey && (dev || zibalKey !== "zibal"));
    const response = await fetch("https://gateway.zibal.ir/v1/" + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ merchant: zibalKey, ...body }),
      redirect: "error",
      signal: AbortSignal.timeout(12000),
    });
    check(response.ok);
    return response.json();
  }
  const zibal: Gateway = {
    async start(amount, id) {
      const d = await zibalPost("request", {
        amount: amount * 10,
        orderId: id,
        callbackUrl: site + "/callback/zibal",
        description: "Balerin " + id,
      });
      check(
        d.result === 100 &&
          /^[1-9]\d{0,15}$/.test(String(d.trackId)) &&
          Number.isSafeInteger(Number(d.trackId)),
      );
      return {
        authority: "zibal:" + d.trackId,
        url: "https://gateway.zibal.ir/start/" + d.trackId,
      };
    },
    async verify(amount, authority) {
      const trackId = Number(authority.slice(6));
      check(Number.isSafeInteger(trackId) && trackId > 0);
      const d = await zibalPost("verify", { trackId });
      check(
        [100, 201].includes(d.result) &&
          Number(d.amount) === amount * 10 &&
          (!d.trackId || Number(d.trackId) === trackId) &&
          /^[1-9]\d*$/.test(String(d.refNumber)),
      );
      return "zibal:" + d.refNumber;
    },
  };
  function select(value: unknown): Gateway {
    const options = getOptions();
    const selected =
      value === undefined ? options[0] : options.find((x) => x.id === value);
    check(selected, "درگاه پرداخت در دسترس نیست");
    if (simulate) return mock(selected.id);
    check(dev || new URL(site).protocol === "https:");
    return selected.id === "zibal" ? zibal : zarin;
  }
  function verify(amount: number, authority: string) {
    if (authority.startsWith("mock-"))
      return mock("zarinpal").verify(amount, authority);
    if (authority.startsWith("zibal:")) return zibal.verify(amount, authority);
    check(zarinKey);
    return zarin.verify(amount, authority);
  }
  return { getOptions, select, verify };
}
export async function paymentOptions() {
  return adapters(await loadPayment()).getOptions();
}
export async function selectGateway(value: unknown) {
  return adapters(await loadPayment()).select(value);
}
export async function verifyPayment(amount: number, authority: string) {
  return adapters(await loadPayment()).verify(amount, authority);
}
export async function settle(authority: string) {
  const p = await db.payment.findUniqueOrThrow({
    where: { authority },
    include: { order: { include: { items: true } } },
  });
  check(p.amount === p.order.total);
  if (p.reference) {
    check(p.order.status !== "نیازمند بررسی پرداخت");
    return p.orderId;
  }
  const reference = await verifyPayment(p.amount, authority);
  const changed = await db
    .$transaction(async (t) => {
      if (
        !(
          await t.payment.updateMany({
            where: { authority, reference: null },
            data: { reference },
          })
        ).count
      )
        return false;
      const id = p.orderId;
      check(
        (
          await t.order.updateMany({
            where: { id, status: states[0] },
            data: { status: states[1] },
          })
        ).count,
      );
      await t.orderEvent.create({data:{orderId:id,status:states[1]}});for (const i of p.order.items)
        check(
          (
            await t.productVariant.updateMany({
              where: { id: i.variantId, stock: { gte: i.qty } },
              data: { stock: { decrement: i.qty } },
            })
          ).count,
        );
      await t.cartItem.deleteMany({
        where: {
          cart: { userId: p.order.userId },
          variantId: { in: p.order.items.map((i) => i.variantId) },
        },
      });
      return true;
    })
    .catch(async (error) => {
      // Preserve the verified reference when stock or order state changed during payment.
      await db.$transaction(async (t) => {
        const saved = await t.payment.updateMany({
          where: { authority, reference: null },
          data: { reference },
        });
        if (saved.count)
          await t.order.update({
            where: { id: p.orderId },
            data: { status: "نیازمند بررسی پرداخت",events:{create:{status:"نیازمند بررسی پرداخت"}} },
          });
      });
      throw error;
    });
  if (changed)
    await notify(p.orderId, "paid").catch(() =>
      console.error("Order notification failed"),
    );
  return p.orderId;
}
