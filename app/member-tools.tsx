"use client";
import { useState } from "react";
import { send, fields } from "./action";
import type { StoreData } from "../data";
import { money, fa } from "../money";
import { AddressForm, AddressItemCard } from "./address-ui";
import { defaultContactPhone } from "../shipping-address";
type U = NonNullable<StoreData["user"]>;

async function postCustomer(op: string, data: object) {
  const res = await fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...data, op }),
  });
  const result = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new Error(result.error || "عملیات انجام نشد. دوباره تلاش کنید.");
  return result;
}

export function PhoneVerifyCard({
  u,
  compact = false,
  onVerified,
}: {
  u: U;
  compact?: boolean;
  onVerified?: () => void;
}) {
  const needsNewNumber = !u.accountMobile;
  const [phone, setPhone] = useState(u.accountMobile || "");
  const [sent, setSent] = useState(false);
  const [demoCode, setDemoCode] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function requestCode() {
    const target = phone.trim();
    if (!target) return setErr("شماره موبایل را وارد کنید.");
    setBusy(true);
    setErr("");
    try {
      const r = await postCustomer("contactCode", { contact: target });
      setSent(true);
      setDemoCode(r.code || "");
      setOtp("");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "ارسال کد تأیید انجام نشد.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmCode(e: React.FormEvent) {
    e.preventDefault();
    if (!otp.trim()) return setErr("کد شش‌رقمی را وارد کنید.");
    setBusy(true);
    setErr("");
    try {
      await postCustomer("confirmContact", {
        contact: phone.trim(),
        code: otp.trim(),
      });
      if (onVerified) onVerified();
      else location.reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "کد اشتباه یا منقضی شده است.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={compact ? "verifyGateCard compact" : "verifyGateCard"}>
      <div className="verifyGateHead">
        <strong>
          {needsNewNumber
            ? "افزودن و تأیید شماره موبایل (الزامی برای خرید)"
            : "تأیید مالکیت شماره موبایل (الزامی برای خرید)"}
        </strong>
        <p>
          {needsNewNumber
            ? "شما با ایمیل وارد شده‌اید. برای ثبت سفارش و ارسال پیامک وضعیت مرسوله، شماره موبایل خود را وارد و با کد پیامکی تأیید کنید."
            : "شما با رمز عبور ثبت‌نام کرده‌اید. برای اطمینان از مالکیت شماره و تکمیل خرید، کافیست یک‌بار شماره موبایل خود را با کد پیامکی تأیید کنید."}
        </p>
      </div>

      {!sent ? (
        <div className="verifyGateRow">
          <input
            dir="ltr"
            type="tel"
            value={phone}
            readOnly={!needsNewNumber}
            placeholder="09123456789"
            onChange={(e) => {
              setPhone(e.target.value);
              setErr("");
            }}
          />
          <button
            type="button"
            className="primary"
            disabled={busy || !phone.trim()}
            onClick={requestCode}
          >
            {busy ? "در حال ارسال…" : "ارسال کد تأیید پیامکی"}
          </button>
        </div>
      ) : (
        <form className="verifyGateForm" onSubmit={confirmCode}>
          {demoCode && (
            <div className="authDemoBox" role="status">
              <div>
                <strong>حالت آزمایشی پیامک فعال است</strong>
                <span>
                  کد تستی: <bdi dir="ltr">{demoCode}</bdi>
                </span>
              </div>
              <button
                type="button"
                className="outline"
                onClick={() => setOtp(demoCode)}
              >
                درج خودکار کد
              </button>
            </div>
          )}
          <div className="verifyGateRow">
            <input
              dir="ltr"
              inputMode="numeric"
              maxLength={6}
              required
              autoFocus
              value={otp}
              placeholder="کد ۶ رقمی پیامک‌شده"
              onChange={(e) => {
                setOtp(e.target.value);
                setErr("");
              }}
            />
            <button type="submit" className="primary" disabled={busy}>
              {busy ? "در حال بررسی…" : "تأیید شماره موبایل"}
            </button>
            <button
              type="button"
              className="outline"
              disabled={busy}
              onClick={() => {
                setSent(false);
                setDemoCode("");
                setErr("");
              }}
            >
              تغییر / ارسال مجدد
            </button>
          </div>
        </form>
      )}
      {err && (
        <p className="addrError" role="alert">
          {err}
        </p>
      )}
    </div>
  );
}

export function ContactOptions({ u }: { u: U }) {
  const [contact, set] = useState(""),
    [demoCode, setDemoCode] = useState(""),
    [sent, setSent] = useState(false),
    [otp, setOtp] = useState(""),
    [busy, B] = useState(false),
    [err, setErr] = useState("");
  const addingMobile = u.phone.includes("@");
  return (
    <>
      <div className="contactStatusBox">
        <div>
          <span>شماره موبایل حساب:</span>
          <bdi dir="ltr">{u.accountMobile || "ثبت نشده"}</bdi>
          <em className={u.phoneVerified ? "ok" : "warn"}>
            {u.phoneVerified ? "تأییدشده ✓" : "تأییدنشده"}
          </em>
        </div>
        <div>
          <span>ایمیل حساب:</span>
          <bdi dir="ltr">{u.accountEmail || "ثبت نشده"}</bdi>
          <em className={u.accountEmail ? "ok" : "muted"}>
            {u.accountEmail ? "متصل ✓" : "اختیاری"}
          </em>
        </div>
      </div>

      {!u.phoneVerified && <PhoneVerifyCard u={u} compact />}

      {(!addingMobile || u.phoneVerified) && (
        <form
          className="addrForm"
          onSubmit={async (e) => {
            e.preventDefault();
            B(true);
            setErr("");
            try {
              if (sent) {
                await postCustomer("confirmContact", { code: otp, contact });
                location.reload();
              } else {
                const r = await postCustomer("contactCode", { contact });
                setDemoCode(r.code || "");
                setSent(true);
              }
            } catch (ex) {
              setErr(ex instanceof Error ? ex.message : "عملیات انجام نشد");
            } finally {
              B(false);
            }
          }}
        >
          <div className="addrFormHead">
            <h4>
              {addingMobile
                ? u.accountMobile
                  ? "تغییر شماره موبایل متصل"
                  : "افزودن شماره موبایل به حساب"
                : u.accountEmail
                  ? "تغییر ایمیل متصل"
                  : "افزودن ایمیل به حساب"}
            </h4>
          </div>
          <small>
            {addingMobile
              ? "با اتصال شماره موبایل، هم می‌توانید خرید انجام دهید و هم در صورت فراموشی رمز، کد پیامکی بگیرید."
              : "با اتصال ایمیل، می‌توانید با ایمیل هم وارد شوید یا هنگام فراموشی رمز کد را به ایمیل بگیرید."}
          </small>
          <label>
            {addingMobile ? "شماره موبایل" : "نشانی ایمیل"}
            <input
              dir="ltr"
              required
              value={contact}
              placeholder={addingMobile ? "09123456789" : "name@gmail.com"}
              type={addingMobile ? "tel" : "email"}
              readOnly={sent}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          {sent && (
            <>
              {demoCode && (
                <div className="authDemoBox" role="status">
                  <div>
                    <strong>حالت آزمایشی فعال است</strong>
                    <span>
                      کد تستی: <bdi dir="ltr">{demoCode}</bdi>
                    </span>
                  </div>
                  <button
                    type="button"
                    className="outline"
                    onClick={() => setOtp(demoCode)}
                  >
                    درج خودکار کد
                  </button>
                </div>
              )}
              <label>
                کد تأیید شش‌رقمی
                <input
                  name="code"
                  required
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                />
              </label>
            </>
          )}
          {err && (
            <p className="addrError" role="alert">
              {err}
            </p>
          )}
          <div className="toolLine">
            <button disabled={busy} className="primary">
              {sent ? "تأیید و اتصال" : "دریافت کد تأیید"}
            </button>
            {sent && (
              <button
                type="button"
                className="outline"
                onClick={() => {
                  setSent(false);
                  setDemoCode("");
                  setOtp("");
                }}
              >
                تغییر
              </button>
            )}
          </div>
        </form>
      )}
      <form
        className="prefs"
        onSubmit={async (e) => {
          await send("preferences", fields(e));
          location.reload();
        }}
      >
        <h3>تنظیمات اطلاع‌رسانی</h3>
        {u.alternate && (
          <label>
            <input
              type="checkbox"
              name="useAlternate"
              defaultChecked={u.useAlternate}
            />{" "}
            دریافت پیام‌های خرید از راه تماس دوم ({u.alternate})
          </label>
        )}
        <label>
          <input
            type="checkbox"
            name="orderAlerts"
            defaultChecked={u.orderAlerts}
          />{" "}
          پیام وضعیت سفارش و پرداخت
        </label>
        <label>
          <input
            type="checkbox"
            name="restockAlerts"
            defaultChecked={u.restockAlerts}
          />{" "}
          پیام موجود شدن سایز و رنگ
        </label>
        <label>
          <input type="checkbox" name="news" defaultChecked={u.news} />{" "}
          اطلاعیه‌های عمومی فروشگاه در پنل
        </label>
        <button className="primary">ذخیره تنظیمات</button>
      </form>
    </>
  );
}
export function AddressBook({ u }: { u: U }) {
  const [id, I] = useState(""),
    [open, setOpen] = useState(u.addresses.length === 0),
    [prefillStreet, setPrefill] = useState(""),
    a = u.addresses.find((a) => a.id === id);
  const previous = Array.from(new Set(u.orders.map((o) => o.address))).filter(
    (x) => !u.addresses.some((a) => a.detail === x),
  );
  async function apply(op: string, targetId: string) {
    await send(op, { id: targetId });
    location.reload();
  }
  return (
    <div className="addrBook">
      <div className="addrBookHead">
        <div>
          <h2>دفترچه آدرس‌ها</h2>
          <p>
            آدرس‌های ذخیره‌شده شما برای انتخاب سریع در تسویه‌حساب و چاپ برچسب پستی
          </p>
        </div>
        <button
          type="button"
          className="primary"
          onClick={() => {
            I("");
            setPrefill("");
            setOpen(true);
          }}
        >
          + افزودن آدرس جدید
        </button>
      </div>

      {open && (
        <AddressForm
          key={(id || "new") + ":" + prefillStreet}
          initial={a || (prefillStreet ? { street: prefillStreet } : undefined)}
          defaultRecipient={u.name}
          defaultPhone={defaultContactPhone(u)}
          emailAccount={u.phone.includes("@")}
          onCancel={
            u.addresses.length > 0
              ? () => {
                  I("");
                  setPrefill("");
                  setOpen(false);
                }
              : undefined
          }
        />
      )}

      {u.addresses.length > 0 && (
        <div className="addrGrid">
          {u.addresses.map((item) => (
            <AddressItemCard
              key={item.id}
              a={item}
              onPrimary={() => apply("primaryAddress", item.id)}
              onEdit={() => {
                setPrefill("");
                I(item.id);
                setOpen(true);
              }}
              onRemove={() =>
                confirm("این آدرس حذف شود؟") && apply("remove", item.id)
              }
            />
          ))}
        </div>
      )}

      {!!previous.length && (
        <div className="prevAddrSection">
          <h3>آدرس‌های استفاده‌شده در خریدهای قبلی</h3>
          <div className="addrGrid">
            {previous.map((x) => (
              <div className="addrCard prevAddr" key={x}>
                <p className="addrBody">{x}</p>
                <div className="addrCardFoot">
                  <span className="addrBadge">از خرید قبلی</span>
                  <button
                    type="button"
                    className="addrSoftBtn"
                    onClick={() => {
                      I("");
                      setPrefill(x);
                      setOpen(true);
                    }}
                  >
                    + استفاده و ذخیره در دفترچه
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
export function Vouchers({ items }: { items: StoreData["coupons"] }) {
  const [copied, C] = useState("");
  return (
    <div className="formGrid">
      {!items.length && <p>در حال حاضر کد تخفیف قابل استفاده ندارید.</p>}
      {items.map((c) => (
        <div key={c.id} className="voucher">
          <strong>{fa(c.percent)}٪ تخفیف</strong>
          <small>
            {c.ends
              ? "تا " + new Date(c.ends).toLocaleString("fa-IR")
              : "بدون تاریخ انقضا"}
          </small>
          <code>{c.id}</code>
          <button
            className="outline"
            onClick={async () => {
              await navigator.clipboard.writeText(c.id);
              C(c.id);
            }}
          >
            {copied === c.id ? "کپی شد" : "کپی کد"}
          </button>
        </div>
      ))}
    </div>
  );
}
export function SavedItems({
  items,
  add,
}: {
  items: StoreData["products"];
  add: (id: string) => Promise<void>;
}) {
  return (
    <div className="formGrid">
      {items.map((p) => (
        <div key={p.id} className="savedCard">
          <a href={"/product/" + p.slug}>
            <img src={p.images[0]?.url || "/brand.webp"} alt="" />
            <strong>{p.name}</strong> • {money(p.sale ?? p.price)}
          </a>
          <form
            onSubmit={async (e) => {
              const d = fields(e);
              await add(String(d.variant));
            }}
          >
            <select required name="variant" defaultValue="">
              <option disabled value="">
                رنگ و سایز
              </option>
              {p.variants.map((v) => (
                <option key={v.id} value={v.id} disabled={!v.stock}>
                  {v.color} • {v.size} {!v.stock ? "(ناموجود)" : ""}
                </option>
              ))}
            </select>
            <button className="primary">افزودن به سبد</button>
          </form>
          <button
            onClick={async () => {
              await send("like", { id: p.id, on: false });
              location.reload();
            }}
          >
            حذف از علاقه‌مندی‌ها
          </button>
        </div>
      ))}
    </div>
  );
}
