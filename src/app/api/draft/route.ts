import { MAX_PROMPT_CHARS, SYSTEM_PROMPT, parsePatch } from "@/ai/draft";

export const runtime = "nodejs";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

// ponytail: per-instance limit, resets on cold start; move to a shared store if abuse shows up.
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 10;
const hits = new Map<string, number[]>();

function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_PER_WINDOW;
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
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return fail(429, "Too many AI requests. Wait a minute and try again.");

  const body = (await request.json().catch(() => null)) as { text?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!text) return fail(400, "Describe the invoice first.");
  if (text.length > MAX_PROMPT_CHARS) return fail(413, `Keep it under ${MAX_PROMPT_CHARS} characters.`);

  let res: Response;
  try {
    res = await fetch(GROQ_URL, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
        temperature: 0,
        max_tokens: 1500,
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
    console.error("groq request failed", res.status);
    return fail(502, "The AI service is unavailable right now.");
  }
  const data = (await res.json().catch(() => null)) as {
    choices?: { message?: { content?: string } }[];
  } | null;
  const parsed = parsePatch(data?.choices?.[0]?.message?.content ?? "");
  return parsed.ok ? Response.json({ ok: true, patch: parsed.patch }) : fail(422, parsed.error);
}
