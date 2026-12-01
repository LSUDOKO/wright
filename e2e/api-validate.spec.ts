import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const example = readFileSync("artifacts/en16931/examples/ubl-tc434-example1.xml", "utf8");

test("POST /api/validate runs the official rules", async ({ request }) => {
  const res = await request.post("/api/validate", {
    data: example,
    headers: { "content-type": "application/xml" },
  });
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.ok).toBe(true);
  expect(body.documentType).toBe("Invoice");
  // The CEN example is EN 16931-valid but has no Peppol business process, so Peppol rules fail.
  expect(body.failures.filter((f: { layer: string }) => f.layer === "EN16931")).toEqual([]);
  expect(body.failures.map((f: { id: string }) => f.id)).toContain("PEPPOL-EN16931-R001");
});

test("POST /api/validate rejects DOCTYPE input", async ({ request }) => {
  const res = await request.post("/api/validate", {
    data: '<?xml version="1.0"?><!DOCTYPE x [<!ENTITY e SYSTEM "file:///etc/passwd">]><x>&e;</x>',
    headers: { "content-type": "application/xml" },
  });
  expect(res.status()).toBe(422);
  expect((await res.json()).ok).toBe(false);
});

test("security headers are set", async ({ request }) => {
  const res = await request.get("/");
  expect(res.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(res.headers()["x-content-type-options"]).toBe("nosniff");
});

test("POST /api/validate rejects a chunked body over 2 MB (no Content-Length)", async ({ baseURL }) => {
  // A streamed body is sent with Transfer-Encoding: chunked, so only the streaming cap can stop it.
  const chunk = new Uint8Array(256 * 1024).fill(97);
  let sent = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (sent >= 3 * 1024 * 1024) return controller.close();
      sent += chunk.byteLength;
      controller.enqueue(chunk);
    },
  });
  const res = await fetch(`${baseURL}/api/validate`, {
    method: "POST",
    body,
    headers: { "content-type": "application/xml" },
    duplex: "half",
  } as RequestInit);
  expect(res.status).toBe(413);
});
