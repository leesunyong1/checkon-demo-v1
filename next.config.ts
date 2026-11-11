import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
};

// Sentry configuration for Next.js
export default withSentryConfig(nextConfig, {
  // Organization and project from your Sentry dashboard
  org: "baton-jv",
  project: "checkon-demo-v1",

  // Only print logs for uploading source maps in CI
  silent: !process.env.CI,

  // Automatically widen the upload scope of source maps
  widenClientFileUpload: true,
});
