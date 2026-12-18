import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SAMPLE_PROPOSAL, SAMPLE_SOURCE } from "@/ai/sample";

const req = (text: unknown = SAMPLE_SOURCE, ip = "203.0.113.1") =>
  new Request("http://localhost/api/draft", {
    method: "POST",
    headers: { "content-type": "application/json", "x-real-ip": ip },
    body: JSON.stringify({ text }),
  });
const answer = (content = JSON.stringify(SAMPLE_PROPOSAL), finish = "stop") =>
  new Response(
    JSON.stringify({
      choices: [{ finish_reason: finish, message: { content } }],
      usage: { prompt_tokens: 400, completion_tokens: 250 },
    }),
    { status: 200 },
  );
const post = async (request: Request) => (await import("./route")).POST(request);

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("GROQ_API_KEY", "test-key");
  vi.stubEnv("GROQ_PLAN", "free");
  vi.stubEnv("GROQ_MODEL", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("POST /api/draft", () => {
  it("never calls a provider without an explicitly declared free-plan key", async () => {
    const mock = vi.fn();
    vi.stubGlobal("fetch", mock);
    vi.stubEnv("GROQ_API_KEY", "");
    expect((await post(req())).status).toBe(503);
    vi.stubEnv("GROQ_API_KEY", "test-key");
    vi.stubEnv("GROQ_PLAN", "paid");
    expect((await post(req())).status).toBe(503);
    expect(mock).not.toHaveBeenCalled();
  });
  it("returns verified evidence and measured usage with exactly one bounded free-model call", async () => {
    const mock = vi.fn().mockResolvedValue(answer());
    vi.stubGlobal("fetch", mock);
    const response = await post(req());
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({
      ok: true,
      ...SAMPLE_PROPOSAL,
      usage: {
        mode: "live",
        model: "openai/gpt-oss-20b",
        calls: 1,
        promptTokens: 400,
        completionTokens: 250,
      },
    });
    const sent = JSON.parse(mock.mock.calls[0][1].body);
    expect(sent.max_tokens).toBe(1800);
    expect(sent.model).toBe("openai/gpt-oss-20b");
    expect(mock).toHaveBeenCalledTimes(1);
  });
  it("rejects unsupported models without calling the provider", async () => {
    vi.stubEnv("GROQ_MODEL", "premium-model");
    const mock = vi.fn();
    vi.stubGlobal("fetch", mock);
    expect((await post(req())).status).toBe(503);
    expect(mock).not.toHaveBeenCalled();
  });
  it("rejects invalid, oversized and malformed inputs before inference", async () => {
    const mock = vi.fn();
    vi.stubGlobal("fetch", mock);
    expect((await post(req("  "))).status).toBe(400);
    expect((await post(req("a".repeat(2001)))).status).toBe(413);
    expect((await post(req("a".repeat(20000)))).status).toBe(413);
    expect(
      (
        await post(
          new Request("http://localhost/api/draft", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: "null",
          }),
        )
      ).status,
    ).toBe(400);
    expect(mock).not.toHaveBeenCalled();
  });
  it("rejects fabricated citations and incomplete model answers", async () => {
    const invalid = structuredClone(SAMPLE_PROPOSAL);
    invalid.evidence[0].quote = "invented";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(answer(JSON.stringify(invalid))));
    expect((await post(req())).status).toBe(422);
    vi.resetModules();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(answer(JSON.stringify(SAMPLE_PROPOSAL), "length")));
    expect((await post(req())).status).toBe(502);
  });
  it("preserves quota errors and never exposes provider error details", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("sensitive provider text", { status: 429 })),
    );
    const result = await post(req());
    expect(result.status).toBe(429);
    expect(result.headers.get("retry-after")).toBe("60");
    expect(await result.text()).not.toContain("sensitive");
    vi.resetModules();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("private error")));
    expect((await post(req())).status).toBe(504);
    vi.resetModules();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("private details", { status: 500 })));
    const broken = await post(req());
    expect(broken.status).toBe(502);
    expect(await broken.text()).not.toContain("private details");
  });
  it("caps requests per client, per instance per minute, and per rolling day", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-18T10:00:00Z"));
    const mock = vi.fn().mockImplementation(async () => answer());
    vi.stubGlobal("fetch", mock);
    expect((await post(req())).status).toBe(200);
    expect((await post(req())).status).toBe(429);
    expect((await post(req(SAMPLE_SOURCE, "203.0.113.2"))).status).toBe(200);
    expect((await post(req(SAMPLE_SOURCE, "203.0.113.3"))).status).toBe(429);
    for (let i = 2; i < 75; i++) {
      vi.advanceTimersByTime(61_000);
      expect((await post(req())).status).toBe(200);
    }
    vi.advanceTimersByTime(61_000);
    expect((await post(req())).status).toBe(429);
    expect(mock).toHaveBeenCalledTimes(75);
  });
});
