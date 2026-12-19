import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Tailwind v4 is compiled by a Turbopack loader in Next 16. Without this rule
  // the CSS file is copied through untouched: the page loads, but no utility
  // classes are generated, so everything looks unstyled.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
      },
    },
  },
  // Prisma and bcryptjs must stay outside the bundler: they load native and
  // runtime files at run time.
  serverExternalPackages: ["@prisma/client", "bcryptjs"],
};

export default nextConfig;
