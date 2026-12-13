import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "microphone=(self), camera=(), geolocation=()",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      "img-src 'self' data: https://coverartarchive.org https://*.archive.org https://*.mzstatic.com https://*.dzcdn.net https://i.scdn.co https://upload.wikimedia.org https://thumb.wikimedia.org https://api.openverse.org https://*.openverse.org https://*.klipy.com https://*.klipy.co https://*.giphy.com https:",
      "media-src 'self' blob: https://*.itunes.apple.com https://*.apple.com https://*.mzstatic.com https://*.dzcdn.net",
      "frame-src 'self' https://open.spotify.com",
      "connect-src 'self'",
      "frame-ancestors 'none'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "coverartarchive.org" },
      { protocol: "https", hostname: "**.archive.org" },
      { protocol: "https", hostname: "**.mzstatic.com" },
      { protocol: "https", hostname: "**.dzcdn.net" },
      { protocol: "https", hostname: "i.scdn.co" },
      { protocol: "https", hostname: "upload.wikimedia.org" },
      { protocol: "https", hostname: "thumb.wikimedia.org" },
      { protocol: "https", hostname: "api.openverse.org" },
      { protocol: "https", hostname: "**.klipy.com" },
      { protocol: "https", hostname: "**.klipy.co" },
      { protocol: "https", hostname: "**.giphy.com" },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
