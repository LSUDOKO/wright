import { MAX_PROMPT_CHARS, SYSTEM_PROMPT, parseProposal } from "@/ai/draft";

export const runtime = "nodejs";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODELS = new Set(["openai/gpt-oss-20b", "openai/gpt-oss-120b"]);
let minute: number[] = [];
let day: number[] = [];
const clients = new Map<string, number>();

function limited(ip: string): boolean {
  const now = Date.now();
  minute = minute.filter((t) => now - t < 60_000);
  day = day.filter((t) => now - t < 86_400_000);
  if (minute.length >= 2 || day.length >= 75 || now - (clients.get(ip) ?? 0) < 60_000) return true;
  for (const [key, time] of clients) if (now - time >= 60_000) clients.delete(key);
  clients.set(ip, now);
  minute.push(now);
  day.push(now);
  return false;
}

const fail = (status: number, error: string) =>
  Response.json(
    { ok: false, error },
    {
      status,
      headers: { "cache-control": "no-store", ...(status === 429 ? { "retry-after": "60" } : {}) },
    },
  );

export async function POST(request: Request): Promise<Response> {
  const key = process.env.GROQ_API_KEY;
  if (!key || process.env.GROQ_PLAN !== "free") {
    return fail(
      503,
      "Live AI needs a Groq Free-plan key and GROQ_PLAN=free. The labeled sample and manual editor still work.",
    );
  }
  const model = process.env.GROQ_MODEL || "openai/gpt-oss-20b";
  if (!MODELS.has(model)) return fail(503, "This deployment must select a supported free-access model.");
  if (!request.headers.get("content-type")?.includes("application/json"))
    return fail(415, "Send application/json.");
  const reader = request.body?.getReader();
  if (!reader) return fail(400, "Describe the agreed work first.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > 16_384) {
        await reader.cancel();
        return fail(413, "The request is too large.");
      }
      chunks.push(chunk.value);
    }
  } catch {
    return fail(400, "The request could not be read.");
  }
  let body: unknown;
  try {
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    body = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return fail(400, "Send a valid JSON object with text.");
  }
  const text =
    body && typeof body === "object" && "text" in body && typeof body.text === "string"
      ? body.text.trim()
      : "";
  if (!text) return fail(400, "Describe the agreed work first.");
  if (text.length > MAX_PROMPT_CHARS) return fail(413, `Keep it under ${MAX_PROMPT_CHARS} characters.`);
  // These conservative caps are per instance; the provider's free-plan quota is the final limit.
  if (limited(request.headers.get("x-real-ip") || "unknown"))
    return fail(429, "Free runtime quota is busy. Wait a minute, or continue manually.");

  let res: Response;
  try {
    res = await fetch(GROQ_URL, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        model,
        reasoning_effort: "low",
        temperature: 0,
        max_tokens: 1800,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: text },
        ],
      }),
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    return fail(504, "The AI service timed out. Your draft is unchanged; retry or continue manually.");
  }
  if (res.status === 429)
    return fail(
      429,
      "The free model quota is exhausted. Your draft is unchanged; retry later or continue manually.",
    );
  if (!res.ok) return fail(502, "The AI service is unavailable. Your draft is unchanged.");
  const data = (await res.json().catch(() => null)) as {
    choices?: { finish_reason?: string; message?: { content?: string } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  } | null;
  const choice = data?.choices?.[0];
  if (choice?.finish_reason !== "stop" || typeof choice.message?.content !== "string") {
    return fail(502, "The AI answer was incomplete or unreadable. Your draft is unchanged.");
  }
  const parsed = parseProposal(choice.message.content, text);
  if (!parsed.ok) return fail(422, parsed.error);
  const tokens = (value: unknown) =>
    typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
  return Response.json(
    {
      ok: true,
      ...parsed.proposal,
      usage: {
        mode: "live",
        model,
        calls: 1,
        promptTokens: tokens(data?.usage?.prompt_tokens),
        completionTokens: tokens(data?.usage?.completion_tokens),
      },
    },
    { headers: { "cache-control": "no-store" } },
  );
}
