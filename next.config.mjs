/** @type {import('next').NextConfig} */
const nextConfig = {
  // Embarque la base BIN avec la route API lors d'un déploiement (Vercel, etc.)
  outputFileTracingIncludes: {
    "/api/bin/[bin]": ["./data/bins.json"],
  },
};

export default nextConfig;
