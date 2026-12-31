const mediaUrl = new URL(process.env.MEDIA_PUBLIC_URL || "https://cdn.rfcode.top");

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: process.env.DIARY_STANDALONE === "1" ? "standalone" : undefined,
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn.rfcode.top", pathname: "/**" },
      ...(mediaUrl.hostname !== "cdn.rfcode.top"
        ? [{
            protocol: mediaUrl.protocol === "http:" ? "http" : "https",
            hostname: mediaUrl.hostname,
            port: mediaUrl.port,
            pathname: `${mediaUrl.pathname.replace(/\/$/, "")}/**`,
          }]
        : []),
    ],
  },
};

export default nextConfig;
