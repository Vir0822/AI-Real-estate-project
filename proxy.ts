import { NextResponse } from "next/server"

export function proxy() {
  // A per-request nonce would be the stricter choice, but Next.js only attaches it to the
  // framework's own script tags on dynamically-rendered pages — on statically prerendered
  // pages (most of this site) there is no per-request nonce to attach, so a nonce-based
  // script-src blocks every script in production while silently working in `next dev`
  // (which always renders dynamically). 'unsafe-inline' here keeps the policy effective
  // on both static and dynamic pages. The build then gives each static page a second, stricter
  // policy with the hashes of its own inline scripts (scripts/add-inline-script-csp.mjs): browsers
  // enforce both, so an injected inline script is still blocked.
  //
  // React's dev-mode error overlay also needs eval() to rebuild stack traces; that is never
  // used in production builds, so the relaxed script-src only applies locally.
  const scriptSrc =
    process.env.NODE_ENV === "development"
      ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
      : "script-src 'self' 'unsafe-inline'"

  const csp = [
    "default-src 'self'",
    scriptSrc,
    // 'unsafe-inline' above has to cover Next's inline <script> tags, but nothing here uses inline event
    // handlers (React attaches them in JS): blocking them closes the classic HTML-injection XSS
    // (<img src=x onerror=...>) even with 'unsafe-inline' in place.
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    // Unsplash photos arrive through /_next/image, so the browser never talks to another host.
    "img-src 'self' data:",
    "font-src 'self' data:",
    "connect-src 'self'",
    // Nothing on the site embeds frames, runs workers or loads a manifest from elsewhere.
    "frame-src 'none'",
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ")

  const response = NextResponse.next()
  response.headers.set("Content-Security-Policy", csp)

  return response
}

export const config = {
  // Every page, prefetches included: skipping them by header would let a request choose to get a page
  // without its CSP. The slashes and the "$" leave out only the real API routes (which set their own) and
  // Next.js files: an address that merely starts like one of them is a 404 page, and needs the CSP too.
  matcher: ["/((?!api/|_next/static/|_next/image$).*)"],
}
