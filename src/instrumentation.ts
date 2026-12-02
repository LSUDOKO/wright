import * as Sentry from "@sentry/nextjs";

export function register() {
  const dsn = process.env.SENTRY_DSN ?? process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn) return;
  Sentry.init({
    dsn,
    environment: process.env.VERCEL_ENV ?? "development",
    tracesSampleRate: 0.2,
    // Uploaded XML is user data: never attach request bodies, cookies or IPs.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      // Stack-frame locals and source lines could hold uploaded XML (names, VAT numbers, IBANs).
      stackFrameVariables: false,
      frameContextLines: 0,
    },
  });
}

export const onRequestError = Sentry.captureRequestError;
