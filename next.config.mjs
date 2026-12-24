// Project Pages URL: https://sevilayerkan.github.io/DataFill/
// Single source for the base path: exposed to app code as NEXT_PUBLIC_BASE_PATH
// (read by lib/base-path.ts) so asset URLs and routing never drift apart.
const repoName = "DataFill";
const basePath = process.env.GITHUB_PAGES === "true" ? `/${repoName}` : "";

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  poweredByHeader: false,
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  ...(basePath ? { basePath } : {}),
};

export default nextConfig;
