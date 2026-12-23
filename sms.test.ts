import { it, expect, vi, afterEach } from "vitest";
import { sendProvider, deliverSms, saveSms, smsPanel } from "./sms-config";
const state = vi.hoisted(() => ({
  row: null as null | { value: string },
  log: vi.fn(),
}));
vi.mock("./lib", () => ({
  dev: false,
  check: (v: unknown) => {
    if (!v) throw Error("invalid");
  },
  db: {
    setting: { findUnique: async () => state.row },
    smsLog: { create: state.log },
  },
}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  state.row = null;
  state.log.mockClear();
});
it("sends one SMS.ir request with correct line and rejects blocked recipients", async () => {
  const api = vi.fn();
  vi.stubGlobal("fetch", api);
  for (const id of [32, 0, null]) {
    api.mockResolvedValueOnce(
      Response.json({ status: 1, data: { messageIds: [id] } }),
    );
    expect(
      await sendProvider(
        "smsir",
        "test-key",
        "30001234",
        "09000000000",
        "sample",
      ),
    ).toBe(id === 32);
  }
  const [url, opts] = api.mock.calls[0];
  expect(url).toBe("https://api.sms.ir/v1/send/bulk");
  expect(opts.headers["x-api-key"]).toBe("test-key");
  expect(JSON.parse(opts.body)).toMatchObject({
    lineNumber: 30001234,
    mobiles: ["09000000000"],
    messageText: "sample",
  });
});
it("routes saved Kavenegar credentials to OTP and keeps them out of logs and panel", async () => {
  vi.stubEnv("PAYMENT_SETTINGS_KEY", "12".repeat(32));
  vi.stubEnv("SMS_KEY", "");
  const api = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ return: { status: 200 } }));
  vi.stubGlobal("fetch", api);
  await saveSms(
    {
      setting: {
        findUnique: async () => null,
        upsert: async ({ create }: { create: { value: string } }) => {
          state.row = create;
        },
      },
    } as never,
    { provider: "kavenegar", sender: "۱۰۰۰۲", apiKey: "mock-api-key" },
  );
  expect(await deliverSms("09000000000", "ورود", "secretOTP")).toEqual({
    success: true,
    simulated: false,
  });
  expect(api.mock.calls[0][0]).toContain("/mock-api-key/sms/send.json");
  expect(api.mock.calls[0][1].body.get("sender")).toBe("10002");
  expect(
    JSON.stringify([state.row, await smsPanel(), state.log.mock.calls]),
  ).not.toMatch(/mock-api-key|secretOTP/);
});
it("fails closed without a key in production and rejects stale test settings", async () => {
  vi.stubEnv("SMS_KEY", "");
  const api = vi.fn();
  vi.stubGlobal("fetch", api);
  expect(await deliverSms("09000000000", "ورود", "sample")).toEqual({
    success: false,
    simulated: false,
  });
  await expect(
    deliverSms("09000000000", "test", "sample", {
      provider: "smsir",
      mode: "demo",
    }),
  ).rejects.toThrow();
  expect(api).not.toHaveBeenCalled();
});
it("rejects Kavenegar error even on HTTP success", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(Response.json({ return: { status: 401 } })),
  );
  expect(
    await sendProvider(
      "kavenegar",
      "test-key",
      "10000",
      "09000000000",
      "sample",
    ),
  ).toBe(false);
});
