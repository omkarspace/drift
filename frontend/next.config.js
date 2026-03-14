/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'standalone',
  env: {
    NEXT_PUBLIC_PROMETHEUS_URL: process.env.PROMETHEUS_URL || 'http://localhost:9090',
  },
}

module.exports = nextConfig
