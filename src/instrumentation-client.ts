import * as Sentry from "@sentry/nextjs";

// Browser error and performance monitoring; off unless NEXT_PUBLIC_SENTRY_DSN is set.
if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? "development",
    tracesSampleRate: 0.2,
    // Invoices carry names, VAT numbers and IBANs: never send request bodies or user IPs.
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

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
