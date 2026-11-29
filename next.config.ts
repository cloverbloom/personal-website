import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  async redirects() {
    return [
      {
        source: "/check-ins",
        destination: "/youtube",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
