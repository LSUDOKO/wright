import { afterEach, describe, expect, it, vi } from "vitest";

const pk = "pk_test_" + btoa("example.clerk.accounts.dev$");

async function enabled(key: string, api: string) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", key);
  vi.stubEnv("NEXT_PUBLIC_API_URL", api);
  return (await import("./config")).accountsEnabled;
}

describe("accountsEnabled", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is on for a decodable key and an HTTPS API", async () => {
    expect(await enabled(pk, "https://api.example.test")).toBe(true);
    expect(await enabled(pk, "http://localhost:18080")).toBe(true);
  });

  it("stays off when tokens would travel over plain HTTP or the key does not decode", async () => {
    expect(await enabled(pk, "http://api.example.test")).toBe(false);
    expect(await enabled("pk_test_%%%", "https://api.example.test")).toBe(false);
    expect(await enabled("", "https://api.example.test")).toBe(false);
  });
});
