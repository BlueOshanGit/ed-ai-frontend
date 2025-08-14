/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'standalone', // ⬅️ Critical for static export
  images: {
    unoptimized: true, // ⬅️ Required to avoid Image Optimization error
  },
  env: {
    NEXT_PUBLIC_BACKEND_URL: 'http://localhost:3000/',
  }
};

export default nextConfig;
