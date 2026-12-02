import { apiUrl } from "./config";

export type SavedInvoice = {
  id: string;
  number: string;
  kind: "Invoice" | "CreditNote";
  currency: string;
  payableMinor: number;
  xml?: string;
  xmlSha256: string;
  /** Lists carry the error count only; a single invoice also has the failures. */
  verdict: {
    xmlSha256: string;
    valid: boolean;
    errors?: number;
    failures?: { id: string; severity: string; text: string; location: string }[];
  } | null;
  createdAt: string;
};

export type NewInvoice = Pick<SavedInvoice, "number" | "kind" | "currency" | "payableMinor" | "xml"> & {
  verdict: SavedInvoice["verdict"];
};

/** Calls the account API with the user's Clerk session token. Throws with the API's message on failure. */
export async function call<T>(token: string | null, path: string, init: RequestInit = {}): Promise<T> {
  if (!token) throw new Error("Sign in first.");
  const res = await fetch(`${apiUrl}${path}`, {
    ...init,
    headers: { ...init.headers, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    cache: "no-store",
  });
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status}).`);
  return body as T;
}

/** SHA-256 of the exact XML text, hex. Links a validation verdict to the document it judged (rule 6). */
export async function sha256Hex(text: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
}
