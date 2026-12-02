import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_API_BASE_URL:
      process.env.NEXT_PUBLIC_API_BASE_URL ??
      "https://dev.surrosantara.space",
  },
  async rewrites() {
    // Proxy /api/* -> Railway backend server-side to bypass browser CORS.
    // Browser calls same-origin (http://192.168.1.2:3000/api/v1/...),
    // Next.js forwards to Railway (no preflight, no ACAO needed).
    // TODO: remove once backend enables CORS with
    // app.enableCors({ origin: true, credentials: true }).
    const backend =
      process.env.BACKEND_PROXY_URL ||
      "https://surroserver-production.up.railway.app/api";
    return [
      {
        source: "/api/:path*",
        destination: `${backend}/:path*`,
      },
    ];
  },
};

export default nextConfig;
