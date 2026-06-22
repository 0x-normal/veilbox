/** @type {import('next').NextConfig} */
const nextConfig = {
  // Lint is enforced separately; don't let it block production deploys.
  eslint: { ignoreDuringBuilds: true },
  webpack: (config, { webpack }) => {
    // eciesjs (and other crypto libs) rely on Node's Buffer, which is not a
    // browser global. Provide it so client-side ECIES works in the browser.
    config.resolve.fallback = { ...config.resolve.fallback, buffer: "buffer" };
    config.plugins.push(new webpack.ProvidePlugin({ Buffer: ["buffer", "Buffer"] }));
    return config;
  },
};
export default nextConfig;
