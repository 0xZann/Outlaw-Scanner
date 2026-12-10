/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [{ source: "/robinhood", destination: "/stocks", permanent: false }];
  },
};

export default nextConfig;
