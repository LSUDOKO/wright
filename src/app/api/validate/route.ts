import { MAX_XML_BYTES, validateUbl } from "@/validate/engine";

export const runtime = "nodejs";

/**
 * POST /api/validate
 * Body: the UBL XML document (Content-Type application/xml or text/xml), max 2 MB.
 * Returns the ValidationResult JSON. Stateless: nothing is stored.
 */
export async function POST(request: Request): Promise<Response> {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > MAX_XML_BYTES) {
    return Response.json({ ok: false, error: "File is larger than 2 MB." }, { status: 413 });
  }
  let xml: string;
  try {
    xml = await request.text();
  } catch {
    return Response.json({ ok: false, error: "Could not read the request body." }, { status: 400 });
  }
  if (!xml.trim()) {
    return Response.json({ ok: false, error: "Empty request body." }, { status: 400 });
  }
  try {
    const result = validateUbl(xml);
    return Response.json(result, { status: result.ok ? 200 : 422 });
  } catch (err) {
    console.error("validation failed", err);
    return Response.json({ ok: false, error: "Validation is temporarily unavailable." }, { status: 503 });
  }
}
