import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "i.scdn.co",
        pathname: "/image/**",
        search: "",
      },
      {
        protocol: "https",
        hostname: "mosaic.scdn.co",
        pathname: "/**",
        search: "",
      },
    ],
  },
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
