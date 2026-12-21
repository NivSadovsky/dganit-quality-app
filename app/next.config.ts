import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdfjs-dist ships a worker file it loads by relative path at runtime —
  // bundling it breaks that lookup (see poParser.ts), so let Node require()
  // it natively instead.
  serverExternalPackages: ["pdfjs-dist"],
  // Photo uploads go through Server Actions, which are capped at 1MB by
  // default — smaller than a typical phone photo (2-6MB), so uploads of real
  // photos would fail.
  experimental: {
    serverActions: { bodySizeLimit: "15mb" },
  },
};

export default nextConfig;
