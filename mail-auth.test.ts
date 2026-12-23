import { it, expect, vi, afterEach } from "vitest";
import { identifier, normalizeDigits } from "./identifier";
import { eventEmail, saveMail, mailPanel } from "./email-config";
import { emailDefault, emailProblem } from "./email-template";
import { events } from "./sms-templates";
const state = vi.hoisted(() => ({
  row: null as null | { value: string },
  log: vi.fn(),
}));
vi.mock("./lib", () => ({
  dev: false,
  check: (ok: unknown) => {
    if (!ok) throw Error("invalid");
  },
  db: {
    setting: { findUnique: async () => state.row },
    smsLog: { create: state.log },
  },
}));
afterEach(() => {
  state.row = null;
  vi.unstubAllEnvs();
  state.log.mockClear();
});
it("accepts Persian and Arabic OTPs and phone formats", () => {
  expect(identifier("+۹۸ ۹۱۲ ۱۲۳ ۴۵۶۷")).toBe("09121234567");
  expect(identifier("۰۹۱۲-۱۲۳۴۵۶۷")).toBe("09121234567");
  expect(normalizeDigits("١٢٣۴۵۶")).toBe("123456");
  expect(identifier(" NAME@Example.com ")).toBe("name@example.com");
});
it.each(events)(
  "valid email default, rejects multiline subject, stops disabled %s",
  async (event) => {
    const spec = emailDefault(event);
    expect(emailProblem(event, spec.subject, spec.text)).toBe("");
    expect(emailProblem(event, "ok\r\nbcc: test", spec.text)).toBeTruthy();
    expect(
      (
        await eventEmail(
          "test@example.com",
          event,
          {},
          { ...spec, enabled: false },
        )
      ).skipped,
    ).toBe(true);
    expect(state.log).not.toHaveBeenCalled();
  },
);
it("encrypts SMTP credentials and prevents reuse at a different host", async () => {
  vi.stubEnv("PAYMENT_SETTINGS_KEY", "21".repeat(32));
  const t = {
    setting: {
      findUnique: async () => state.row,
      upsert: async ({ create }: { create: { value: string } }) => {
        state.row = create;
      },
    },
  } as never;
  const b = {
    version: "env",
    name: "Balerin",
    from: "test@example.com",
    host: "smtp.example.com",
    mode: "starttls",
    port: "587",
    username: "test",
    password: "dummy-SMTP-credential",
  };
  await saveMail(t, b);
  const panel = await mailPanel();
  expect(JSON.stringify([panel, state.row])).not.toContain(b.password);
  const update = { ...b, version: panel.version, password: "" };
  await expect(
    saveMail(t, { ...update, host: "new.example.com" }),
  ).rejects.toThrow();
  await saveMail(t, update);
  expect((await mailPanel()).hasPassword).toBe(true);
});
