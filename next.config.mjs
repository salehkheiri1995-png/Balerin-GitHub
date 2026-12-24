export default {
  distDir: process.env.NODE_ENV === "production" ? ".next-prod" : ".next",
  devIndicators: false,
  experimental: { cpus: 2 },
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [360, 480, 640, 768, 1024, 1280, 1920],
    imageSizes: [64, 128, 256, 384],
    minimumCacheTTL: 31536000,
  },
  async rewrites() {
    return [
      {
        source: "/trial-galleries/:name.jpg",
        destination: "/trial-galleries/:name.webp",
      },
      { source: "/logo.png", destination: "/logo.webp" },
      { source: "/brand.png", destination: "/brand.webp" },
    ];
  },
  async headers() {
    const secure = [
      {key: "X-Content-Type-Options",value:"nosniff"},
      {key: "Referrer-Policy",value:"strict-origin-when-cross-origin"},
      {key: "Permissions-Policy",value:"camera=(), microphone=(), geolocation=()"},
      {key: "X-Frame-Options",value:"SAMEORIGIN"},
      {key: "Content-Security-Policy",value:"frame-ancestors 'self'; base-uri 'self'; object-src 'none'"}
    ];
    return [
      {source:"/:path*",headers:secure},
      {
        source: "/trial-galleries/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/:file(.*\\.webp)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, stale-while-revalidate=86400",
          },
        ],
      },
      ...["/admin/:path*", "/api/:path*", "/account/:path*", "/checkout/:path*", "/cart/:path*", "/pay/:path*", "/callback/:path*", "/invoice/:path*"].map(source=>({source,headers:[
        {key:"Cache-Control",value:"private, no-store"},
        {key:"X-Robots-Tag",value:"noindex, nofollow"}
      ]}))
    ]
  },
  poweredByHeader: false,
  serverExternalPackages: ["ioredis","exceljs"],
};
