'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type { Product, ReviewRecord, WingDesignName } from '@/lib/types';
import { useStore } from './StoreProvider';
import { ProductBuyBox } from './ProductBuyBox';
import {
  FaqAccordion,
  FinalCtaBanner,
  GiftSpotlight,
  ReviewsSection,
  TrustStrip,
  WingDesignGrid,
} from './StorefrontSections';

export function HomeClient({
  product,
  reviews,
}: {
  product: Product;
  reviews: ReviewRecord[];
}) {
  const { storefront } = useStore();
  const [selectedDesign, setSelectedDesign] = useState<WingDesignName>(
    product.variants[0]?.name || 'Red Devil'
  );
  const activeVariant =
    product.variants.find((v) => v.name === selectedDesign) || product.variants[0];

  const handlePickFromGrid = (name: WingDesignName) => {
    setSelectedDesign(name);
    const buyEl = document.getElementById('buy');
    if (buyEl) {
      buyEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const heroImageSrc = storefront.hero.customBannerImageUrl || activeVariant.imageUrl;

  return (
    <div>
      {/* Hero Split — Dramatic Nocturnal Luxury Stage */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-12 sm:pt-14 sm:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Mobile: Hero image sits cleanly on top */}
          <div className="lg:col-span-6 lg:order-2">
            <div
              className="relative aspect-square max-w-[540px] mx-auto rounded-[2rem] overflow-hidden border border-white/15 bg-black transition-shadow duration-500"
              style={{
                boxShadow: `0 30px 95px -18px ${activeVariant.glowRgba}`,
              }}
            >
              <img
                src={heroImageSrc}
                alt={`A dog on a wet night street with glowing ${activeVariant.name} wings projected on the ground`}
                className="w-full h-full object-cover"
              />
              {/* Interactive quick-preview wing pills on hero */}
              <div className="absolute bottom-3.5 inset-x-3.5 flex items-center justify-center gap-1.5 bg-[#070514]/80 backdrop-blur-md p-1.5 rounded-2xl border border-white/12">
                {product.variants.map((v) => {
                  const active = v.name === activeVariant.name;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedDesign(v.name)}
                      className={`flex-1 py-2 px-2 rounded-xl text-[11px] sm:text-xs font-semibold transition-all cursor-pointer truncate ${
                        active
                          ? 'bg-white text-[#070514] shadow-md'
                          : 'text-[#C6C5DE] hover:text-white hover:bg-white/8'
                      }`}
                    >
                      {v.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 lg:order-1 space-y-6">
            <h1
              data-testid="hero-headline"
              className="font-display font-bold text-5xl sm:text-6xl lg:text-[68px] text-white leading-[0.98] tracking-tight"
            >
              {storefront.hero.headline}
            </h1>

            <p className="text-[#C6C5DE] text-base sm:text-xl leading-relaxed max-w-xl">
              {storefront.hero.subheadline}
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Link
                href={storefront.hero.primaryCtaHref}
                className="h-13 px-8 rounded-2xl vovelle-cta font-display font-bold text-base inline-flex items-center justify-center"
              >
                {storefront.hero.primaryCtaText}
              </Link>
              <a
                href={storefront.hero.secondaryCtaHref}
                className="h-13 px-7 rounded-2xl bg-white/8 hover:bg-white/14 border border-white/15 font-semibold text-base text-white inline-flex items-center justify-center transition-colors"
              >
                {storefront.hero.secondaryCtaText}
              </a>
            </div>

            <p className="text-sm text-[#A4A2C2] tabular-nums">{storefront.hero.promoLine}</p>
          </div>
        </div>
      </section>

      {/* 5-Feature Trust Bar */}
      {storefront.visibility.showTrustStrip && <TrustStrip />}

      {/* Wing Designs Showcase */}
      {storefront.visibility.showWingGrid && (
        <WingDesignGrid
          variants={product.variants}
          selectedDesign={activeVariant.name}
          onPickDesign={handlePickFromGrid}
        />
      )}

      {/* Embedded Full Interactive Buy Box */}
      <ProductBuyBox
        product={product}
        mode="home"
        selectedDesign={activeVariant.name}
        onSelectDesign={setSelectedDesign}
      />

      {/* Verified Social Proof Reviews */}
      {storefront.visibility.showReviews && (
        <ReviewsSection
          initialReviews={reviews}
          variants={product.variants}
          ratingAvg={product.ratingAvg}
          happyOwnersCount={product.happyOwnersCount}
        />
      )}

      {/* Gift Spotlight */}
      {storefront.visibility.showGiftSpotlight && <GiftSpotlight />}

      {/* Home FAQ Accordion */}
      {storefront.visibility.showFaq && <FaqAccordion items={storefront.homeFaqs} />}

      {/* Final Dramatic Brand CTA */}
      {storefront.visibility.showFinalCta && <FinalCtaBanner />}
    </div>
  );
}
