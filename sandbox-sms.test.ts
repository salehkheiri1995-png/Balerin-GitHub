import { it, expect, vi, afterEach } from "vitest";
import { sendProvider, deliverSms, smsPanel } from "./sms-config";
import { loadSandbox, saveSandbox } from "./sandbox-config";

const store = vi.hoisted(() => ({
  rows: new Map<string, string>(),
  log: vi.fn(),
}));

vi.mock("./lib", () => ({
  dev: false,
  check: (v: unknown, msg?: string) => {
    if (!v) throw Error(msg || "invalid");
  },
  db: {
    setting: {
      findUnique: async ({ where }: { where: { id: string } }) =>
        store.rows.has(where.id)
          ? { id: where.id, value: store.rows.get(where.id)! }
          : null,
      upsert: async ({
        where,
        create,
      }: {
        where: { id: string };
        create: { value: string };
      }) => {
        store.rows.set(where.id, create.value);
      },
    },
    smsLog: { create: store.log },
  },
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  store.rows.clear();
  store.log.mockClear();
});

it("supports Melipayamak, FarazSMS, Ghasedak, ParsGreen, and safe Custom HTTPS webhooks", async () => {
  const api = vi.fn();
  vi.stubGlobal("fetch", api);

  api.mockResolvedValueOnce(Response.json({ recId: 987654 }));
  expect(
    await sendProvider("melipayamak", "mp-key", "5000400", "09120000000", "hi"),
  ).toBe(true);
  expect(api.mock.calls[0][0]).toContain("console.melipayamak.com/api/send/simple/mp-key");

  api.mockResolvedValueOnce(Response.json({ code: 200, status: "OK" }));
  expect(
    await sendProvider("farazsms", "fz-key", "3000505", "09120000000", "hi"),
  ).toBe(true);
  expect(api.mock.calls[1][0]).toBe(
    "https://api2.ippanel.com/api/v1/sms/send/webservice/single",
  );

  api.mockResolvedValueOnce(Response.json({ result: { code: 200 } }));
  expect(
    await sendProvider("ghasedak", "gh-key", "30005088", "09120000000", "hi"),
  ).toBe(true);
  expect(api.mock.calls[2][0]).toBe("https://api.ghasedak.me/v2/sms/send/simple");

  api.mockResolvedValueOnce(Response.json({ R_Success: true }));
  expect(
    await sendProvider("parsgreen", "pg-key", "", "09120000000", "hi"),
  ).toBe(true);
  expect(api.mock.calls[3][0]).toBe(
    "https://sms.parsgreen.ir/Apiv2/Message/SendSms",
  );

  api.mockResolvedValueOnce(new Response("ok", { status: 200 }));
  expect(
    await sendProvider(
      "custom",
      "cu-key",
      "30001",
      "09120000000",
      "hi",
      "https://api.my-sms-panel.ir/send",
    ),
  ).toBe(true);

  // Reject private/non-https custom URLs (SSRF protection)
  expect(
    await sendProvider(
      "custom",
      "cu-key",
      "30001",
      "09120000000",
      "hi",
      "http://127.0.0.1:8080/send",
    ),
  ).toBe(false);
});

it("simulates SMS in production when sandbox.sms is enabled and lists all 7 providers", async () => {
  const api = vi.fn();
  vi.stubGlobal("fetch", api);

  const mockTx = {
    setting: {
      findUnique: async ({ where }: { where: { id: string } }) =>
        store.rows.has(where.id)
          ? { id: where.id, value: store.rows.get(where.id)! }
          : null,
      upsert: async ({
        where,
        create,
      }: {
        where: { id: string };
        create: { value: string };
      }) => {
        store.rows.set(where.id, create.value);
      },
    },
  } as never;

  expect(await loadSandbox()).toEqual({
    payment: false,
    sms: false,
    email: false,
  });

  await saveSandbox(mockTx, { payment: "on", sms: "on", email: "off" });
  expect(await loadSandbox()).toEqual({
    payment: true,
    sms: true,
    email: false,
  });

  const outcome = await deliverSms("09121234567", "ورود", "کد: 123456");
  expect(outcome).toEqual({ success: true, simulated: true });
  expect(api).not.toHaveBeenCalled();

  const panel = await smsPanel();
  expect(panel.sandbox).toBe(true);
  expect(panel.providers.map((p) => p.id)).toEqual([
    "kavenegar",
    "smsir",
    "melipayamak",
    "farazsms",
    "ghasedak",
    "parsgreen",
    "custom",
  ]);
});
