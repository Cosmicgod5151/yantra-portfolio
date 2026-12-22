import createMDX from "@next/mdx";

/** @type {import("next").NextConfig} */
const config = {
  reactStrictMode: true,
  devIndicators: false,
  poweredByHeader: false,
  // Keep the dev server from writing its own AGENTS.md into the project. It takes both settings.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // Parallel copies of the code live in .claude/worktrees: keep each build inside its own folder.
  turbopack: { root: import.meta.dirname },
  outputFileTracingRoot: import.meta.dirname,
  async headers() {
    const year = "public, max-age=31536000, immutable";
    return [
      { source: "/data/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400" }] },
      { source: "/sound/:path*", headers: [{ key: "Cache-Control", value: year }] },
    ];
  },
};

export default createMDX({})(config);
