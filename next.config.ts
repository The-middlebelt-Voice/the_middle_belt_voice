import type { NextConfig } from "next";

const DEFAULT_API_ORIGIN = "https://the-middle-belt-voice.onrender.com";

const API_ORIGIN =
  (process.env.API_PROXY_TARGET ?? DEFAULT_API_ORIGIN)
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/api$/i, "") || DEFAULT_API_ORIGIN;

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "middle-belt-voice-media.s3.eu-north-1.amazonaws.com",
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${API_ORIGIN}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;