const withNextIntl = require('next-intl/plugin')('./src/i18n.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@kameleon/platform-types'],
  reactStrictMode: true,
  output: 'standalone',

  // Experimental features for better performance
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },

  // Custom webpack config for monorepo
  webpack: (config) => {
    return config;
  },
};

module.exports = withNextIntl(nextConfig);
