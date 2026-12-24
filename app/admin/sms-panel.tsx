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
    [sandbox, setSandbox] = useState(config.sandbox),
    [dirty, setDirty] = useState(false),
    [busy, setBusy] = useState(false),
    [sbBusy, setSbBusy] = useState(false),
    [result, setResult] = useState(""),
    [error, setError] = useState("");

  const selected = config.providers.find((x) => x.id === provider)!;
  const active = config.providers.find((x) => x.id === config.provider)!;
  const live = !sandbox && (active.saved || active.env);

  async function toggleSandbox() {
    setSbBusy(true);
    setError("");
    setResult("");
    try {
      const next = !sandbox;
      const r = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          op: "sandboxSettings",
          sms: next ? "on" : "off",
        }),
      });
      if (!r.ok) throw Error();
      setSandbox(next);
      setResult(
        next
          ? "حالت آزمایشی پیامک روشن شد. کدهای تأیید بدون ارسال واقعی روی صفحه نمایش داده می‌شوند."
          : "حالت آزمایشی پیامک خاموش شد. از این پس ارسال از طریق سرویس‌دهنده انتخاب‌شده انجام می‌شود.",
      );
    } catch {
      setError("تغییر حالت آزمایشی پیامک انجام نشد.");
    } finally {
      setSbBusy(false);
    }
  }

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
      const info = await r.json().catch(() => ({}));
      if (!r.ok) {
        throw new Error(info.error || "");
      }
      if (!test) {
        location.replace("/admin?tab=26&saved=1");
        return;
      }
      setResult(
        info.simulated
          ? "تست شبیه‌سازی موفق بود (حالت آزمایشی). هیچ پیامک واقعی ارسال نشد."
          : info.success
            ? "سرویس‌دهنده درخواست ارسال را پذیرفت. دریافت پیامک را روی گوشی بررسی کنید."
            : "ارسال ناموفق بود. اعتبار پنل، کلید API و شماره خط فرستنده را بررسی کنید.",
      );
    } catch (ex) {
      const msg = ex instanceof Error ? ex.message : "";
      if (test)
        setResult(
          msg ||
            "تست انجام نشد. شماره و تنظیمات را بررسی کنید یا کمی بعد دوباره تلاش کنید.",
        );
      else
        setError(
          msg ||
            "ذخیره نشد. کلید API، شماره خط و کلید رمزگذاری سرور را بررسی کنید.",
        );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="sms-admin">
      <div className="gateway-info sbInlineBar">
        <div>
          سرویس فعلی: <strong>{active.name}</strong> •{" "}
          <span className={sandbox ? "catPill warn" : live ? "catPill ok" : "catPill muted"}>
            {sandbox
              ? "حالت آزمایشی (تست)"
              : live
                ? "ارسال واقعی فعال"
                : config.dev
                  ? "شبیه‌سازی محلی"
                  : "کلید ثبت نشده"}
          </span>
          <br />
          پشتیبانی از ۷ سامانه پیامکی ایرانی (کاوه‌نگار، SMS.ir، ملی‌پیامک، فراز اس‌ام‌اس / آی‌پی‌پنل، قاصدک، پارس‌گرین و وب‌سرویس سفارشی)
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
              ? "خروج از حالت تست (ارسال واقعی)"
              : "فعال‌سازی حالت تست پیامک"}
        </button>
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
        <h3>انتخاب سرویس‌دهنده پیامک</h3>
        <div className="smsProvGrid" role="radiogroup" aria-label="سرویس‌دهنده پیامک">
          {config.providers.map((p) => (
            <button
              key={p.id}
              type="button"
              className={"smsProvBtn" + (provider === p.id ? " on" : "")}
              onClick={() => {
                setProvider(p.id);
                setDirty(true);
              }}
            >
              <strong>{p.name}</strong>
              <small dir="ltr">{p.site}</small>
              {(p.saved || p.env) && <span className="catPill ok">متصل</span>}
            </button>
          ))}
        </div>

        <input type="hidden" name="provider" value={provider} />

        <div className="gateway-columns" key={provider}>
          <label>
            کلید API (توکن وب‌سرویس) {!selected.saved && !selected.env ? "*" : ""}
            <input
              dir="ltr"
              type="password"
              name="apiKey"
              autoComplete="new-password"
              minLength={5}
              maxLength={512}
              placeholder={selected.saved || selected.env ? "•••••••• (ذخیره‌شده)" : "کلید API را وارد کنید"}
            />
            <small>
              {selected.saved
                ? "ذخیره‌شده در پنل (برای حفظ کلید فعلی، خالی بگذارید)"
                : selected.env
                  ? "تنظیم‌شده در متغیر سرور"
                  : "هنوز کلیدی ثبت نشده است"}
            </small>
          </label>

          <label>
            شماره خط فرستنده {selected.senderRequired ? "*" : "(اختیاری)"}
            <input
              dir="ltr"
              inputMode="numeric"
              name="sender"
              defaultValue={selected.sender}
              placeholder="مثلاً 30005088 یا 5000400..."
              maxLength={16}
              pattern="[0-9۰-۹٠-٩]{3,16}"
            />
            <small>{selected.hint}</small>
          </label>

          {provider === "custom" && (
            <label style={{ gridColumn: "1 / -1" }}>
              آدرس وب‌سرویس HTTPS (برای پنل‌های دیگر) *
              <input
                dir="ltr"
                type="url"
                name="endpoint"
                defaultValue={selected.endpoint}
                placeholder="https://api.example-sms.ir/v1/send"
              />
              <small>
                درخواست POST با بدنه JSON شامل <code>apiKey, sender, receptor, to, mobile, message</code> و هدر <code>Authorization: Bearer</code> ارسال می‌شود.
              </small>
            </label>
          )}

          {selected.saved && (
            <label>
              <input type="checkbox" name="clear" /> حذف کلید ذخیره‌شده در پنل{" "}
              {selected.env ? "و بازگشت به کلید سرور" : ""}
            </label>
          )}
        </div>

        {error ? (
          <strong role="alert">{error}</strong>
        ) : (
          saved &&
          !dirty && <strong role="status">تنظیمات پنل پیامک ذخیره شد.</strong>
        )}
        <button className="primary" disabled={busy}>
          {busy ? "در حال ذخیره…" : "ذخیره تنظیمات پنل پیامک"}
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
            ? "ابتدا تغییرات بالا را ذخیره کنید."
            : sandbox
              ? "حالت آزمایشی روشن است — تست بدون هزینه و بدون ارسال واقعی اجرا می‌شود."
              : live
                ? "یک پیامک واقعی از خط انتخاب‌شده ارسال می‌شود."
                : config.dev
                  ? "بدون کلید، فقط مسیر داخلی ارسال بررسی می‌شود."
                  : "ابتدا کلید API را وارد کنید یا حالت تست را فعال کنید."}
        </small>
        <button
          disabled={busy || dirty || (!live && !sandbox && !config.dev)}
          className="primary"
        >
          {busy
            ? "در حال پردازش…"
            : live
              ? "ارسال پیامک واقعی تستی"
              : "اجرای تست آزمایشی"}
        </button>
        {result && <strong role="status">{result}</strong>}
        <a href="?tab=10">مشاهده گزارش پیامک‌ها ←</a>
      </form>
    </div>
  );
}
