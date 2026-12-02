import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";
import { accountsEnabled, apiUrl, clerkHost } from "./src/accounts/config";

// Optional accounts (Clerk + Go API) and Sentry widen the CSP only when they are configured.
const clerk = accountsEnabled ? `https://${clerkHost()}` : "";
const sentry = (() => {
  try {
    return process.env.NEXT_PUBLIC_SENTRY_DSN ? new URL(process.env.NEXT_PUBLIC_SENTRY_DSN).origin : "";
  } catch {
    return "";
  }
})();
const extra = (...xs: string[]) =>
  xs
    .filter(Boolean)
    .map((x) => ` ${x}`)
    .join("");

const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'" +
        (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "") +
        extra(
          clerk,
          accountsEnabled ? "https://cdn.protect.clerk.com https://challenges.cloudflare.com" : "",
        ),
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:" + extra(accountsEnabled ? "https://img.clerk.com" : ""),
      "font-src 'self' data:",
      "connect-src 'self'" +
        extra(
          clerk,
          accountsEnabled
            ? `https://cdn.protect.clerk.com https://*.client.protect.clerk.com:* ${apiUrl}`
            : "",
          sentry,
        ),
      "worker-src 'self' blob:",
      "frame-src" + (accountsEnabled ? " https://challenges.cloudflare.com" : " 'none'"),
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join("; "),
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  // saxon-js is a large CommonJS runtime; load it from node_modules instead of bundling it.
  serverExternalPackages: ["saxon-js"],
  // The compiled validation rules are read from disk at runtime; make sure Vercel ships them.
  outputFileTracingIncludes: {
    "/api/validate": ["./artifacts/sef/*.json"],
  },
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

// Source maps upload only when a Sentry auth token is present (CI/Vercel); otherwise a no-op wrapper.
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN },
  telemetry: false,
});
