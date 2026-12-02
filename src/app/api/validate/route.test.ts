import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { MAX_XML_BYTES } from "@/validate/engine";
import { POST } from "./route";

// A committed fixture, so the file read works on a fresh checkout (validation itself still needs `pnpm artifacts`).
const example = readFileSync(path.join(process.cwd(), "fixtures/rules/BR-CO-14/valid.xml"), "utf8");

const post = (body: BodyInit | null, headers: Record<string, string> = {}) =>
  POST(
    new Request("http://localhost/api/validate", {
      method: "POST",
      body,
      headers,
      duplex: "half",
    } as RequestInit),
  );

/** A body stream that never sends Content-Length, so only the streaming cap can stop it. */
function chunked(totalBytes: number, chunk = 64 * 1024): ReadableStream<Uint8Array> {
  let sent = 0;
  return new ReadableStream({
    pull(c) {
      if (sent >= totalBytes) return c.close();
      const n = Math.min(chunk, totalBytes - sent);
      sent += n;
      c.enqueue(new Uint8Array(n).fill(0x61));
    },
  });
}

describe("POST /api/validate", () => {
  it("rejects a declared Content-Length over 2 MB without reading the body", async () => {
    let pulled = false;
    const body = new ReadableStream<Uint8Array>(
      {
        pull(c) {
          pulled = true;
          c.close();
        },
      },
      { highWaterMark: 0 }, // no eager pull: pulled is set only by a real read
    );
    const res = await post(body, { "content-length": String(MAX_XML_BYTES + 1) });
    expect(res.status).toBe(413);
    expect(pulled).toBe(false);
  });

  it("stops reading a chunked body once it passes 2 MB", async () => {
    const res = await post(chunked(MAX_XML_BYTES + 1));
    expect(res.status).toBe(413);
  });

  it("rejects an empty body", async () => {
    const res = await post("   ");
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ ok: false, error: "Empty request body." });
  });

  it("returns 422 for a document that is not UBL", async () => {
    const res = await post("<note>hello</note>", { "content-type": "application/xml" });
    expect(res.status).toBe(422);
    expect((await res.json()).ok).toBe(false);
  });

  it("validates a valid UBL invoice", async () => {
    const res = await post(example, { "content-type": "application/xml" });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toMatchObject({ ok: true, documentType: "Invoice", valid: true });
    expect(Array.isArray(json.failures)).toBe(true);
  }, 30_000);
});
