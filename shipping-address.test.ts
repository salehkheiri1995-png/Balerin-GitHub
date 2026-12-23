import { test, expect } from "vitest";
import {
  IRAN_PROVINCES,
  citiesOfProvince,
  validateAddressInput,
  isAddressComplete,
  resolveOrderPhone,
  shippingAllowedForAddress,
  shippingFeeFor,
  normalizeMobile,
  normalizePostal,
} from "./shipping-address";

test("includes all 31 Iranian provinces and their cities", () => {
  expect(IRAN_PROVINCES.length).toBe(31);
  expect(IRAN_PROVINCES).toContain("تهران");
  expect(IRAN_PROVINCES).toContain("اصفهان");
  expect(citiesOfProvince("تهران")).toContain("تهران");
  expect(citiesOfProvince("فارس")).toContain("شیراز");
  expect(citiesOfProvince("مازندران")).toContain("ساری");
});

test("normalizes Persian digits for mobile and postal code", () => {
  expect(normalizeMobile("+۹۸ ۹۱۲ ۳۴۵ ۶۷۸۹")).toBe("09123456789");
  expect(normalizeMobile("user@gmail.com")).toBe("");
  expect(normalizePostal("۱۲۳۴۵-۶۷۸۹۰")).toBe("1234567890");
});

test("validates structured address and formats readable detail", () => {
  const result = validateAddressInput({
    recipient: "سارا امینی",
    phone: "۰۹۱۲۳۴۵۶۷۸۹",
    province: "تهران",
    city: "تهران",
    street: "خیابان ولیعصر، کوچه بهار",
    plaque: "۱۲",
    unit: "۳",
    postal: "12345-67890",
  });
  expect(result.phone).toBe("09123456789");
  expect(result.postal).toBe("1234567890");
  expect(result.plaque).toBe("12");
  expect(result.unit).toBe("3");
  expect(result.detail).toContain("تهران");
  expect(result.detail).toContain("پلاک 12");
  expect(result.detail).toContain("واحد 3");
  expect(result.detail).toContain("1234567890");
  expect(result.detail).toContain("09123456789");
  expect(isAddressComplete(result)).toBe(true);
});

test("rejects incomplete address or invalid phone/postal", () => {
  const valid = {
    recipient: "سارا امینی",
    phone: "09123456789",
    province: "تهران",
    city: "تهران",
    street: "خیابان ولیعصر، کوچه بهار",
    postal: "1234567890",
  };
  expect(() => validateAddressInput({ ...valid, phone: "02112345678" })).toThrow();
  expect(() => validateAddressInput({ ...valid, postal: "12345" })).toThrow();
  expect(() => validateAddressInput({ ...valid, province: "" })).toThrow();
  expect(() => validateAddressInput({ ...valid, city: "" })).toThrow();
  expect(() => validateAddressInput({ ...valid, recipient: "ا" })).toThrow();
  expect(isAddressComplete({ ...valid, phone: "" })).toBe(false);
});

test("requires valid mobile for email-registered users on checkout", () => {
  expect(() =>
    resolveOrderPhone({
      userPhone: "buyer@gmail.com",
      addressPhone: "",
    }),
  ).toThrow();

  expect(
    resolveOrderPhone({
      userPhone: "buyer@gmail.com",
      addressPhone: "09121112233",
    }),
  ).toBe("09121112233");

  expect(
    resolveOrderPhone({
      userPhone: "buyer@gmail.com",
      explicitPhone: "۰۹۳۵۱۲۳۴۵۶۷",
    }),
  ).toBe("09351234567");
});

test("shipping city eligibility and free-shipping rules", () => {
  const tehranCourier = {
    fee: 120000,
    cities: "تهران، کرج",
    freeEligible: false,
    freeOver: null,
  };
  const post = {
    fee: 85000,
    cities: "",
    freeEligible: true,
    freeOver: 1500000,
  };
  expect(
    shippingAllowedForAddress(tehranCourier, { province: "تهران", city: "تهران" }),
  ).toBe(true);
  expect(
    shippingAllowedForAddress(tehranCourier, { province: "اصفهان", city: "اصفهان" }),
  ).toBe(false);
  expect(
    shippingAllowedForAddress(post, { province: "اصفهان", city: "اصفهان" }),
  ).toBe(true);

  expect(shippingFeeFor(5000000, tehranCourier, 1000000)).toBe(120000);
  expect(shippingFeeFor(1400000, post, 1000000)).toBe(85000);
  expect(shippingFeeFor(1500000, post, 1000000)).toBe(0);
  expect(shippingFeeFor(1000000, { fee: 85000, freeEligible: true, freeOver: null }, 1000000)).toBe(0);
});
