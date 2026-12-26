import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
    ],
  },
  transpilePackages: ["three"],
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
