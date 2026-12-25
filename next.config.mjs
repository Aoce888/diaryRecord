/** @type {import('next').NextConfig} */
const nextConfig = {
  output: process.env.DIARY_STANDALONE === "1" ? "standalone" : undefined,
  images: {
    domains: ["cdn.rfcode.top"],
  },
};

export default nextConfig;
