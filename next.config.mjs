/** @type {import('next').NextConfig} */
const nextConfig = {
  // Permet de charger des images depuis n'importe quel domaine (utile pour les photos de plats)
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**' }
    ]
  }
};

export default nextConfig;
