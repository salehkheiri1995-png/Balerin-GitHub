"use client";
import { useState } from "react";
import { fields, send } from "./action";
import type { StoreData } from "../data";
type Order = NonNullable<StoreData["user"]>["orders"][number];
export function Track({ copy }: { copy: Record<string, string> }) {
  const [result, set] = useState<{
    status: string;
    tracking: string;
    shipping: string;
  }>();
  return (
    <section className="infoBox">
      <h1>{copy.pageTitle}</h1>
      <p>{copy.trackHint}</p>
      <form
        className="message"
        onSubmit={async (e) => {
          const data = fields(e);
          set(undefined);
          set(await send("track", data));
        }}
      >
        <input
          type="text"
          dir="ltr"
          name="code"
          placeholder={copy.trackInput}
          pattern="[a-f0-9]{24}"
          required
        />
        <button className="primary">{copy.trackButton}</button>
      </form>
      {result && (
        <p role="status">
          {result.status} • {result.shipping} {result.tracking}
        </p>
      )}
      <a href="/account">{copy.myOrders}</a>
    </section>
  );
}
export function ReturnOrder({ o }: { o: Order }) {
  const r = o.returns[0];
  return (
    <>
      <p>
        کد پیگیری <bdi>{o.publicCode}</bdi>
      </p>
      {r ? (
        <div className="notice">
          مرجوعی • {r.status} • {r.method}
          <p>{r.note}</p>
        </div>
      ) : (
        ["ارسال‌شده", "تحویل‌شده"].includes(o.status) &&
        o.payment?.reference && (
          <details>
            <summary>درخواست مرجوعی</summary>
            <form
              onSubmit={async (e) => {
                await send("return", { ...fields(e), orderId: o.id });
                location.reload();
              }}
            >
              <textarea
                name="reason"
                required
                minLength={5}
                maxLength={700}
                placeholder="نام کالا، تعداد و علت بازگشت"
              />
              <label>
                روش پیشنهادی
                <select name="method">
                  <option>بازگشت به حساب خریدار</option>
                  <option>اعتبار خرید</option>
                  <option>تعویض کالا</option>
                </select>
              </label>
              <button className="primary">ثبت مرجوعی</button>
            </form>
          </details>
        )
      )}
    </>
  );
}
export function CheckoutSteps({ step }: { step: number }) {
  return (
    <div className="steps">
      {["سبد خرید", "ورود", "نشانی و ارسال", "پرداخت"].map((x, i) => (
        <span
          key={x}
          aria-current={step === i ? "step" : undefined}
          className={step >= i ? "passed" : ""}
        >
          {x}
        </span>
      ))}
    </div>
  );
}
export async function review(
  event: React.FormEvent<HTMLFormElement>,
  id: string,
) {
  const data = fields(event),
    file = data.photo;
  let photo = "";
  if (file instanceof File && file.size) {
    if (file.size > 5242880) return alert("حداکثر حجم تصویر ۵ مگابایت است");
    const result = await fetch("/api/photo", { method: "POST", body: file });
    if (!result.ok) return alert("بارگذاری انجام نشد");
    photo = (await result.json()).url;
  }
  await send("review", { ...data, photo, id });
  alert("نظر شما برای بررسی ثبت شد");
}
