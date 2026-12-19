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

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
