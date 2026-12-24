"use client";
import { useState } from "react";
import type { mailPanel } from "../../email-config";
export default function MailPanel({
  config: c,
  saved,
}: {
  config: Awaited<ReturnType<typeof mailPanel>>;
  saved: boolean;
}) {
  const [busy, b] = useState(false),
    [sandbox, setSandbox] = useState(c.sandbox),
    [sbBusy, setSbBusy] = useState(false),
    [dirty, d] = useState(false),
    [error, e] = useState(""),
    [result, r] = useState(""),
    [mode, m] = useState(c.mode),
    [port, p] = useState(String(c.port));
  const live = !sandbox && (c.configured || c.env);
  async function toggleSandbox() {
    setSbBusy(true);
    e("");
    r("");
    try {
      const next = !sandbox;
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          op: "sandboxSettings",
          email: next ? "on" : "off",
        }),
      });
      if (!res.ok) throw Error();
      setSandbox(next);
      r(
        next
          ? "حالت آزمایشی ایمیل روشن شد. کدهای ایمیلی به‌صورت تستی روی صفحه نمایش داده می‌شوند."
          : "حالت آزمایشی ایمیل خاموش شد.",
      );
    } catch {
      e("تغییر حالت آزمایشی ایمیل انجام نشد.");
    } finally {
      setSbBusy(false);
    }
  }
  async function submit(ev: React.FormEvent<HTMLFormElement>, op: string) {
    ev.preventDefault();
    if (busy) return;
    const test = op === "mailTest",
      data = Object.fromEntries(new FormData(ev.currentTarget));
    if (
      test &&
      (dirty || (live && !confirm("ایمیل تستی به " + data.to + " ارسال شود؟")))
    )
      return;
    if (data.reset && !confirm("تنظیمات ذخیره‌شده در پنل حذف شود؟")) return;
    b(true);
    e("");
    r("");
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, version: c.version, op }),
      });
      if (!res.ok) throw Error();
      if (!test) {
        location.replace("/admin?tab=27&saved=1");
        return;
      }
      const info = await res.json();
      r(
        info.simulated
          ? "شبیه‌سازی موفق بود. ایمیلی ارسال نشد."
          : info.success
            ? "سرور SMTP ایمیل را پذیرفت. پوشه ورودی و هرزنامه را بررسی کنید."
            : "اتصال یا ارسال ناموفق بود. سرور، پورت، رمز و مجوز فرستنده را بررسی کنید.",
      );
    } catch {
      if (test)
        r(
          "تست انجام نشد. گیرنده و تنظیمات را بررسی کنید یا کمی بعد دوباره تلاش کنید.",
        );
      else
        e(
          "ذخیره نشد. مشخصات سرور و رمز را بررسی کنید. اگر تنظیمات تغییر کرده صفحه را تازه کنید.",
        );
    } finally {
      b(false);
    }
  }
  return (
    <div className="sms-admin">
      <div className="gateway-info sbInlineBar">
        <div>
          <strong>
            {sandbox
              ? "حالت آزمایشی ایمیل (تست)"
              : c.configured
                ? "تنظیمات پنل • " + c.host
                : c.env
                  ? "تنظیمات سرور"
                  : c.dev
                    ? "شبیه‌سازی محلی"
                    : "اتصال تنظیم نشده"}
          </strong>
          <p>ایمیل‌ها برای حساب‌هایی فرستاده می‌شوند که ایمیل به آن‌ها متصل است.</p>
          <a href="#templates">ویرایش متن و وضعیت ایمیل‌ها ↓</a> ·{" "}
          <a href="?tab=28">گزارش ایمیل‌ها</a>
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
              ? "خروج از حالت تست ایمیل"
              : "فعال‌سازی حالت تست ایمیل"}
        </button>
      </div>
      <form
        className="gateway-admin"
        method="post"
        autoComplete="off"
        onChange={() => {
          d(true);
          e("");
          r("");
        }}
        onSubmit={(ev) => submit(ev, "mailSettings")}
      >
        <h3>اتصال SMTP</h3>
        <div className="gateway-columns">
          <label>
            سرور SMTP
            <input
              name="host"
              dir="ltr"
              required
              defaultValue={c.host}
              placeholder="smtp.example.com"
            />
          </label>
          <label>
            نوع اتصال
            <select
              name="mode"
              value={mode}
              onChange={(ev) => {
                const v = ev.target.value;
                m(v as typeof mode);
                p(v === "tls" ? "465" : v === "local" ? "1025" : "587");
              }}
            >
              <option value="starttls">STARTTLS</option>
              <option value="tls">TLS</option>
              {c.dev && <option value="local">صندوق محلی توسعه</option>}
            </select>
          </label>
          <label>
            پورت
            <input
              type="number"
              min="1"
              max="65535"
              name="port"
              required
              value={port}
              onChange={(ev) => p(ev.target.value)}
            />
          </label>
          <label>
            نام کاربری
            <input dir="ltr" name="username" defaultValue={c.username} />
          </label>
          <label>
            رمز SMTP
            <input
              type="password"
              name="password"
              autoComplete="new-password"
              dir="ltr"
              placeholder={c.hasPassword ? "••••••••" : ""}
            />
          </label>
          <label>
            آدرس فرستنده
            <input
              type="email"
              name="from"
              required
              dir="ltr"
              defaultValue={c.from}
            />
          </label>
          <label>
            نام فرستنده
            <input name="name" defaultValue={c.name} />
          </label>
        </div>
        <small>
          {mode === "local"
            ? "فقط برای صندوق آزمایشی روی 127.0.0.1 و پورت 1025، بدون نام کاربری و رمز."
            : "پورت‌های مجاز ۴۶۵، ۵۸۷، ۲۵۲۵ و ۲۵ هستند. برای حفظ رمز ذخیره‌شده آن را خالی بگذارید. با تغییر مشخصات اتصال یا نام کاربری، رمز را دوباره وارد کنید."}
        </small>
        {c.configured && (
          <label>
            <input type="checkbox" name="reset" /> حذف تنظیمات پنل و بازگشت به
            تنظیمات سرور
          </label>
        )}
        {error ? (
          <p role="alert">{error}</p>
        ) : (
          saved &&
          !dirty && <strong role="status">تنظیمات ایمیل ذخیره شد.</strong>
        )}
        <button className="primary" disabled={busy}>
          ذخیره تنظیمات ایمیل
        </button>
      </form>
      <form
        className="gateway-admin"
        method="post"
        onSubmit={(ev) => submit(ev, "mailTest")}
      >
        <h3>ارسال ایمیل تستی</h3>
        <label>
          آدرس گیرنده
          <input
            type="email"
            name="to"
            required
            dir="ltr"
            placeholder="name@example.com"
          />
        </label>
        {dirty && <small>ابتدا تغییرات اتصال را ذخیره کنید.</small>}
        <button
          className="primary"
          disabled={dirty || busy || (!live && !sandbox && !c.dev)}
        >
          {busy
            ? "در حال پردازش…"
            : live
              ? "ارسال ایمیل تستی"
              : "اجرای تست محلی"}
        </button>
        {result && <strong role="status">{result}</strong>}
      </form>
    </div>
  );
}
