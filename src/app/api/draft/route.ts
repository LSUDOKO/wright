import { MAX_PROMPT_CHARS, SYSTEM_PROMPT, parsePatch } from "@/ai/draft";

export const runtime = "nodejs";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

// ponytail: per-instance limits, reset on cold start; move to a shared store if abuse shows up.
// The site-wide cap bounds Groq spend even if a client rotates the address it appears from.
const WINDOW_MS = 60_000;
const MAX_PER_CLIENT = 10;
const MAX_PER_SITE = 120;
const hits = new Map<string, number[]>();
let site: number[] = [];

function limited(ip: string): boolean {
  const now = Date.now();
  const fresh = (ts: number[]) => ts.filter((t) => now - t < WINDOW_MS);
  site = fresh(site);
  if (site.length >= MAX_PER_SITE) return true;
  if (hits.size > 5000) for (const [k, ts] of hits) if (!fresh(ts).length) hits.delete(k);
  const recent = fresh(hits.get(ip) ?? []);
  if (recent.length >= MAX_PER_CLIENT) return true;
  recent.push(now);
  hits.set(ip, recent);
  site.push(now);
  return false;
}

const fail = (status: number, error: string) => Response.json({ ok: false, error }, { status });

/**
 * POST /api/draft  { text }  ->  { ok: true, patch } | { ok: false, error }
 * Sends the text to Groq to propose draft fields. Off unless GROQ_API_KEY is set.
 * Nothing is stored or logged; the model never sets totals or VAT amounts (see src/ai/draft.ts).
 */
export async function POST(request: Request): Promise<Response> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return fail(503, "AI fill is not turned on for this site.");

  const body = (await request.json().catch(() => null)) as { text?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!text) return fail(400, "Describe the invoice first.");
  if (text.length > MAX_PROMPT_CHARS) return fail(413, `Keep it under ${MAX_PROMPT_CHARS} characters.`);

  // Only requests that will reach Groq count toward the limits.
  // On Vercel, x-real-ip is set by the platform; the site-wide cap covers anything else.
  const ip = request.headers.get("x-real-ip") || "unknown";
  if (limited(ip)) return fail(429, "Too many AI requests. Wait a minute and try again.");

  const model = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
  let res: Response;
  try {
    res = await fetch(GROQ_URL, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        model,
        // gpt-oss models think before answering; keep it short. Other models reject this field.
        ...(model.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : {}),
        temperature: 0,
        max_tokens: 3000,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: text },
        ],
      }),
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    return fail(504, "The AI service did not answer in time.");
  }
  if (!res.ok) {
    // Groq's error text names the problem (e.g. an unknown model) and never contains the key.
    const detail = await res.text().catch(() => "");
    console.error("groq request failed", res.status, detail.slice(0, 300));
    return fail(502, "The AI service is unavailable right now.");
  }
  const data = (await res.json().catch(() => null)) as {
    choices?: { message?: { content?: string } }[];
  } | null;
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string") return fail(502, "The AI service sent an unreadable answer.");
  const parsed = parsePatch(content);
  return parsed.ok ? Response.json({ ok: true, patch: parsed.patch }) : fail(422, parsed.error);
}
