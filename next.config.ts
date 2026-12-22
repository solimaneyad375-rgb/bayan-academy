import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["argon2", "@resvg/resvg-js", "@react-pdf/renderer"],
};

export default nextConfig;
