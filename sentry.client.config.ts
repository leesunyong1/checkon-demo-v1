import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  // Tracing: capture 100% of transactions in development/beta, adjust in high-traffic production
  tracesSampleRate: 1.0,
  // Session Replay: sample 10% of sessions, but 100% of sessions with an error
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
  integrations: [
    Sentry.replayIntegration({
      maskAllText: false,
      blockAllMedia: false,
    }),
  ],
  debug: false,
});

