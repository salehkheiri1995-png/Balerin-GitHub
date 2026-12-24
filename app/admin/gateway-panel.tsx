"use client";
import { useState } from "react";
import type { adminPayment } from "../../payment-config";
const names = { zarinpal: "زرین‌پال", zibal: "زیبال" };
export default function GatewayPanel({
  config,
  active,
}: {
  config: Awaited<ReturnType<typeof adminPayment>>;
  active: { id: string; label: string }[];
}) {
  const [enabled, setEnabled] = useState(config.enabled),
    [preferred, setPreferred] = useState(config.preferred),
    [sandbox, setSandbox] = useState(config.sandbox),
    [sbBusy, setSbBusy] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function toggleSandbox() {
    setSbBusy(true);
    setError("");
    try {
      const next = !sandbox;
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          op: "sandboxSettings",
          payment: next ? "on" : "off",
        }),
      });
      if (!res.ok) throw Error();
      location.replace("/admin?tab=25&saved=1");
    } catch {
      setError("تغییر حالت آزمایشی درگاه انجام نشد.");
      setSbBusy(false);
    }
  }
  const current = enabled[preferred]
    ? preferred
    : enabled.zibal
      ? "zibal"
      : "zarinpal";
  return (
    <form
      className="gateway-admin"
      method="post"
      autoComplete="off"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.currentTarget));
        setBusy(true);
        setError("");
        try {
          const res = await fetch("/api/admin", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...data,
              op: "paymentSettings",
              preferred: current,
            }),
          });
          if (!res.ok) throw Error();
          location.replace("/admin?tab=25&saved=1");
        } catch {
          setBusy(false);
          setError(
            "ذخیره نشد. کد پذیرنده، کلید رمزگذاری سرور و دسترسی مدیر را بررسی کنید.",
          );
        }
      }}
    >
      <div className="gateway-info sbInlineBar">
        <div>
          درگاه‌های فعلی به ترتیب نمایش در تسویه‌حساب:{" "}
          <span className={sandbox ? "catPill warn" : "catPill ok"}>
            {sandbox ? "حالت پرداخت آزمایشی (تست)" : "حالت پرداخت واقعی"}
          </span>
          <br />
          <strong>
            {active.map((g) => g.label).join("، ") || "هیچ درگاهی در دسترس نیست"}
          </strong>
        </div>
        <button
          type="button"
          className={sandbox ? "primary opsTinyBtn" : "outline opsTinyBtn"}
          disabled={sbBusy}
          onClick={toggleSandbox}
        >
          {sbBusy
            ? "در حال تغییر…"
            : sandbox
              ? "خروج از حالت تست (پرداخت واقعی)"
              : "فعال‌سازی درگاه آزمایشی (تست)"}
        </button>
      </div>
      <div className="gateway-columns">
        {config.configured.map(({ id, saved, fallback }) => (
          <fieldset key={id}>
            <legend>{names[id]}</legend>
            <label>
              وضعیت
              <select
                name={id}
                value={enabled[id] ? "on" : "off"}
                onChange={(e) => {
                  const on = e.target.value === "on";
                  setEnabled({ ...enabled, [id]: on });
                  if (!on && current === id)
                    setPreferred(id === "zibal" ? "zarinpal" : "zibal");
                }}
              >
                <option value="on">فعال</option>
                <option value="off">غیرفعال</option>
              </select>
            </label>
            <label>
              کد پذیرنده
              <input
                dir="ltr"
                name={id + "Code"}
                type="password"
                autoComplete="new-password"
                minLength={5}
                maxLength={160}
                pattern="[A-Za-z0-9._\\-]+"
                placeholder={saved || fallback ? "••••••••" : ""}
              />
            </label>
            <small>
              {saved
                ? "کد در پنل ذخیره شده"
                : fallback
                  ? "کد از سرور خوانده می‌شود"
                  : "کدی ثبت نشده"}
            </small>
            {saved && (
              <label>
                <input type="checkbox" name={id + "Clear"} /> حذف کد پنل{" "}
                {fallback ? "و بازگشت به کد سرور" : ""}
              </label>
            )}
          </fieldset>
        ))}
      </div>
      <label>
        درگاه پیش‌فرض
        <select
          name="preferred"
          value={current}
          disabled={!enabled.zibal && !enabled.zarinpal}
          onChange={(e) => setPreferred(e.target.value as typeof preferred)}
        >
          {config.configured.map(({ id }) => (
            <option key={id} disabled={!enabled[id]} value={id}>
              {names[id]}
            </option>
          ))}
        </select>
      </label>
      <small>
        برای حفظ کد فعلی، فیلد کد را خالی بگذارید. پیش از تغییر کد، تراکنش‌های
        باز را بررسی کنید. اگر درگاه پیش‌فرض کد نداشته باشد، اولین درگاه قابل
        استفاده انتخاب می‌شود.
      </small>
      {config.dev && (
        <small>
          بدون کد، پرداخت محلی شبیه‌سازی می‌شود. با ورود کد پذیرنده، اتصال به
          سرویس پرداخت برقرار می‌شود.
        </small>
      )}
      {!enabled.zibal && !enabled.zarinpal && (
        <strong>با این تنظیم، پرداخت سفارش جدید متوقف می‌شود.</strong>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={busy}>
        {busy ? "در حال ذخیره…" : "ذخیره تنظیمات درگاه"}
      </button>
    </form>
  );
}
