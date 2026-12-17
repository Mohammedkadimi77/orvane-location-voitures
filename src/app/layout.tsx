import type { Metadata, Viewport } from 'next';
import { Instrument_Serif, Manrope } from 'next/font/google';
import './globals.css';
import { getCurrentUser } from '@/lib/auth/session';
import { SiteHeader } from '@/components/layout/site-header';
import { SiteFooter } from '@/components/layout/site-footer';
import { ToastProvider } from '@/components/ui/toast';
import { CompareProvider } from '@/components/compare-provider';
import { env } from '@/lib/env';

const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope', display: 'swap' });
const instrument = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-instrument', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(env().APP_URL),
  title: { default: 'ORVANE — Location de voitures premium', template: '%s · ORVANE' },
  description: 'Louez une voiture d’exception en France : citadines, SUV, berlines de luxe, sportives et électriques. Réservation en ligne, annulation flexible, assistance 24h/24.',
  openGraph: { type: 'website', locale: 'fr_FR', siteName: 'ORVANE', title: 'ORVANE — Conduisez l’exception', description: 'Location de voitures premium en France, réservation en ligne en quelques minutes.' },
  robots: { index: true, follow: true },
};
export const viewport: Viewport = { themeColor: '#0E1115', width: 'device-width', initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html lang="fr" data-scroll-behavior="smooth" className={`${manrope.variable} ${instrument.variable}`}>
      <body suppressHydrationWarning>
        <ToastProvider>
          <CompareProvider>
            <SiteHeader user={user ? { firstName: user.firstName, lastName: user.lastName, role: user.role } : null} />
            <main id="contenu">{children}</main>
            <SiteFooter />
          </CompareProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
