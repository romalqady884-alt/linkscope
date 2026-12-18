import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Prisma and bcryptjs must stay outside the bundler: they load native/runtime
  // files at run time.
  serverExternalPackages: ["@prisma/client", "bcryptjs"],
};

export default nextConfig;
