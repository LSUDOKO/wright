/**
 * Optional accounts: sign-in (Clerk) and saved invoices (the Go API in backend/).
 * Both env vars must be set at build time; otherwise the app stays anonymous and stateless,
 * exactly as before. NEXT_PUBLIC_* values are inlined by Next.js, so server and client agree.
 */
export const clerkKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
export const apiUrl = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");
export const accountsEnabled = clerkKey.startsWith("pk_") && /^https?:\/\//.test(apiUrl);

/** Clerk's Frontend API host is encoded in the publishable key: pk_<env>_<base64("host$")>. */
export function clerkHost(key: string = clerkKey): string | null {
  const b64 = key.split("_")[2];
  if (!b64) return null;
  try {
    const host = atob(b64).replace(/\$$/, "");
    return /^[a-z0-9.-]+$/i.test(host) ? host : null;
  } catch {
    return null;
  }
}
