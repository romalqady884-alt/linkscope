import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Tailwind v4 runs as a Turbopack loader in Next 16. Without this rule the
  // CSS is passed through untouched and no utility classes get generated.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
      },
    },
  },
  // Prisma and bcryptjs must stay outside the bundler: they load native/runtime
  // files at run time.
  serverExternalPackages: ["@prisma/client", "bcryptjs"],
};

export default nextConfig;