import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "pub-1d7d80aa31a6422b995667acdfe4922e.r2.dev",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
