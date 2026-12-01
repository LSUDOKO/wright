import { MAX_XML_BYTES, validateUbl } from "@/validate/engine";

export const runtime = "nodejs";

const TOO_LARGE = () => Response.json({ ok: false, error: "File is larger than 2 MB." }, { status: 413 });

/** Reads the body but stops as soon as it exceeds MAX_XML_BYTES, whatever Content-Length says. */
async function readCapped(body: ReadableStream<Uint8Array> | null): Promise<string | null> {
  if (!body) return "";
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_XML_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

/**
 * POST /api/validate
 * Body: the UBL XML document (Content-Type application/xml or text/xml), max 2 MB.
 * Returns the ValidationResult JSON. Stateless: nothing is stored.
 */
export async function POST(request: Request): Promise<Response> {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > MAX_XML_BYTES) return TOO_LARGE();
  let xml: string | null;
  try {
    xml = await readCapped(request.body);
  } catch {
    return Response.json({ ok: false, error: "Could not read the request body." }, { status: 400 });
  }
  if (xml === null) return TOO_LARGE();
  if (!xml.trim()) {
    return Response.json({ ok: false, error: "Empty request body." }, { status: 400 });
  }
  try {
    const result = await validateUbl(xml);
    if (!result.ok && result.busy)
      return Response.json(result, { status: 503, headers: { "Retry-After": "5" } });
    return Response.json(result, { status: result.ok ? 200 : 422 });
  } catch (err) {
    console.error("validation failed", err);
    return Response.json({ ok: false, error: "Validation is temporarily unavailable." }, { status: 503 });
  }
}
