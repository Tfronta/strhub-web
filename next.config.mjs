// Security headers applied to every response. The Content-Security-Policy is
// deliberately limited to directives that do not affect resource loading
// (frame-ancestors, object-src, base-uri) so it cannot break igv.js, GA or
// react-pdf; a full script-src/connect-src policy needs to be tested first.
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  },
  {
    key: 'Content-Security-Policy',
    value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'",
  },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  // Full policy in report-only mode first: violations show in the browser
  // console without blocking anything. Once a week of browsing (home, marker
  // pages, Motif Explorer, Mix Profiles, IGV viewer, FASTA generator, articles,
  // tutorials, Verified) is clean, rename the key to Content-Security-Policy
  // and drop the short policy above. 'unsafe-inline' in script-src is needed
  // by Next 14's inline bootstrap until nonces arrive with the Next 15 move.
  {
    key: 'Content-Security-Policy-Report-Only',
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''} https://www.googletagmanager.com`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://images.ctfassets.net https://*.google-analytics.com https://*.googletagmanager.com https://i.ytimg.com",
      "font-src 'self' data:",
      "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://igv.org https://hgdownload.soe.ucsc.edu https://raw.githubusercontent.com",
      "frame-src https://www.youtube-nocookie.com",
      "worker-src 'self' blob:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
    ].join('; '),
  },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // The commit a deployment was built from, written into exported files so a
  // download can be traced to the exact data it came from. Empty off Vercel.
  env: {
    NEXT_PUBLIC_BUILD_COMMIT: process.env.VERCEL_GIT_COMMIT_SHA ?? '',
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ]
  },
  async redirects() {
    return [
      // Redirige www → sin www (fix SEO)
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.strhub.app' }],
        destination: 'https://strhub.app/:path*',
        permanent: true,
      },
      // Global Frequencies merged into the Data section (Explore tab).
      {
        source: '/global-frequencies',
        destination: '/datasets?tab=explore',
        permanent: true,
      },
      // The STRBase page was a placeholder; STRBase data lives in the catalog.
      {
        source: '/strbase',
        destination: '/catalog',
        permanent: true,
      },      // Community merged into About (Get involved section). /blog was an
      // older alias of the same page.
      { source: '/community', destination: '/about#get-involved', permanent: true },
      { source: '/community/:path*', destination: '/about#get-involved', permanent: true },
      { source: '/blog', destination: '/about#get-involved', permanent: true },
      { source: '/blog/:path*', destination: '/about#get-involved', permanent: true },
      // Analytics shows visits landing on the tool path without its final "r",
      // which 404s. Nothing on the site links there, so it comes from the URL
      // being shared truncated.
      {
        source: '/tools/str-motif-explore',
        destination: '/tools/str-motif-explorer',
        permanent: true,
      },
    ]
  },
}

export default nextConfig