import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Workspace packages ship compiled JavaScript in dist/, so no transpilePackages are needed.
};

export default nextConfig;
