import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@lumen/shared"],
  devIndicators: false, // the dev badge sits on top of the sidebar's sign-out button
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
