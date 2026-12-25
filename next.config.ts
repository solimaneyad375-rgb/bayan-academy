import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: [
    "argon2",
    "@resvg/resvg-js",
    "@react-pdf/renderer",
    "@react-pdf/font",
    "@react-pdf/pdfkit",
    "pdfkit",
  ],
  outputFileTracingIncludes: {
    "/api/**": [
      "./public/fonts/**",
      "./public/logo.png",
      "./src/data/**",
      "./node_modules/pdfkit/js/standard-fonts/**",
      "./node_modules/pdfkit/js/data/**",
    ],
    "/certificate/**": [
      "./src/templates/**",
      "./src/data/**",
    ],
    "/certificate-artwork": [
      "./src/templates/**",
    ],
  },
};

export default nextConfig;
