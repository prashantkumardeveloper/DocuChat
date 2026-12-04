import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["mongoose", "unpdf", "bcryptjs"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
