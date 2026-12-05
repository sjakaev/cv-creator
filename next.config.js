// Default build: static export for Netlify. BUILD_TARGET=server builds a standalone Node server
// that also serves the render API — files named route.server.ts(x) are routes only in that build.
const server = process.env.BUILD_TARGET === 'server';
// Sub-path the app is served under (e.g. "/cv"); applied at build time.
const basePath = process.env.BASE_PATH || '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: server ? 'standalone' : 'export',
  ...(server && { pageExtensions: ['server.tsx', 'server.ts', 'tsx', 'ts'] }),
  basePath,
  // Client code needs the prefix for files in public/ (PDF fonts) and the documents API.
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  webpack: (config) => {
    // https://github.com/diegomura/react-pdf/issues/1029
    config.resolve.alias.canvas = false;
    return config;
  },
};

module.exports = nextConfig;
