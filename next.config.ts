import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  // /api/chat reads this file at runtime to build the bot's instructions.
  // Without this line Vercel might not ship it with the server.
  outputFileTracingIncludes: {
    "/api/chat": ["./content/about-me.md"],
  },
  partialPrefetching: true,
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
