import createMDX from "@next/mdx";

/** @type {import("next").NextConfig} */
const config = {
  reactStrictMode: true,
  devIndicators: false,
  poweredByHeader: false,
  // Keep the dev server from writing its own AGENTS.md into the project. It takes both settings.
  agentRules: false,
  // The styles travel inside the page, so the first words wait for nothing else.
  experimental: { agentUpgrade: false, inlineCss: true },
  // Parallel copies of the code live in .claude/worktrees: keep each build inside its own folder.
  turbopack: { root: import.meta.dirname },
  outputFileTracingRoot: import.meta.dirname,
  async headers() {
    const year = "public, max-age=31536000, immutable";
    return [
      { source: "/data/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400" }] },
      // The bank carries its version in the address (src/audio/bank.json). The worklet doesn't, so it is checked every time.
      { source: "/sound/:file(.*\\.(?:webm|m4a))", headers: [{ key: "Cache-Control", value: year }] },
    ];
  },
};

export default createMDX({})(config);
