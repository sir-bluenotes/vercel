import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // Pin the file-tracing root to this project so an unrelated parent lockfile
  // doesn't confuse the Vercel/Next build.
  outputFileTracingRoot: path.join(__dirname),
  eslint: {
    // Linting is run separately; don't block production builds on it.
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
