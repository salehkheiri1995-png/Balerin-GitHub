import { it, expect, vi, afterEach } from "vitest";
vi.mock("./lib", () => ({
  db: { setting: { findUnique: async () => null } },
  notify: vi.fn(),
  site: "https://shop.example",
  dev: false,
  check: (ok: unknown) => {
    if (!ok) throw Error("invalid");
  },
}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});
async function setup() {
  vi.stubEnv("ZIBAL_MERCHANT", "test-key");
  vi.stubEnv("ZARINPAL_MERCHANT_ID", "merchant");
  const api = vi.fn();
  vi.stubGlobal("fetch", api);
  return { api, ...(await import("./gateway")) };
}
it("routes Zibal and checks amount in rials", async () => {
  const { api, selectGateway, verifyPayment } = await setup();
  api.mockResolvedValueOnce(Response.json({ result: 100, trackId: 123 }));
  expect(await (await selectGateway("zibal")).start(20000, "order")).toEqual({
    authority: "zibal:123",
    url: "https://gateway.zibal.ir/start/123",
  });
  expect(JSON.parse(api.mock.calls[0][1].body)).toMatchObject({
    amount: 200000,
    callbackUrl: "https://shop.example/callback/zibal",
  });
  for (const amount of [20000, 200000]) {
    api.mockResolvedValueOnce(
      Response.json({ result: 100, amount, refNumber: 345 }),
    );
    const result = verifyPayment(20000, "zibal:123");
    if (amount === 20000) await expect(result).rejects.toThrow();
    else expect(await result).toBe("zibal:345");
  }
});
it("checks Zarinpal confirmation and repeat verification", async () => {
  const { api, selectGateway, verifyPayment } = await setup();
  api.mockResolvedValueOnce(
    Response.json({ data: { code: 100, authority: "A123" } }),
  );
  expect(
    (await (await selectGateway("zarinpal")).start(4200, "order")).authority,
  ).toBe("A123");
  expect(JSON.parse(api.mock.calls[0][1].body).amount).toBe(42000);
  api.mockResolvedValueOnce(
    Response.json({ data: { code: 101, ref_id: 789 } }),
  );
  expect(await verifyPayment(4200, "A123")).toBe("789");
});
it("rejects mock and unknown providers in production", async () => {
  const { selectGateway, verifyPayment } = await setup();
  await expect(selectGateway("bad")).rejects.toThrow();
  await expect(verifyPayment(3000, "mock-zibal-a")).rejects.toThrow();
});
it("disables unconfigured and sandbox gateways in production", async () => {
  vi.stubEnv("ZIBAL_MERCHANT", "zibal");
  vi.stubEnv("MERCHANT_ID", "");
  vi.stubEnv("ZARINPAL_MERCHANT_ID", "");
  expect(await (await import("./gateway")).paymentOptions()).toEqual([]);
});

it("applies priority and blocks disabled gateways without blocking verification", async () => {
  const { api, selectGateway, paymentOptions, verifyPayment } = await setup();
  const { db } = await import("./lib");
  const enabled = { zibal: true, zarinpal: true };
  const spy = vi
    .spyOn(db.setting, "findUnique")
    .mockImplementation(
      () =>
        Promise.resolve({
          id: "private.payment",
          value: JSON.stringify({ preferred: "zibal", enabled, codes: {} }),
        }) as never,
    );
  try {
    expect((await paymentOptions()).map((x) => x.id)).toEqual([
      "zibal",
      "zarinpal",
    ]);
    enabled.zibal = false;
    await expect(selectGateway("zibal")).rejects.toThrow();
    expect((await paymentOptions())[0].id).toBe("zarinpal");
    enabled.zarinpal = false;
    await expect(selectGateway(undefined)).rejects.toThrow();
    api.mockResolvedValueOnce(
      Response.json({ amount: 200000, result: 100, refNumber: 345 }),
    );
    expect(await verifyPayment(20000, "zibal:123")).toBe("zibal:345");
  } finally {
    spy.mockRestore();
  }
});
