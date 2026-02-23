import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // SÉCURITÉ: Restriction des domaines d'images autorisés
    remotePatterns: [
      // Localhost pour le développement
      {
        protocol: 'http',
        hostname: 'localhost',
      },
      // Images uploadées localement
      {
        protocol: 'https',
        hostname: 'localhost',
      },
      // Sources de manga autorisées
      {
        protocol: 'https',
        hostname: 'poseidon-scans.com',
      },
      {
        protocol: 'https',
        hostname: '*.poseidon-scans.com',
      },
      {
        protocol: 'https',
        hostname: 'rimuscans.com',
      },
      {
        protocol: 'https',
        hostname: '*.rimuscans.com',
      },
      // Services d'images courants
      {
        protocol: 'https',
        hostname: 'i.imgur.com',
      },
      {
        protocol: 'https',
        hostname: 'imgur.com',
      },
      // CDNs courants pour les covers de manga
      {
        protocol: 'https',
        hostname: 'cdn.discordapp.com',
      },
    ],
    // SÉCURITÉ: Désactiver SVG car peut contenir du code malveillant
    dangerouslyAllowSVG: false,
    // Limite de taille pour éviter les attaques par déni de service
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
  // Headers de sécurité supplémentaires
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
