import { test, expect } from "vitest";
import { quote } from "./money";
test("shipping stays outside coupon", () =>
  expect(quote(100000, 5000, 10)).toEqual({
    total: 95000,
    fee: 5000,
    discount: 10000,
  }));
test("no discount", () => expect(quote(200, 0, 0).total).toBe(200));
