import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["mongoose", "exceljs", "bcryptjs"],
};

export default nextConfig;
