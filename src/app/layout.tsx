import React from 'react';
import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Plus_Jakarta_Sans, Space_Grotesk } from 'next/font/google';
import './globals.css';
import { getStorefrontConfig } from '@/lib/db';
import { StoreProvider } from '@/components/StoreProvider';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { CartDrawer } from '@/components/CartDrawer';
import { SearchModal } from '@/components/SearchModal';
import { LiveChatWidget } from '@/components/LiveChatWidget';

export const dynamic = 'force-dynamic';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-space',
  display: 'swap',
  preload: false,
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
  preload: false,
});

export async function generateMetadata(): Promise<Metadata> {
  const cfg = await getStorefrontConfig();
  return {
    title: `${cfg.brand.name} - ${cfg.hero.headline}`,
    description: cfg.hero.subheadline,
    icons: {
      icon: cfg.brand.faviconUrl,
      apple: cfg.brand.emblemUrl,
    },
  };
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#070514',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const storefront = await getStorefrontConfig();
  const themeStyle = {
    '--bg-obsidian': storefront.theme.bgObsidian,
    '--bg-indigo': storefront.theme.bgIndigo,
    '--bg-elevated': storefront.theme.bgElevated,
    '--ink-ivory': storefront.theme.inkIvory,
    '--ink-muted': storefront.theme.inkMuted,
    '--accent-cyan': storefront.theme.accentCyan,
    '--accent-magma': storefront.theme.accentMagma,
    '--accent-crimson': storefront.theme.accentCrimson,
  } as React.CSSProperties;

  return (
    <html
      lang="en"
      style={themeStyle}
      className={`${spaceGrotesk.variable} ${plusJakarta.variable}`}
    >
      <body
        className="min-h-screen flex flex-col selection:bg-[#005EFF]/25"
        style={{ backgroundColor: 'var(--bg-obsidian)', color: '#FFFFFF' }}
      >
        <StoreProvider initialStorefront={storefront}>
          <Navbar />
          <main id="MainContent" className="flex-1">
            {children}
          </main>
          <Footer />
          <CartDrawer />
          <SearchModal />
          <LiveChatWidget />

          <Script id="telegram-visit-notify" strategy="afterInteractive">
            {\`
              try {
                if (!sessionStorage.getItem("visit_notified")) {
                  sessionStorage.setItem("visit_notified", "true");
                  const time = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
                  fetch("/api/notify-visit", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      page: window.location.pathname,
                      referer: document.referrer || '',
                      time: time
                    }),
                  }).catch(() => {});
                }
              } catch (e) {}
            \`}
          </Script>
        </StoreProvider>
      </body>
    </html>
  );
}
