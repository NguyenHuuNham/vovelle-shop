import React from 'react';
import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import './globals.css';
import { getStorefrontConfig } from '@/lib/db';
import { StoreProvider } from '@/components/StoreProvider';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { CartDrawer } from '@/components/CartDrawer';
import { SearchModal } from '@/components/SearchModal';
import { LiveChatWidget } from '@/components/LiveChatWidget';
import { Analytics } from '@vercel/analytics/next';

export const dynamic = 'force-dynamic';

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

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const storefront = await getStorefrontConfig();
  const themeStyle = {
    '--font-space': '"Space Grotesk", sans-serif',
    '--font-jakarta': '"Plus Jakarta Sans", sans-serif',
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
    <html lang="en" style={themeStyle}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[var(--bg-obsidian)] text-[var(--ink-ivory)] antialiased font-sans">
        <StoreProvider initialStorefront={storefront}>
          <Navbar />
          <main className="min-h-screen">{children}</main>
          <Footer />
          <CartDrawer />
          <SearchModal />
          <LiveChatWidget />
        </StoreProvider>

        <Script id="telegram-visit-notify" strategy="afterInteractive">
          {`
            try {
              if (!sessionStorage.getItem("visit_notified")) {
                sessionStorage.setItem("visit_notified", "true");
                const time = new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
                fetch("/api/notify-visit", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    page: window.location.pathname,
                    referer: document.referrer || "",
                    time: time,
                  }),
                }).catch(() => {});
              }
            } catch (e) {}
          `}
        </Script>
        <Analytics />
      </body>
    </html>
  );
}
