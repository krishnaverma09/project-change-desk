import type { NextConfig } from "next";

const config: NextConfig = {
  experimental: { authInterrupts: true },
  turbopack: { root: process.cwd() },
  serverExternalPackages: ["pdfjs-dist"],
};

export default config;
