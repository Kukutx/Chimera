import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: [
    '@prediction/contracts',
    '@prediction/domain',
    '@prediction/api-client',
    '@prediction/fixtures',
    '@prediction/design-tokens',
  ],
};

export default nextConfig;
