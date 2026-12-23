"use client";
import { useState } from "react";
import {
  MapPin,
  Phone,
  MailCheck,
  Plus,
  Pencil,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Check,
} from "lucide-react";
import { send, fields } from "./action";
import type { StoreData } from "../data";
import {
  IRAN_PROVINCES,
  citiesOfProvince,
  defaultContactPhone,
  isAddressComplete,
  validateAddressInput,
} from "../shipping-address";

export type SavedAddress = NonNullable<StoreData["user"]>["addresses"][number];
export type MemberUser = NonNullable<StoreData["user"]>;

export function AddressForm({
  initial,
  defaultRecipient = "",
  defaultPhone = "",
  emailAccount = false,
  submitLabel,
  onCancel,
}: {
  initial?: Partial<SavedAddress>;
  defaultRecipient?: string;
  defaultPhone?: string;
  emailAccount?: boolean;
  submitLabel?: string;
  onCancel?: () => void;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [province, setProvince] = useState(initial?.province || "");
  const initialCities = citiesOfProvince(initial?.province || "");
  const [city, setCity] = useState(initial?.city || "");
  const [manualCity, setManualCity] = useState(
    Boolean(
      initial?.city &&
        initial?.province &&
        initialCities.length > 0 &&
        !initialCities.includes(initial.city),
    ),
  );

  const editing = Boolean(initial?.id);
  const availableCities = citiesOfProvince(province);
  const customProvince =
    province && !(IRAN_PROVINCES as readonly string[]).includes(province)
      ? province
      : "";

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    const raw = fields(e);
    setError("");
    try {
      validateAddressInput(raw);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "اطلاعات نشانی را بررسی کنید",
      );
      return;
    }
    setBusy(true);
    try {
      const result = await send(editing ? "editAddress" : "address", {
        ...raw,
        ...(editing ? { id: initial?.id } : {}),
      });
      if (result?.id) {
        try {
          sessionStorage.setItem("balerin.selectedAddress", String(result.id));
        } catch {}
      }
      location.reload();
    } catch {
      setBusy(false);
    }
  }

  return (
    <form className="addrForm" onSubmit={handleSubmit}>
      <div className="addrFormHead">
        <h4>{editing ? "ویرایش آدرس" : "ثبت آدرس جدید"}</h4>
        {onCancel && (
          <button type="button" className="addrTextBtn" onClick={onCancel}>
            بستن ✕
          </button>
        )}
      </div>
      {emailAccount && (
        <div className="addrNotice">
          <Phone size={16} />
          <span>
            از آنجا که با ایمیل وارد شده‌اید، وارد کردن{" "}
            <strong>شماره موبایل معتبر</strong> برای هماهنگی ارسال و تحویل بسته
            پستی الزامی است.
          </span>
        </div>
      )}
      <div className="formGrid">
        <label>
          نام و نام خانوادگی گیرنده *
          <input
            name="recipient"
            required
            minLength={2}
            maxLength={60}
            defaultValue={initial?.recipient || defaultRecipient}
            placeholder="مثلاً سارا امینی"
            autoComplete="name"
          />
        </label>
        <label>
          شماره موبایل گیرنده *
          <input
            name="phone"
            type="tel"
            dir="ltr"
            required
            inputMode="tel"
            maxLength={18}
            defaultValue={initial?.phone || defaultPhone}
            placeholder="09123456789"
            autoComplete="tel"
          />
        </label>
        <label>
          استان *
          <select
            name="province"
            required
            value={province}
            onChange={(e) => {
              const nextProv = e.target.value;
              setProvince(nextProv);
              setCity("");
              setManualCity(false);
            }}
          >
            <option value="">انتخاب استان...</option>
            {customProvince && (
              <option value={customProvince}>{customProvince}</option>
            )}
            {IRAN_PROVINCES.map((prov) => (
              <option key={prov} value={prov}>
                {prov}
              </option>
            ))}
          </select>
        </label>
        <label>
          شهر *
          {manualCity ? (
            <div className="cityManualWrap">
              <input
                name="city"
                required
                minLength={2}
                maxLength={40}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="نام شهر را وارد کنید"
              />
              <button
                type="button"
                className="addrTextBtn"
                onClick={() => {
                  setManualCity(false);
                  setCity("");
                }}
              >
                بازگشت به فهرست شهرها
              </button>
            </div>
          ) : (
            <select
              name="city"
              required
              disabled={!province}
              value={city}
              onChange={(e) => {
                if (e.target.value === "__other__") {
                  setManualCity(true);
                  setCity("");
                } else {
                  setCity(e.target.value);
                }
              }}
            >
              <option value="">
                {province ? "انتخاب شهر..." : "ابتدا استان را انتخاب کنید"}
              </option>
              {availableCities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              {province && (
                <option value="__other__">سایر شهرها (وارد کردن دستی)</option>
              )}
            </select>
          )}
        </label>
        <label>
          کد پستی (۱۰ رقمی) *
          <input
            name="postal"
            dir="ltr"
            required
            inputMode="numeric"
            maxLength={12}
            defaultValue={initial?.postal || ""}
            placeholder="1969814175"
            autoComplete="postal-code"
          />
        </label>
        <div className="addrPair">
          <label>
            پلاک
            <input
              name="plaque"
              maxLength={20}
              defaultValue={initial?.plaque || ""}
              placeholder="مثلاً ۱۲"
            />
          </label>
          <label>
            واحد / طبقه
            <input
              name="unit"
              maxLength={20}
              defaultValue={initial?.unit || ""}
              placeholder="مثلاً واحد ۳"
            />
          </label>
        </div>
      </div>
      <label className="addrFull">
        نشانی دقیق پستی (محله، خیابان، کوچه) *
        <textarea
          name="street"
          required
          minLength={5}
          maxLength={220}
          rows={2}
          defaultValue={initial?.street || initial?.detail || ""}
          placeholder="مثال: خیابان ولیعصر، کوچه بهار..."
        />
      </label>
      {error && (
        <p className="addrError" role="alert">
          {error}
        </p>
      )}
      <div className="addrFormActions">
        {onCancel && (
          <button type="button" className="outline" onClick={onCancel}>
            انصراف
          </button>
        )}
        <button className="primary" disabled={busy}>
          {busy
            ? "در حال ذخیره…"
            : submitLabel || (editing ? "ذخیره تغییرات" : "ذخیره آدرس")}
        </button>
      </div>
    </form>
  );
}

export function AddressItemCard({
  a,
  selected,
  onSelect,
  onEdit,
  onPrimary,
  onRemove,
}: {
  a: SavedAddress;
  selected?: boolean;
  onSelect?: () => void;
  onEdit: () => void;
  onPrimary?: () => void;
  onRemove: () => void;
}) {
  const complete = isAddressComplete(a);
  const structured = Boolean(a.province || a.city || a.street);
  return (
    <div
      className={
        "addrCard" +
        (selected || (!onSelect && a.primary) ? " addrSelected" : "") +
        (!complete ? " addrIncomplete" : "")
      }
      onClick={onSelect}
    >
      <div className="addrCardMain">
        <div className="addrCardTop">
          <label className="addrChoice" onClick={(e) => e.stopPropagation()}>
            {onSelect ? (
              <span className={"addrRadio" + (selected ? " on" : "")}>
                <input
                  type="radio"
                  name="addressChoice"
                  checked={Boolean(selected)}
                  onChange={onSelect}
                />
                {selected && <Check size={12} />}
              </span>
            ) : (
              <MapPin size={17} className="addrPinIcon" />
            )}
            <strong>
              {a.city
                ? a.city + (a.recipient ? " — " + a.recipient : "")
                : a.recipient || "گیرنده ثبت نشده"}
            </strong>
          </label>
          <div className="addrBadges">
            {a.primary && <span className="addrBadge solid">پیش‌فرض</span>}
            {!complete && (
              <span className="addrBadge warn">
                <AlertTriangle size={12} />
                نیاز به تکمیل
              </span>
            )}
          </div>
        </div>
        <p className="addrBody">
          {structured ? (
            <>
              {[a.province, a.city].filter(Boolean).join("، ")}
              {(a.province || a.city) && a.street ? " — " : ""}
              {a.street}
              {a.plaque ? "، پلاک " + a.plaque : ""}
              {a.unit ? "، واحد " + a.unit : ""}
            </>
          ) : (
            a.detail
          )}
        </p>
        <div className="addrMeta">
          <span>
            گیرنده: <b>{a.recipient || "ثبت نشده"}</b>
          </span>
          <span>
            <Phone size={13} />
            {a.phone ? (
              <bdi dir="ltr">{a.phone}</bdi>
            ) : (
              <em>موبایل ثبت نشده</em>
            )}
          </span>
          <span>
            <MailCheck size={13} />
            {a.postal ? (
              <>
                کد پستی: <bdi dir="ltr">{a.postal}</bdi>
              </>
            ) : (
              <em>کد پستی ثبت نشده</em>
            )}
          </span>
        </div>
      </div>
      <div className="addrCardFoot" onClick={(e) => e.stopPropagation()}>
        <div>
          {onPrimary ? (
            a.primary ? (
              <span className="addrActiveNote">آدرس فعال تسویه‌حساب</span>
            ) : (
              <button
                type="button"
                className="addrDefaultBtn"
                onClick={onPrimary}
              >
                <Check size={14} />
                انتخاب به عنوان پیش‌فرض
              </button>
            )
          ) : selected ? (
            <span className="addrActiveNote">انتخاب‌شده برای این سفارش</span>
          ) : null}
        </div>
        <div className="addrFootBtns">
          <button type="button" className="addrSoftBtn" onClick={onEdit}>
            <Pencil size={13} />
            {complete ? "ویرایش" : "تکمیل آدرس"}
          </button>
          <button type="button" className="addrDangerBtn" onClick={onRemove}>
            <Trash2 size={13} />
            حذف
          </button>
        </div>
      </div>
    </div>
  );
}

export function CheckoutAddresses({
  user,
  selectedId,
  onSelect,
}: {
  user: MemberUser;
  selectedId?: string;
  onSelect: (id: string) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(user.addresses.length === 0);
  const emailAccount = user.phone.includes("@");
  const fallbackPhone = defaultContactPhone(user);
  const selected = user.addresses.find((a) => a.id === selectedId);
  const editing = user.addresses.find((a) => a.id === editingId);

  return (
    <section className="addrSection">
      <div className="addrSectionHead">
        <div>
          <h3>
            <MapPin size={18} />
            آدرس تحویل و مشخصات گیرنده
          </h3>
          <p className="addrSub">
            یکی از آدرس‌های ذخیره‌شده خود را انتخاب کنید یا آدرس جدید ثبت نمایید.
          </p>
        </div>
        <a href="/account?section=addresses" className="addrManageLink">
          مدیریت دفترچه آدرس ←
        </a>
      </div>

      {user.addresses.length > 0 && (
        <div className="addrGrid">
          {user.addresses.map((a) => (
            <AddressItemCard
              key={a.id}
              a={a}
              selected={selectedId === a.id}
              onSelect={() => onSelect(a.id)}
              onEdit={() => {
                setAdding(false);
                setEditingId(a.id);
              }}
              onRemove={async () => {
                if (!confirm("این آدرس حذف شود؟")) return;
                await send("remove", { id: a.id });
                location.reload();
              }}
            />
          ))}
          {!adding && !editing && (
            <button
              type="button"
              className="addrAddTile"
              onClick={() => setAdding(true)}
            >
              <span>
                <Plus size={18} />
              </span>
              <strong>وارد کردن آدرس جدید</strong>
            </button>
          )}
        </div>
      )}

      {selected && !isAddressComplete(selected) && !editing && (
        <div className="addrWarning" role="alert">
          <AlertTriangle size={18} />
          <div>
            <strong>اطلاعات آدرس انتخاب‌شده کامل نیست.</strong>
            <p>
              برای ثبت سفارش و صدور برچسب پستی، نام گیرنده، شماره موبایل معتبر،
              استان، شهر، نشانی دقیق و کد پستی ۱۰ رقمی الزامی است.
            </p>
            <button
              type="button"
              className="primary"
              onClick={() => {
                setAdding(false);
                setEditingId(selected.id);
              }}
            >
              تکمیل نشانی انتخاب‌شده
            </button>
          </div>
        </div>
      )}

      {selected && isAddressComplete(selected) && !editing && !adding && (
        <div className="addrConfirmed">
          <CheckCircle2 size={16} />
          <span>
            مرسوله به نام <strong>{selected.recipient}</strong> ({selected.province}،{" "}
            {selected.city}) ارسال و با شماره{" "}
            <strong dir="ltr">{selected.phone}</strong> هماهنگ می‌شود.
          </span>
        </div>
      )}

      {(adding || editing) && (
        <AddressForm
          key={editing?.id || "new"}
          initial={editing}
          defaultRecipient={user.name}
          defaultPhone={fallbackPhone}
          emailAccount={emailAccount}
          submitLabel={editing ? "ذخیره و تکمیل نشانی" : "ثبت آدرس جدید"}
          onCancel={
            user.addresses.length > 0
              ? () => {
                  setAdding(false);
                  setEditingId(null);
                }
              : undefined
          }
        />
      )}
    </section>
  );
}
