import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: {
    serverActions: { bodySizeLimit: process.env.MAX_UPLOAD_MB ? (`${Number(process.env.MAX_UPLOAD_MB)}mb` as `${number}mb`) : "100mb" },
  },
  serverExternalPackages: ["exceljs"],
};

export default nextConfig;
