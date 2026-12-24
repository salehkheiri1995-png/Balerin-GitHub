"use client";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  UserRound,
  LockKeyhole,
  Eye,
  EyeOff,
  Mail,
  Smartphone,
  Sparkles,
  Truck,
  Heart,
  PackageCheck,
  KeyRound,
  UserPlus,
  CheckCircle2,
} from "lucide-react";
import { identifier, normalizeDigits } from "../identifier";
import type { StoreData } from "../data";
import { money, fa } from "../money";
import { ShopImage } from "./shop-image";

type Mode = "pass" | "quick" | "register" | "reset";
type Channel = { id: "sms" | "email"; masked: string; enabled: boolean };

export default function SignIn({
  copy,
  logo,
  theme,
  mail,
  sms,
  manage,
  checkout = false,
  isManager = false,
  tab,
  back,
  products,
  initial,
}: {
  copy: Record<string, string>;
  logo: string;
  theme?: string;
  mail: boolean;
  sms: boolean;
  manage: boolean;
  checkout?: boolean;
  isManager?: boolean;
  tab?: string;
  back?: string;
  products: StoreData["products"];
  initial?: string;
}) {
  const branding = theme ? JSON.parse(theme) : null;
  const [value, set] = useState(""),
    [mode, choose] = useState<Mode>(
      manage
        ? "quick"
        : initial === "reset"
          ? "reset"
          : initial === "register"
            ? "register"
            : "pass",
    ),
    [stage, step] = useState<"id" | "channel" | "code" | "password">("id"),
    [channels, setChannels] = useState<Channel[]>([]),
    [selectedChannel, setSelectedChannel] = useState<"sms" | "email">("sms"),
    [sentMasked, setSentMasked] = useState(""),
    [otpInput, setOtpInput] = useState(""),
    [demo, show] = useState(""),
    [error, report] = useState(""),
    [busy, wait] = useState(false),
    [seconds, tick] = useState(0),
    [visible, reveal] = useState(false),
    [secret, write] = useState(""),
    [name, rename] = useState("");

  const id = identifier(value);
  const admin =
    !checkout &&
    (manage ||
      (!id.includes("@") &&
        !/^[+\d]/.test(id) &&
        !!id &&
        (mode === "quick" || mode === "pass")));
  const isReset = mode === "reset";
  const isRegister = mode === "register";
  const showPasswordInput =
    stage === "password" ||
    (mode === "pass" && stage === "id") ||
    (isRegister && stage === "id") ||
    (isReset && stage === "code");

  const picks = products
    .filter((p) => p.images.length)
    .sort((a, b) => b.units - a.units || b.views - a.views)
    .slice(0, 3);

  useEffect(() => {
    if (seconds > 0) {
      const timer = setTimeout(() => tick(seconds - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [seconds]);

  function swap(m: Mode) {
    choose(m);
    step("id");
    setChannels([]);
    setSentMasked("");
    setOtpInput("");
    report("");
    show("");
    write("");
    reveal(false);
  }

  function finishCustomerRedirect() {
    if (back) location.assign("/product/" + encodeURIComponent(back));
    else if (initial) location.assign("/account");
    else location.reload();
  }

  async function sendOtp(ch: "sms" | "email") {
    wait(true);
    report("");
    try {
      const res = await fetch("/api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ op: "otp", phone: id, channel: ch }),
      });
      const info = await res.json();
      if (!res.ok) {
        report(info.error || "ارسال کد انجام نشد.");
        return;
      }
      setSelectedChannel(info.channel || ch);
      setSentMasked(info.masked || "");
      show(info.code || "");
      setOtpInput("");
      step("code");
      tick(60);
    } catch {
      report("ارتباط برقرار نشد. دوباره تلاش کنید.");
    } finally {
      wait(false);
    }
  }

  async function run() {
    if (busy) return;
    report("");

    // Admin login flow
    if (stage === "id" && admin) {
      if (mode === "pass" && secret) {
        // Direct admin login from pass tab
      } else {
        step("password");
        return;
      }
    }
    const isAdminSubmit = stage === "password" || (stage === "id" && admin && mode === "pass");
    if (isAdminSubmit) {
      wait(true);
      try {
        const res = await fetch("/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            op: "adminLogin",
            login: value.trim(),
            password: secret,
          }),
        });
        if (!res.ok) {
          report("نام کاربری یا رمز مدیر درست نیست یا تعداد تلاش‌ها بیش از حد مجاز است.");
          return;
        }
        location.assign("/admin" + (tab && /^\d+$/.test(tab) ? "?tab=" + tab : ""));
      } catch {
        report("ارتباط برقرار نشد. دوباره تلاش کنید.");
      } finally {
        wait(false);
      }
      return;
    }

    // Validate customer identifier (mobile or email)
    if (
      id.includes("@")
        ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id)
        : !/^09\d{9}$/.test(id)
    ) {
      return report("شماره موبایل (مثلاً 09123456789) یا ایمیل معتبر وارد کنید.");
    }

    // 1. Direct Registration with Mobile/Email + Password
    if (isRegister && stage === "id") {
      if (name.trim().length < 2)
        return report("نام و نام خانوادگی خود را وارد کنید.");
      if (secret.length < 8)
        return report("رمز عبور باید حداقل ۸ نویسه باشد.");
      wait(true);
      try {
        const res = await fetch("/api", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            op: "registerPassword",
            phone: id,
            name: name.trim(),
            password: secret,
          }),
        });
        const info = await res.json();
        if (!res.ok) {
          report(info.error || "ثبت‌نام انجام نشد.");
          return;
        }
        finishCustomerRedirect();
      } catch {
        report("ارتباط برقرار نشد. دوباره تلاش کنید.");
      } finally {
        wait(false);
      }
      return;
    }

    // 2. Password Login (works with mobile OR linked email!)
    if (mode === "pass" && stage === "id") {
      if (!secret) return report("رمز عبور را وارد کنید.");
      wait(true);
      try {
        const res = await fetch("/api", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            op: "customerLogin",
            phone: id,
            password: secret,
          }),
        });
        const info = await res.json();
        if (!res.ok) {
          report(info.error || "شناسه یا رمز عبور اشتباه است.");
          return;
        }
        finishCustomerRedirect();
      } catch {
        report("ارتباط برقرار نشد. دوباره تلاش کنید.");
      } finally {
        wait(false);
      }
      return;
    }

    // 3. OTP Login or Password Reset — Step A: Check linked channels
    if ((mode === "quick" || isReset) && stage === "id") {
      wait(true);
      try {
        const res = await fetch("/api", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ op: "otpChannels", phone: id }),
        });
        const info = await res.json();
        if (!res.ok) {
          report(info.error || "بررسی حساب ناموفق بود.");
          return;
        }
        const avail: Channel[] = (info.channels || []).filter((c: Channel) => c.enabled);
        if (!avail.length) {
          report("ارسال کد برای این روش در حال حاضر غیرفعال است.");
          return;
        }
        if (avail.length > 1) {
          setChannels(avail);
          setSelectedChannel(avail[0].id);
          step("channel");
          return;
        }
        // Only one channel available — send OTP directly!
        wait(false);
        await sendOtp(avail[0].id);
        return;
      } catch {
        report("ارتباط برقرار نشد. دوباره تلاش کنید.");
      } finally {
        wait(false);
      }
      return;
    }

    // 4. OTP Channel Selection -> Send OTP
    if (stage === "channel") {
      await sendOtp(selectedChannel);
      return;
    }

    // 5. Verify 6-digit OTP (+ optional new password for reset)
    if (stage === "code") {
      const cleanCode = normalizeDigits(otpInput).trim();
      if (!/^\d{6}$/.test(cleanCode))
        return report("کد تأیید شش‌رقمی را وارد کنید.");
      if (isReset && secret.length < 8)
        return report("رمز عبور جدید باید حداقل ۸ نویسه باشد.");
      wait(true);
      try {
        const res = await fetch("/api", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            op: "verify",
            phone: id,
            channel: selectedChannel,
            code: cleanCode,
            ...(isReset ? { newPassword: secret } : {}),
          }),
        });
        const info = await res.json();
        if (!res.ok) {
          report(info.error || "کد اشتباه یا منقضی شده است.");
          return;
        }
        finishCustomerRedirect();
      } catch {
        report("ارتباط برقرار نشد. دوباره تلاش کنید.");
      } finally {
        wait(false);
      }
    }
  }

  const Who = admin
    ? UserRound
    : id.includes("@")
      ? Mail
      : /^\d/.test(id)
        ? Smartphone
        : UserRound;

  return (
    <div className="authArea">
      <div className="authShell">
        <div className="authCover">
          <div className="authBrand">
            <a href="/">
              <ShopImage
                src={logo}
                alt="بالرین"
                width={96}
                height={96}
                sizes="96px"
                quality={80}
              />
            </a>
            <div>
              <strong>{branding?.brand || "بوتیک بالرین"}</strong>
              <small>{branding?.tagline || "پوشاک و اکسسوری زنانه"}</small>
            </div>
            <div className="authThumbs">
              {picks.slice(0, 2).map((p) => (
                <ShopImage
                  key={p.id}
                  src={p.images[0].url}
                  alt=""
                  width={64}
                  height={85}
                  sizes="64px"
                  quality={70}
                />
              ))}
            </div>
          </div>
          <div className="authPitch">
            <h2>{manage ? "مدیریت فروشگاه بالرین" : copy.welcome}</h2>
            <p>
              {manage
                ? "سفارش‌ها، موجودی و پیام‌های مشتریان را از پنل مدیریت دنبال کنید."
                : "با شماره موبایل یا ایمیل وارد شوید؛ هر زمان خواستید رمز بگذارید یا راه تماس دوم را به حسابتان متصل کنید."}
            </p>
          </div>
          {!!picks.length && (
            <div className="authShow">
              <div>
                {copy.selected}
                <a href="/shop">{copy.seeShop}</a>
              </div>
              <div>
                {picks.map((p) => (
                  <a key={p.id} href={"/product/" + p.slug}>
                    <ShopImage
                      src={p.images[0].url}
                      alt={p.name}
                      width={140}
                      height={186}
                      sizes="140px"
                      quality={72}
                    />
                    {p.sale && p.sale < p.price ? (
                      <b>{fa(Math.round((1 - p.sale / p.price) * 100))}٪</b>
                    ) : null}
                    <strong>{p.name}</strong>
                    <small>{money(p.sale ?? p.price)}</small>
                  </a>
                ))}
              </div>
            </div>
          )}
          <div className="authBenefits">
            <span>
              <Truck />
              ارسال سراسری
            </span>
            <span>
              <PackageCheck />
              پیگیری سفارش
            </span>
            <span>
              <Heart />
              علاقه‌مندی‌ها
            </span>
          </div>
        </div>

        <section className="shared-login authEntry">
          <div className="authBadge">
            <Sparkles size={15} />
            {manage || stage === "password"
              ? "مدیریت بالرین"
              : copy.accountTitle}
          </div>

          {!manage && stage !== "password" && (
            <div className="authModeTabs" role="tablist" aria-label="روش ورود">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "pass"}
                className={mode === "pass" ? "on" : ""}
                onClick={() => swap("pass")}
              >
                <LockKeyhole size={14} />
                ورود با رمز
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "quick"}
                className={mode === "quick" ? "on" : ""}
                onClick={() => swap("quick")}
              >
                <KeyRound size={14} />
                کد یک‌بارمصرف
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "register"}
                className={mode === "register" ? "on" : ""}
                onClick={() => swap("register")}
              >
                <UserPlus size={14} />
                ثبت‌نام
              </button>
            </div>
          )}

          <h1>
            {stage === "password" || manage
              ? "ورود مدیر"
              : isReset
                ? "بازیابی رمز عبور"
                : stage === "channel"
                  ? "انتخاب روش دریافت کد"
                  : stage === "code"
                    ? "وارد کردن کد تأیید"
                    : isRegister
                      ? "ایجاد حساب کاربری"
                      : mode === "pass"
                        ? "ورود با رمز عبور"
                        : "ورود سریع با کد"}
          </h1>

          <p>
            {stage === "channel"
              ? "برای این حساب هم موبایل و هم ایمیل ثبت شده است؛ روش دریافت کد را انتخاب کنید:"
              : stage === "code"
                ? `کد شش‌رقمی به ${sentMasked || id} (${selectedChannel === "email" ? "ایمیل" : "پیامک"}) ارسال شد.`
                : manage || stage === "password"
                  ? "برای ورود به پنل از نام کاربری و رمز مدیریت استفاده کنید."
                  : isRegister
                    ? "با شماره موبایل یا ایمیل و یک رمز عبور ثبت‌نام کنید. (تأیید شماره موبایل پیش از خرید انجام می‌شود)"
                    : isReset
                      ? "موبایل یا ایمیل خود را وارد کنید تا کد بازیابی برای شما ارسال شود."
                      : mode === "pass"
                        ? "با شماره موبایل یا ایمیل متصل به حساب و رمز عبور وارد شوید."
                        : "شماره موبایل یا ایمیل خود را وارد کنید؛ اگر هر دو متصل باشند می‌توانید روش ارسال کد را انتخاب کنید."}
          </p>

          {checkout && isManager && (
            <div className="addrNotice" role="status">
              <span>
                شما با حساب مدیریت وارد شده‌اید؛ برای تکمیل خرید، با شماره
                موبایل یا ایمیل مشتری وارد شوید.
              </span>
            </div>
          )}

          {stage === "code" && demo && (
            <div className="authDemoBox" role="status">
              <div>
                <strong>حالت آزمایشی فعال است</strong>
                <span>
                  کد تأیید تستی: <bdi dir="ltr">{demo}</bdi>
                </span>
              </div>
              <button
                type="button"
                className="outline"
                onClick={() => setOtpInput(demo)}
              >
                <CheckCircle2 size={14} />
                درج خودکار کد
              </button>
            </div>
          )}

          <form
            method="post"
            onSubmit={(e) => {
              e.preventDefault();
              void run();
            }}
          >
            <label>
              {manage || stage === "password"
                ? "نام کاربری مدیر"
                : checkout
                  ? "شماره موبایل یا ایمیل *"
                  : mode === "quick" || mode === "pass"
                    ? "شماره موبایل، ایمیل (یا نام کاربری مدیر) *"
                    : "شماره موبایل یا ایمیل *"}
              <span className="authInput">
                <Who />
                <input
                  autoComplete="username"
                  name="identifier"
                  value={value}
                  dir="ltr"
                  placeholder="09123456789 یا name@gmail.com"
                  required
                  readOnly={stage !== "id"}
                  maxLength={180}
                  onChange={(e) => {
                    set(e.target.value);
                    report("");
                  }}
                />
                {stage !== "id" && (
                  <button type="button" onClick={() => swap(mode)}>
                    تغییر
                  </button>
                )}
              </span>
            </label>

            {isRegister && stage === "id" && (
              <label>
                نام و نام خانوادگی *
                <span className="authInput">
                  <UserRound />
                  <input
                    required
                    minLength={2}
                    maxLength={90}
                    value={name}
                    placeholder="مثلاً سارا محمدی"
                    onChange={(e) => rename(e.target.value)}
                  />
                </span>
              </label>
            )}

            {stage === "channel" && (
              <div className="authChannelList" role="radiogroup" aria-label="کانال ارسال کد">
                {channels.map((ch) => (
                  <label
                    key={ch.id}
                    className={
                      "authChannelCard" + (selectedChannel === ch.id ? " on" : "")
                    }
                  >
                    <input
                      type="radio"
                      name="otpChannel"
                      checked={selectedChannel === ch.id}
                      onChange={() => setSelectedChannel(ch.id)}
                    />
                    {ch.id === "sms" ? <Smartphone size={18} /> : <Mail size={18} />}
                    <div>
                      <strong>
                        {ch.id === "sms"
                          ? "ارسال کد پیامکی به موبایل متصل"
                          : "ارسال کد به ایمیل"}
                      </strong>
                      <small dir="ltr">{ch.masked}</small>
                    </div>
                  </label>
                ))}
              </div>
            )}

            {stage === "code" && (
              <label>
                کد تأیید شش‌رقمی *
                <span className="authInput">
                  <KeyRound />
                  <input
                    autoFocus
                    autoComplete="one-time-code"
                    name="code"
                    inputMode="numeric"
                    pattern="[0-9۰-۹٠-٩]{6}"
                    maxLength={6}
                    dir="ltr"
                    required
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                  />
                </span>
              </label>
            )}

            {showPasswordInput && (
              <label>
                {isRegister || isReset
                  ? "رمز عبور (حداقل ۸ نویسه) *"
                  : "رمز عبور *"}
                <span className="authInput">
                  <LockKeyhole />
                  <input
                    dir="ltr"
                    name="password"
                    type={visible ? "text" : "password"}
                    autoComplete={
                      isRegister || isReset ? "new-password" : "current-password"
                    }
                    autoFocus={stage === "password"}
                    required
                    minLength={isRegister || isReset ? 8 : 1}
                    maxLength={stage === "password" ? 300 : 72}
                    value={secret}
                    onChange={(e) => write(e.target.value)}
                  />
                  <button
                    type="button"
                    aria-label={visible ? "پنهان کردن رمز" : "نمایش رمز"}
                    onClick={() => reveal(!visible)}
                  >
                    {visible ? <EyeOff /> : <Eye />}
                  </button>
                </span>
                {(isRegister || isReset) && (
                  <meter
                    min={0}
                    max={4}
                    value={
                      Number(secret.length >= 8) +
                      Number(secret.length >= 12) +
                      Number(/\d/.test(secret)) +
                      Number(/[^a-zA-Z0-9]/.test(secret))
                    }
                  />
                )}
              </label>
            )}

            {error && <div role="alert">{error}</div>}

            <button disabled={busy || !value.trim()} className="primary">
              {busy
                ? "لطفاً صبر کنید…"
                : stage === "code"
                  ? isReset
                    ? "تغییر رمز و ورود"
                    : "تأیید و ورود"
                  : stage === "channel"
                    ? selectedChannel === "sms"
                      ? "ارسال کد پیامکی"
                      : "ارسال کد به ایمیل"
                    : isRegister
                      ? "ساخت حساب کاربری"
                      : mode === "pass" && !admin
                        ? "ورود به حساب"
                        : admin && stage === "id"
                          ? "ادامه ورود مدیر"
                          : stage === "password"
                            ? "ورود مدیر"
                            : "ادامه و دریافت کد"}
              <ArrowLeft size={18} />
            </button>

            {stage === "code" && (
              <button
                type="button"
                disabled={busy || !!seconds}
                onClick={() => sendOtp(selectedChannel)}
              >
                ارسال دوباره کد {seconds ? `(${fa(seconds)} ثانیه)` : ""}
              </button>
            )}
          </form>

          {manage ? (
            <a className="altAuth" href="/account">
              ورود مشتری
            </a>
          ) : (
            <div className="authBack">
              {mode === "pass" && stage === "id" && (
                <>
                  <button type="button" onClick={() => swap("reset")}>
                    رمز عبور را فراموش کرده‌اید؟
                  </button>
                  <button type="button" onClick={() => swap("quick")}>
                    ورود بدون رمز (کد پیامکی / ایمیل)
                  </button>
                </>
              )}
              {(isReset || stage !== "id") && (
                <button type="button" onClick={() => swap("pass")}>
                  <ArrowRight size={16} />
                  بازگشت به ورود با رمز
                </button>
              )}
              {mode === "quick" && stage === "id" && !sms && !mail && (
                <small>ارسال کد یک‌بارمصرف در حال حاضر غیرفعال است.</small>
              )}
            </div>
          )}

          <small>
            ورود یا ثبت‌نام شما به معنی پذیرش <a href="/terms">قوانین</a> و{" "}
            <a href="/privacy">حریم خصوصی</a> بالرین است.
          </small>
        </section>
      </div>
    </div>
  );
}
