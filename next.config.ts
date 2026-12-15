import type { NextConfig } from "next"

// Pages that were removed but that search engines and old links still ask for.
// Each goes to the closest live page, so the visit and the link value are kept
// instead of ending on a 404.
const RETIRED_PAGES: Array<[source: string, destination: string]> = [
  ["/solutions/appointment-scheduling", "/solutions/appointment-booking"],
  ["/solutions/24-7-availability", "/solutions/customer-support"],
  ["/solutions/crm-feature", "/features"],
  ["/industries/hotels", "/blog/how-nigerian-hotels-can-use-whatsapp-ai-to-handle-booking-inquiries"],
  ["/industries/online-vendors", "/solutions/ecommerce"],
  ["/industries/event-planning", "/solutions/appointment-booking"],
  ["/industries/car-wash", "/solutions/appointment-booking"],
  ["/industries/salons", "/solutions/appointment-booking"],
  ["/industries/fintech/:path*", "/solutions/finance"],
  // Everything else that lived under /industries. Must stay last.
  ["/industries/:path*", "/features"],
]

// The bare domain serves the same app as www, so every page existed twice.
// API routes are left alone: payment and Meta webhooks are registered against
// fixed URLs and a redirected POST is dropped by most senders. Dashboard and
// admin are left alone so a session cookie set on the bare domain keeps working.
const APEX_HOST = [{ type: "host" as const, value: "dailzero.com" }]
const WWW = "https://www.dailzero.com"

const nextConfig: NextConfig = {
  // Self-contained server bundle, so the Docker runtime stage can ship without
  // node_modules. Set only by Dockerfile.frontend — Vercel needs the default
  // output, so this must stay opt-in rather than unconditional.
  output: process.env.NEXT_BUILD_STANDALONE === "1" ? "standalone" : undefined,
  // Blog articles are read from disk at request time, which the bundler cannot
  // see. Without this the standalone image ships with no articles and every
  // blog post fails.
  outputFileTracingIncludes: {
    "/blog/[slug]": ["./src/content/blog/**/*"],
  },
  async redirects() {
    return [
      { source: "/", has: APEX_HOST, destination: `${WWW}/`, permanent: true },
      {
        source: "/:path((?!api/|dashboard|admin|_next/).+)",
        has: APEX_HOST,
        destination: `${WWW}/:path`,
        permanent: true,
      },
      ...RETIRED_PAGES.map(([source, destination]) => ({ source, destination, permanent: true })),
    ]
  },
  async headers() {
    return [
      {
        // Staging is a public copy of the site. Without this Google indexes it
        // as a duplicate of the real pages.
        source: "/:path*",
        has: [{ type: "host" as const, value: "staging.dailzero.com" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ]
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "utfs.io",
      },
      {
        protocol: "https",
        hostname: "uploadthing.com",
      },
      {
        protocol: "https",
        hostname: "**.ufs.sh",
      },
      {
        protocol: "https",
        hostname: "i.pravatar.cc",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      // WhatsApp profile-picture CDNs — used when the auto-imported profile
      // photo falls back to the raw WhatsApp URL (e.g. Supabase rehost
      // bucket missing). Covers both pps. and mmg. variants WhatsApp serves.
      {
        protocol: "https",
        hostname: "pps.whatsapp.net",
      },
      {
        protocol: "https",
        hostname: "**.whatsapp.net",
      },
      // Supabase Storage public URLs — used when the profile picture is
      // successfully re-hosted to our own bucket.
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
    ],
  },
}

export default nextConfig
