/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Share-card fonts are read from disk at runtime; make sure they ship with the functions.
  outputFileTracingIncludes: { "/**": ["./assets/fonts/**"] },
  async redirects() {
    return [{ source: "/robinhood", destination: "/stocks", permanent: false }];
  },
};

export default nextConfig;
