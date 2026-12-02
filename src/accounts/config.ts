/**
 * Optional accounts: sign-in (Clerk) and saved invoices (the Go API in backend/).
 * Both env vars must be set at build time; otherwise the app stays anonymous and stateless,
 * exactly as before. NEXT_PUBLIC_* values are inlined by Next.js, so server and client agree.
 */
export const clerkKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
export const apiUrl = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");
/** Session tokens go to the API, so it must be HTTPS; plain HTTP is allowed only for local dev. */
const apiSafe = /^https:\/\/[^/]/.test(apiUrl) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(apiUrl);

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

/** On only when the key decodes to a Clerk host and the API URL is safe; otherwise anonymous. */
export const accountsEnabled = clerkKey.startsWith("pk_") && clerkHost(clerkKey) !== null && apiSafe;
