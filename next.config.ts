import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // GitHub-style sub-paths of a repository page land on its sections, which live on the one page.
  async redirects() {
    return [
      {
        source: "/work/:slug/issues",
        destination: "/work/:slug#ideas",
        permanent: true,
      },
      {
        source: "/work/:slug/actions",
        destination: "/work/:slug#how-it-works",
        permanent: true,
      },
      {
        source: "/work/:slug/releases",
        destination: "/work/:slug#milestones",
        permanent: true,
      },
    ];
  },
};

// Case studies in content/case-studies/*.mdx; no remark or rehype plugins.
const withMDX = createMDX({});

export default withMDX(nextConfig);
