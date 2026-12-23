export default {
  distDir: process.env.NODE_ENV === "production" ? ".next-prod" : ".next",
  devIndicators: false,
  experimental: { cpus: 2 },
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
      ...["/admin/:path*", "/api/:path*", "/account/:path*", "/checkout/:path*", "/cart/:path*", "/pay/:path*", "/callback/:path*", "/invoice/:path*"].map(source=>({source,headers:[
        {key:"Cache-Control",value:"private, no-store"},
        {key:"X-Robots-Tag",value:"noindex, nofollow"}
      ]}))
    ]
  },
  poweredByHeader: false,
  serverExternalPackages: ["ioredis","exceljs"],
};
