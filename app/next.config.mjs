const nextConfig = {
  agentRules: false,
  experimental: {
    agentFeedback: false,
    agentUpgrade: false,
  },
  reactStrictMode: true,
  allowedDevOrigins: ['127.0.0.1', ...(process.env.DEMO_DEV_ORIGIN ? [process.env.DEMO_DEV_ORIGIN] : [])],
  transpilePackages: ['@repo/ui'],
  serverExternalPackages: ['@microsoft/copilot-sdk'],
};

export default nextConfig;
