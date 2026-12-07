import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["*.vercel.run", "preview-check.vercel.run"],
  typedRoutes: false,
  images: {
    /* The photos are pre-sized at 480/960/1600, so the srcset only offers widths we actually have. */
    deviceSizes: [480, 960, 1600],
    imageSizes: [256, 384],
  },
};

export default nextConfig;
