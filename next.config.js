/** @type {import('next').NextConfig} */
const nextConfig = {
  // Fully client-side app: export static HTML/JS, no Node server needed.
  output: 'export',
  webpack: (config) => {
    // https://github.com/diegomura/react-pdf/issues/1029
    config.resolve.alias.canvas = false;
    return config;
  },
};

module.exports = nextConfig;
