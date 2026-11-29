import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  async redirects() {
    return [
      {
        source: "/check-ins",
        destination: "/vault",
        permanent: true,
      },
      {
        source: "/emails",
        destination: "/newsletter",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
