import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  transpilePackages: [
    "@clubos/core",
    "@clubos/sport-soccer",
    "@clubos/sport-american-football",
    "@clubos/sport-baseball",
    "@clubos/sport-basketball",
    "@clubos/sport-ice-hockey",
    "@clubos/sport-cricket",
  ],
  webpack: (config) => {
    config.resolve.extensionAlias = {
      ...(config.resolve.extensionAlias ?? {}),
      ".js": [".ts", ".tsx", ".js"],
      ".mjs": [".mts", ".mjs"],
    };
    return config;
  },
};

export default nextConfig;
