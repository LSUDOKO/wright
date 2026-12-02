import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const req = (body: unknown, ip = "203.0.113.1") =>
  new Request("http://localhost/api/draft", {
    method: "POST",
    headers: { "content-type": "application/json", "x-real-ip": ip },
    body: JSON.stringify(body),
  });

const groqAnswer = (content: string) =>
  new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("POST /api/draft", () => {
  it("is off without GROQ_API_KEY and never calls out", async () => {
    vi.stubEnv("GROQ_API_KEY", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await POST(req({ text: "10 hours design" }));
    expect(res.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns the checked patch from the model", async () => {
    vi.stubEnv("GROQ_API_KEY", "test-key");
    const line = { name: "Design", quantity: "10", unitCode: "HUR", price: "85", category: "S", rate: "21" };
    const fetchMock = vi.fn().mockResolvedValue(groqAnswer(JSON.stringify({ lines: [line] })));
    vi.stubGlobal("fetch", fetchMock);
    const res = await POST(req({ text: "10 hours design at 85, 21% VAT" }, "203.0.113.2"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, patch: { lines: [line] } });
    const sent = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(sent.response_format).toEqual({ type: "json_object" });
    expect(fetchMock.mock.calls[0][1].headers.authorization).toBe("Bearer test-key");
  });

  it("rejects a model answer that does not fit the fields", async () => {
    vi.stubEnv("GROQ_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(groqAnswer('{"lines":[{"name":"x","price":"1e9"}]}')));
    expect((await POST(req({ text: "x" }, "203.0.113.3"))).status).toBe(422);
  });

  it("rejects empty and oversized text, and rate-limits per client", async () => {
    vi.stubEnv("GROQ_API_KEY", "test-key");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => groqAnswer('{"note":"Thanks"}')),
    );
    expect((await POST(req({ text: "  " }, "203.0.113.4"))).status).toBe(400);
    expect((await POST(req({ text: "a".repeat(2001) }, "203.0.113.4"))).status).toBe(413);
    const statuses: number[] = [];
    for (let i = 0; i < 12; i++) statuses.push((await POST(req({ text: "a" }, "203.0.113.5"))).status);
    expect(statuses.slice(0, 10).every((s) => s === 200)).toBe(true);
    expect(statuses.at(-1)).toBe(429);
  });

  it("reports a broken Groq answer as a service error, not as bad input", async () => {
    vi.stubEnv("GROQ_API_KEY", "test-key");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("<html>oops</html>", { status: 200 })),
    );
    expect((await POST(req({ text: "x" }, "203.0.113.6"))).status).toBe(502);
  });

  it("caps requests site-wide, whatever address a caller claims", async () => {
    vi.stubEnv("GROQ_API_KEY", "test-key");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => groqAnswer('{"note":"Thanks"}')),
    );
    // Invalid requests never use up the shared allowance.
    for (let i = 0; i < 200; i++) await POST(req({ text: "" }, `192.0.2.${i}`));
    expect((await POST(req({ text: "a" }, "192.0.2.250"))).status).toBe(200);
    let status = 0;
    for (let i = 0; i < 130 && status !== 429; i++)
      status = (await POST(req({ text: "a" }, `198.51.100.${i}`))).status;
    expect(status).toBe(429);
  });
});
