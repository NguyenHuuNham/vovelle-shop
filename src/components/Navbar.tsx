'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useStore } from './StoreProvider';

const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Shop', href: '/products/vovelle-projector-kit' },
  { label: 'Track Order', href: '/track-order' },
  { label: 'Contact', href: '/pages/contact' },
];

export function Navbar() {
  const pathname = usePathname();
  const { cart, setCartOpen, setSearchOpen, user, storefront } = useStore();
  const [slideIdx, setSlideIdx] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const itemCount = cart?.pricing.totalCollars ?? 0;
  const announcements = storefront.announcements;
  const showBanner = storefront.visibility.showAnnouncementBar && announcements.length > 0;

  useEffect(() => {
    if (announcements.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % announcements.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [announcements.length]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const safeIdx = announcements.length > 0 ? slideIdx % announcements.length : 0;
  const currentSlide = announcements[safeIdx];

  return (
    <div className="sticky top-0 z-50">
      {/* Announcement Bar Carousel */}
      {showBanner && currentSlide && (
        <div
          role="region"
          aria-label="Announcement bar"
          data-testid="announcement-banner"
          style={{
            background: `linear-gradient(90deg, ${storefront.theme.bannerEdgeHex}, ${storefront.theme.bannerCenterHex}, ${storefront.theme.bannerEdgeHex})`,
          }}
          className="text-white border-b border-white/15"
        >
          <div className="max-w-7xl mx-auto px-3 sm:px-6 h-9 flex items-center justify-between gap-2 text-xs sm:text-[13px] font-medium">
            <button
              type="button"
              aria-label="Previous announcement"
              onClick={() =>
                setSlideIdx((prev) => (prev - 1 + announcements.length) % announcements.length)
              }
              className="p-1.5 rounded-full hover:bg-white/15 transition-colors cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <Link
              href={currentSlide.href}
              className="truncate text-center hover:underline underline-offset-4 tracking-tight"
            >
              {currentSlide.text}
            </Link>

            <button
              type="button"
              aria-label="Next announcement"
              onClick={() => setSlideIdx((prev) => (prev + 1) % announcements.length)}
              className="p-1.5 rounded-full hover:bg-white/15 transition-colors cursor-pointer shrink-0"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Navigation Header */}
      <header
        className="backdrop-blur-xl border-b border-white/10"
        style={{
          backgroundColor: `color-mix(in srgb, ${storefront.theme.bgObsidian} 88%, transparent)`,
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-[72px] flex items-center justify-between gap-3">
          {/* Left: Mobile Menu Toggle + Brand */}
          <div className="flex items-center gap-2 sm:gap-8">
            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl text-white/90 hover:bg-white/10 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <Link
              href="/"
              className="flex items-center gap-2.5 group focus-visible:outline-none vovelle-cyan-ring rounded-xl"
            >
              <div
                className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl overflow-hidden border shrink-0"
                style={{
                  borderColor: `color-mix(in srgb, ${storefront.theme.accentCyan} 38%, transparent)`,
                  boxShadow: `0 0 20px color-mix(in srgb, ${storefront.theme.accentCyan} 24%, transparent)`,
                  backgroundColor: storefront.theme.bgElevated,
                }}
              >
                <img
                  src={storefront.brand.emblemUrl}
                  alt={`${storefront.brand.name} emblem`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="flex flex-col leading-none">
                <span className="font-display font-bold text-lg sm:text-xl tracking-[0.14em] text-white">
                  {storefront.brand.name}
                </span>
                <span
                  className="text-[10px] font-medium tracking-[0.18em] hidden sm:block mt-0.5"
                  style={{ color: storefront.theme.accentCyan }}
                >
                  {storefront.brand.seriesTag}
                </span>
              </div>
            </Link>

            {/* Desktop Nav */}
            <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
              {NAV_LINKS.map((link) => {
                const active =
                  link.href === '/'
                    ? pathname === '/'
                    : pathname.startsWith(link.href.split('#')[0]);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? 'text-white bg-white/10'
                        : 'text-[#A4A2C2] hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right Utility Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              aria-label="Search store"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 h-10 px-2.5 sm:px-3.5 rounded-xl text-[#D3D2E8] hover:text-white hover:bg-white/10 border border-transparent hover:border-white/10 transition-all cursor-pointer"
            >
              <Search className="w-[18px] h-[18px]" />
              <span className="hidden lg:inline text-xs text-[#A4A2C2]">Search</span>
              <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium rounded bg-white/10 text-[#A4A2C2]">
                ⌘K
              </kbd>
            </button>

            <Link
              href="/account"
              aria-label="Account"
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-xl text-[#D3D2E8] hover:text-white hover:bg-white/10 transition-colors"
            >
              <User className="w-[18px] h-[18px]" />
              {user && (
                <span
                  title={`Signed in as ${user.fullName}`}
                  style={{ backgroundColor: storefront.theme.accentCyan }}
                  className="absolute top-2 right-2 w-2 h-2 rounded-full ring-2 ring-[#070514]"
                />
              )}
            </Link>

            <button
              type="button"
              aria-label="Open cart"
              onClick={() => setCartOpen(true)}
              data-testid="navbar-cart-btn"
              className="relative inline-flex items-center gap-2 h-10 px-3 sm:px-3.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-white transition-all cursor-pointer"
            >
              <ShoppingBag className="w-[18px] h-[18px]" />
              <span className="hidden sm:inline text-sm font-medium">Bag</span>
              {itemCount > 0 && (
                <span
                  data-testid="navbar-cart-count"
                  style={{
                    background: `linear-gradient(90deg, ${storefront.theme.accentMagma}, ${storefront.theme.accentCrimson})`,
                  }}
                  className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold text-white tabular-nums"
                >
                  {itemCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Navigation */}
        {mobileMenuOpen && (
          <div
            className="md:hidden border-t border-white/10 backdrop-blur-2xl px-4 py-4 space-y-1.5"
            style={{ backgroundColor: storefront.theme.bgIndigo }}
          >
            {NAV_LINKS.map((link) => {
              const active =
                link.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(link.href.split('#')[0]);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl text-base font-medium ${
                    active ? 'bg-white/12 text-white' : 'text-[#C6C5DE] hover:bg-white/6'
                  }`}
                >
                  <span>{link.label}</span>
                  <ChevronRight className="w-4 h-4 opacity-50" />
                </Link>
              );
            })}
            <Link
              href="/account"
              className="flex items-center justify-between px-4 py-3 rounded-xl text-base font-medium text-[#C6C5DE] hover:bg-white/6"
            >
              <span>{user ? `Account (${user.fullName})` : 'Log in / Sign up'}</span>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </Link>
          </div>
        )}
      </header>
    </div>
  );
}
