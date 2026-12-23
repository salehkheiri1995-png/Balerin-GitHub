import { expect, it, vi } from "vitest";
import {
  definitions,
  events,
  examples,
  problem,
  render,
} from "./sms-templates";
import { eventSms } from "./sms-events";
import { deliverSms } from "./sms-config";
vi.mock("./lib", () => ({}));
vi.mock("./sms-config", () => ({
  deliverSms: vi.fn(async () => ({ success: true, simulated: true })),
}));
it.each(events)(
  "renders custom %s message and skips disabled events",
  async (event) => {
    const spec = definitions[event];
    const phone = "09000000000";
    const field = spec.fields[0];
    const text = "بالرین {" + field + "}";
    vi.mocked(deliverSms).mockClear();
    expect(problem(event, spec.text)).toBe("");
    expect(problem(event, text + "{invalid}")).toBeTruthy();
    expect(render(spec.text, examples)).not.toMatch(/[{}]/);
    await eventSms(phone, event, examples, { enabled: false, text });
    expect(deliverSms).not.toHaveBeenCalled();
    await eventSms(phone, event, examples, { enabled: true, text });
    expect(deliverSms).toHaveBeenCalledWith(
      phone,
      spec.title,
      "بالرین " + examples[field],
    );
  },
);
it("requires login code and rejects blank templates", () => {
  expect(problem("login", "بدون کد")).toBeTruthy();
  expect(problem("order", "  ")).toBeTruthy();
});
