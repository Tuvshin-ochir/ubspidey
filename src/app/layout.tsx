import type { Viewport } from 'next';
import './fonts.css';
import './globals.css';

export const viewport: Viewport = { themeColor: '#06070f', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="mn">
      <body>{children}</body>
    </html>
  );
}
