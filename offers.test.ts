import { test, expect } from "vitest";
import { effective, delivery } from "./offers";
import type { Content } from "@prisma/client";
const p = { slug: "coat", price: 1000, sale: 900 };
const event = {
  kind: "campaign",
  active: true,
  percent: 25,
  codes: "coat bag",
  starts: new Date(500),
  ends: new Date(1000),
} as Content;
test("campaign applies to selected products during its time window", () => {
  expect(effective(p, [event], 500)).toBe(750);
  expect(effective(p, [event], 1000)).toBe(900);
  expect(effective({ ...p, slug: "hat" }, [event], 600)).toBe(900);
  expect(effective({ ...p, sale: 680 }, [event], 600)).toBe(680);
});
test("shipping threshold", () => {
  expect(delivery(100, 20, 100)).toBe(0);
  expect(delivery(99, 20, 100)).toBe(20);
  expect(delivery(100, 20, 0)).toBe(20);
});
