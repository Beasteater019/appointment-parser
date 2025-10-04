/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // Add the webpack configuration here
  webpack: (config, { isServer }) => {
    // This configuration is crucial for making tesseract.js work on the server.
    // When building for the server (`isServer` is true), we tell Webpack
    // to treat 'tesseract.js' as an external module. This prevents Webpack
    // from trying to bundle it, which is what causes the worker script error.
    // Instead, the server will require() it directly from node_modules at runtime.
    if (isServer) {
      config.externals.push('tesseract.js');
    }
    return config;
  },
};

export default nextConfig;
