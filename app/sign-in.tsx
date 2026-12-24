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
} from "lucide-react";
import { identifier, normalizeDigits } from "../identifier";
import type { StoreData } from "../data";
import { money, fa } from "../money";
import { ShopImage } from "./shop-image";
type Mode = "quick" | "pass" | "register" | "reset";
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
      initial === "reset"
        ? "reset"
        : initial === "register"
          ? "register"
          : "quick",
    ),
    [stage, step] = useState<"id" | "code" | "password">("id"),
    [demo, show] = useState(""),
    [error, report] = useState(""),
    [busy, wait] = useState(false),
    [seconds, tick] = useState(0),
    [visible, reveal] = useState(false),
    [secret, write] = useState(""),
    [name, rename] = useState("");
  const id = identifier(value),
    admin =
      !checkout &&
      (manage ||
        (!id.includes("@") && !/^[+\d]/.test(id) && !!id && mode === "quick")),
    setup = mode === "register" || mode === "reset",
    ask =
      stage === "password" || mode === "pass" || (setup && stage === "code");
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
    report("");
    show("");
    write("");
    reveal(false);
  }
  async function run(code?: string) {
    if (busy) return;
    report("");
    if (stage === "id" && admin) {
      step("password");
      return;
    }
    const manager = stage === "password",
      pass = mode === "pass";
    if (!manager) {
      if (
        id.includes("@")
          ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id)
          : !/^09\d{9}$/.test(id)
      )
        return report("شماره موبایل یا ایمیل معتبر وارد کنید.");
      if (!pass && (id.includes("@") ? !mail : !sms))
        return report("ارسال کد برای این روش غیرفعال است.");
    }
    wait(true);
    try {
      const payload = manager
        ? { op: "adminLogin", login: value.trim(), password: secret }
        : pass
          ? { op: "customerLogin", phone: id, password: secret }
          : code
            ? {
                op: "verify",
                phone: id,
                code: normalizeDigits(code),
                ...(setup
                  ? {
                      newPassword: secret,
                      name: mode === "register" ? name : undefined,
                    }
                  : {}),
              }
            : { op: "otp", phone: id };
      const res = await fetch(manager ? "/api/admin" : "/api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const info = await res.json();
      if (!res.ok) {
        report(
          manager
            ? "نام کاربری یا رمز درست نیست یا تعداد تلاش‌ها بیش از حد مجاز است."
            : info.error,
        );
        return;
      }
      if (manager) {
        location.assign(
          "/admin" + (tab && /^\d+$/.test(tab) ? "?tab=" + tab : ""),
        );
        return;
      }
      if (code || pass) {
        if (back) location.assign("/product/" + encodeURIComponent(back));
        else if (initial) location.assign("/account");
        else location.reload();
        return;
      }
      show(info.code || "");
      step("code");
      tick(60);
    } catch {
      report("ارتباط برقرار نشد. دوباره تلاش کنید.");
    } finally {
      wait(false);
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
              <ShopImage src={logo} alt="بالرین" width={96} height={96} sizes="96px" quality={80} />
            </a>
            <div>
              <strong>{branding?.brand || "بوتیک بالرین"}</strong>
              <small>{branding?.tagline || "پوشاک و اکسسوری زنانه"}</small>
            </div>
            <div className="authThumbs">
              {picks.slice(0, 2).map((p) => (
                <ShopImage key={p.id} src={p.images[0].url} alt="" width={64} height={85} sizes="64px" quality={70} />
              ))}
            </div>
          </div>
          <div className="authPitch">
            <h2>{manage ? "مدیریت فروشگاه بالرین" : copy.welcome}</h2>
            <p>
              {manage
                ? "سفارش‌ها، موجودی و پیام‌های مشتریان را از پنل مدیریت دنبال کنید."
                : "محبوب‌هایتان را ذخیره کنید، سفارش‌ها را دنبال کنید و از موجود شدن سایز دلخواهتان باخبر شوید."}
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
                    <ShopImage src={p.images[0].url} alt={p.name} width={140} height={186} sizes="140px" quality={72} />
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
          <h1>
            {stage === "password" || manage
              ? "ورود مدیر"
              : mode === "reset"
                ? "بازیابی رمز عبور"
                : stage === "code"
                  ? "تأیید حساب"
                  : mode === "register"
                    ? "ایجاد حساب کاربری"
                    : mode === "pass"
                      ? "ورود با رمز عبور"
                      : copy.authTitle}
          </h1>
          <p>
            {stage === "code"
              ? demo
                ? "کد آزمایشی " + demo + " • اعتبار دو دقیقه"
                : "کد شش‌رقمی برای شما ارسال شد. دو دقیقه اعتبار دارد."
              : manage || stage === "password"
                ? "برای ورود به پنل از حساب مدیریت استفاده کنید."
                : mode === "quick"
                  ? "با اولین تأیید کد، حساب شما ساخته می‌شود."
                  : setup
                    ? "ابتدا با کد یک‌بارمصرف هویتتان را تأیید کنید."
                    : "شناسه و رمز حساب مشتری را وارد کنید."}
          </p>
          {checkout && isManager && (
            <div className="addrNotice" role="status">
              <span>
                شما با حساب مدیریت وارد شده‌اید؛ برای تکمیل خرید، با شماره
                موبایل یا ایمیل مشتری وارد شوید.
              </span>
            </div>
          )}
          <form
            method="post"
            onSubmit={(e) => {
              e.preventDefault();
              void run(new FormData(e.currentTarget).get("code") as string);
            }}
          >
            <label>
              {manage || stage === "password"
                ? "نام کاربری مدیر"
                : checkout
                  ? "شماره موبایل یا ایمیل"
                  : mode === "quick"
                    ? "موبایل، ایمیل یا نام کاربری مدیر"
                    : "موبایل یا ایمیل"}
              <span className="authInput">
                <Who />
                <input
                  autoComplete="username"
                  name="identifier"
                  value={value}
                  dir="ltr"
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
            {stage === "code" && (
              <label>
                کد تأیید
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
                  />
                </span>
              </label>
            )}
            {stage === "code" && mode === "register" && (
              <label>
                نام و نام خانوادگی
                <span className="authInput">
                  <UserRound />
                  <input
                    required
                    value={name}
                    maxLength={90}
                    onChange={(e) => rename(e.target.value)}
                  />
                </span>
              </label>
            )}
            {ask && (
              <label>
                {setup ? "رمز جدید (حداقل ۸ نویسه)" : "رمز عبور"}
                <span className="authInput">
                  <LockKeyhole />
                  <input
                    dir="ltr"
                    name="password"
                    type={visible ? "text" : "password"}
                    autoComplete={setup ? "new-password" : "current-password"}
                    autoFocus={stage === "password"}
                    required
                    minLength={setup ? 8 : 1}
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
                {setup && (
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
                  ? setup
                    ? "ذخیره و ورود"
                    : "تأیید و ورود"
                  : ask
                    ? "ورود"
                    : admin
                      ? "ادامه"
                      : "دریافت کد"}
              <ArrowLeft size={18} />
            </button>
            {stage === "code" && (
              <button
                type="button"
                disabled={busy || !!seconds}
                onClick={() => run()}
              >
                ارسال دوباره {seconds ? fa(seconds) + " ثانیه" : ""}
              </button>
            )}
          </form>
          {manage ? (
            <a className="altAuth" href="/account">
              ورود مشتری
            </a>
          ) : stage === "id" && mode === "quick" ? (
            <>
              <div className="authOr">یا</div>
              <button className="altAuth" onClick={() => swap("pass")}>
                <LockKeyhole size={17} />
                ورود مشتری با رمز عبور
              </button>
              <button className="authLink" onClick={() => swap("register")}>
                ثبت‌نام با رمز جدید
              </button>
            </>
          ) : (
            <div className="authBack">
              <button onClick={() => swap("quick")}>
                <ArrowRight size={16} />
                بازگشت
              </button>
              {mode === "pass" && (
                <button onClick={() => swap("reset")}>
                  رمز را فراموش کرده‌اید؟
                </button>
              )}
            </div>
          )}
          <small>
            ورود شما به معنی پذیرش <a href="/terms">قوانین</a> و{" "}
            <a href="/privacy">حریم خصوصی</a> بالرین است.
          </small>
        </section>
      </div>
    </div>
  );
}
