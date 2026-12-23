"use client";
import { useState } from "react";
import type { smsPanel } from "../../sms-config";
type Config = Awaited<ReturnType<typeof smsPanel>>;
export default function SmsPanel({
  config,
  saved,
}: {
  config: Config;
  saved: boolean;
}) {
  const [provider, setProvider] = useState(config.provider),
    [dirty, setDirty] = useState(false),
    [busy, setBusy] = useState(false),
    [result, setResult] = useState(""),
    [error, setError] = useState("");
  const selected = config.providers.find((x) => x.id === provider)!;
  const active = config.providers.find((x) => x.id === config.provider)!;
  const live = active.saved || active.env;
  async function submit(e: React.FormEvent<HTMLFormElement>, test: boolean) {
    e.preventDefault();
    if (busy || (test && dirty)) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (
      test &&
      live &&
      !confirm("یک پیامک واقعی با هزینه پنل به " + data.phone + " ارسال شود؟")
    )
      return;
    setBusy(true);
    setResult("");
    setError("");
    try {
      const r = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          op: test ? "smsTest" : "smsSettings",
          provider,
          mode: live ? "live" : "demo",
        }),
      });
      if (!r.ok) throw Error();
      if (!test) {
        location.replace("/admin?tab=26&saved=1");
        return;
      }
      const info = await r.json();
      setResult(
        info.simulated
          ? "تست محلی موفق بود. هیچ پیامکی ارسال نشد."
          : info.success
            ? "سرویس‌دهنده درخواست ارسال را پذیرفت. دریافت را روی گوشی بررسی کنید."
            : "ارسال ناموفق بود. اعتبار پنل، کلید و خط فرستنده را بررسی کنید.",
      );
    } catch {
      if (test)
        setResult(
          "تست انجام نشد. شماره و تنظیمات را بررسی کنید یا کمی بعد دوباره تلاش کنید.",
        );
      else
        setError(
          "ذخیره نشد. کلید، شماره خط و کلید رمزگذاری سرور را بررسی کنید.",
        );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="sms-admin">
      <div className="gateway-info">
        سرویس فعلی • <strong>{active.name}</strong> •{" "}
        {live ? "ارسال واقعی" : config.dev ? "شبیه‌سازی محلی" : "بدون کلید"}
        <br />
        ورود، وضعیت سفارش و اطلاع‌رسانی موجودی
      </div>
      <form
        className="gateway-admin"
        autoComplete="off"
        method="post"
        onChange={() => {
          setDirty(true);
          setResult("");
        }}
        onSubmit={(e) => submit(e, false)}
      >
        <label>
          سرویس‌دهنده
          <select
            name="provider"
            value={provider}
            onChange={(e) => setProvider(e.target.value as Config["provider"])}
          >
            {config.providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <div className="gateway-columns" key={provider}>
          <label>
            کلید API
            <input
              dir="ltr"
              type="password"
              name="apiKey"
              autoComplete="new-password"
              minLength={5}
              maxLength={512}
              placeholder={selected.saved || selected.env ? "••••••••" : ""}
            />
            <small>
              {selected.saved
                ? "ذخیره‌شده در پنل"
                : selected.env
                  ? "تنظیم‌شده در سرور"
                  : "کلیدی ثبت نشده"}{" "}
              • برای حفظ کلید، خالی بگذارید.
            </small>
          </label>
          <label>
            شماره فرستنده
            <input
              dir="ltr"
              inputMode="numeric"
              name="sender"
              defaultValue={selected.sender}
              placeholder="3000…"
              maxLength={16}
              pattern="[0-9۰-۹٠-٩]{3,16}"
            />
            <small>
              {provider === "smsir"
                ? "برای ارسال از SMS.ir شماره خط لازم است."
                : "در صورت خالی بودن از خط پیش‌فرض کاوه‌نگار استفاده می‌شود."}
            </small>
          </label>
          {selected.saved && (
            <label>
              <input type="checkbox" name="clear" /> حذف کلید پنل{" "}
              {selected.env ? "و بازگشت به کلید سرور" : ""}
            </label>
          )}
        </div>
        {error ? (
          <strong role="alert">{error}</strong>
        ) : (
          saved &&
          !dirty && <strong role="status">تنظیمات پیامک ذخیره شد.</strong>
        )}
        <button className="primary" disabled={busy}>
          ذخیره تنظیمات پیامک
        </button>
      </form>
      <form
        className="gateway-admin"
        method="post"
        onSubmit={(e) => submit(e, true)}
      >
        <h3>ارسال پیامک تستی</h3>
        <label>
          شماره موبایل گیرنده
          <input
            type="tel"
            dir="ltr"
            placeholder="09xxxxxxxxx"
            pattern="[0-9۰-۹٠-٩]{11}"
            required
            name="phone"
            onChange={() => setResult("")}
          />
        </label>
        <small>
          {dirty
            ? "ابتدا تغییرات را ذخیره کنید."
            : live
              ? "یک پیامک واقعی از خط انتخاب‌شده ارسال می‌شود."
              : config.dev
                ? "بدون کلید، فقط مسیر داخلی ارسال بررسی می‌شود."
                : "ابتدا کلید API را وارد کنید."}
        </small>
        <button
          disabled={busy || dirty || (!live && !config.dev)}
          className="primary"
        >
          {busy
            ? "در حال پردازش…"
            : live
              ? "ارسال پیامک تستی"
              : "اجرای تست محلی"}
        </button>
        {result && <strong role="status">{result}</strong>}
        <a href="?tab=10">مشاهده گزارش پیامک‌ها ←</a>
      </form>
    </div>
  );
}
