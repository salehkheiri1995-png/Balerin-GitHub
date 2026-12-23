"use client";
import { useState } from "react";
import { send, fields } from "./action";
import type { StoreData } from "../data";
import { money, fa } from "../money";
import { AddressForm, AddressItemCard } from "./address-ui";
import { defaultContactPhone } from "../shipping-address";
type U = NonNullable<StoreData["user"]>;
export function ContactOptions({ u }: { u: U }) {
  const [contact, set] = useState(""),
    [code, C] = useState(""),
    [busy, B] = useState(false);
  return (
    <>
      <form
        onSubmit={async (e) => {
          const d = fields(e);
          B(true);
          try {
            if (code) {
              await send("confirmContact", { ...d, contact });
              location.reload();
            } else {
              const r = await send("contactCode", { contact });
              C(r.code || "ارسال شد");
            }
          } finally {
            B(false);
          }
        }}
      >
        <h3>راه تماس دوم</h3>
        <small>
          برای دریافت پیام‌های خرید و موجودی استفاده می‌شود. شناسه ورود تغییر
          نمی‌کند.
        </small>
        {u.alternate && <bdi>{u.alternate}</bdi>}
        <label>
          {u.phone.includes("@") ? "شماره موبایل" : "ایمیل"}
          <input
            dir="ltr"
            required
            value={contact}
            type={u.phone.includes("@") ? "tel" : "email"}
            readOnly={!!code}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        {code && (
          <label>
            کد تأیید • {code}
            <input name="code" required inputMode="numeric" />
          </label>
        )}
        <button disabled={busy} className="primary">
          {code ? "تأیید راه تماس" : "دریافت کد تأیید"}
        </button>
      </form>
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
            دریافت از راه تماس دوم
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
