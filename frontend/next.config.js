/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: process.env.API_URL 
          ? `${process.env.API_URL}/api/:path*`
          : 'http://127.0.0.1:3000/api/:path*'
      }
    ];
  }
};

module.exports = nextConfig;
