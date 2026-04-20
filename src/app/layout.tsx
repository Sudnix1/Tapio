import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Tapio — Une plaque. Menu, avis, fidélité.',
  description: 'La plateforme qui unifie votre expérience à table.',
};

/**
 * Root layout — englobe toute l'application.
 * Charge les polices Google Fonts (Playfair Display + Inter).
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&family=Inter:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-cream text-brown antialiased font-sans">{children}</body>
    </html>
  );
}
