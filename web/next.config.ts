import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Keep links already shared to the old CV path working.
  async redirects() {
    return [
      {
        source: "/cv.pdf",
        destination: "/Andrian_Junior_Karloys_Ng_Backend_Engineer.pdf",
        permanent: true,
      },
    ];
  },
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
