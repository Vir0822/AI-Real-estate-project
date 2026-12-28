import type { NextConfig } from "next";
import { REMOTE_IMAGES } from "./lib/config/remote-images";

const nextConfig: NextConfig = {
  agentRules: false,
  poweredByHeader: false,
  // The contact form is the only Server Action and its fields add up to a few KB (Next.js allows 1 MB).
  experimental: { serverActions: { bodySizeLimit: "20kb" } },
  images: {
    // The exact photos the site uses, query included: see lib/config/remote-images.ts.
    remotePatterns: REMOTE_IMAGES.map((url) => new URL(url)),
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
          },
          // No `preload`: that is a commitment to the browsers' HSTS list, only worth making on a custom domain.
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-DNS-Prefetch-Control", value: "on" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
        ],
      },
      {
        // Assistant answers are per-visitor: never let a browser or CDN reuse them.
        source: "/api/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store" },
          // JSON only: if a response were ever rendered as a document, it may load and run nothing.
          { key: "Content-Security-Policy", value: "default-src 'none'; frame-ancestors 'none'" },
        ],
      },
    ]
  },
};

export default nextConfig;
