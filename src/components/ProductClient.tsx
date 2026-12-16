'use client';

import React, { useState } from 'react';
import type { Product, ReviewRecord, WingDesignName } from '@/lib/types';
import { useStore } from './StoreProvider';
import { ProductBuyBox } from './ProductBuyBox';
import {
  ComparisonMatrix,
  DaylightHardwareSpotlight,
  FaqAccordion,
  FinalCtaBanner,
  GiftSpotlight,
  ReviewsSection,
  StoryWalkSpotlight,
  TrustStrip,
  WingDesignGrid,
} from './StorefrontSections';

export function ProductClient({
  product,
  reviews,
  initialDesign,
}: {
  product: Product;
  reviews: ReviewRecord[];
  initialDesign?: string;
}) {
  const { storefront } = useStore();
  const matchedVariant =
    product.variants.find((v) => v.name.toLowerCase() === (initialDesign || '').toLowerCase()) ||
    product.variants[0];
  const [selectedDesign, setSelectedDesign] = useState<WingDesignName>(
    matchedVariant?.name || 'Red Devil'
  );

  const handlePickFromGrid = (name: WingDesignName) => {
    setSelectedDesign(name);
    const buyEl = document.getElementById('buy');
    if (buyEl) {
      buyEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="pb-16">
      {/* Top 5-item Trust Strip */}
      {storefront.visibility.showTrustStrip && <TrustStrip />}

      {/* Full Product Configurator with 4 Bundles + Order Bumps + Sticky Bar */}
      <ProductBuyBox
        product={product}
        mode="product"
        selectedDesign={selectedDesign}
        onSelectDesign={setSelectedDesign}
      />

      {/* Story Section */}
      {storefront.visibility.showStorySpotlight && <StoryWalkSpotlight />}

      {/* Wing Designs Showcase */}
      {storefront.visibility.showWingGrid && (
        <WingDesignGrid
          variants={product.variants}
          selectedDesign={selectedDesign}
          onPickDesign={handlePickFromGrid}
        />
      )}

      {/* Verified Reviews + Write Review */}
      {storefront.visibility.showReviews && (
        <ReviewsSection
          initialReviews={reviews}
          variants={product.variants}
          ratingAvg={product.ratingAvg}
          happyOwnersCount={product.happyOwnersCount}
        />
      )}

      {/* Daylight Hardware Quality Section */}
      {storefront.visibility.showDaylightSpotlight && <DaylightHardwareSpotlight />}

      {/* Comparison Matrix vs Regular LED Collar */}
      {storefront.visibility.showComparison && <ComparisonMatrix />}

      {/* Gift Spotlight */}
      {storefront.visibility.showGiftSpotlight && <GiftSpotlight />}

      {/* Full Product FAQ Accordion */}
      {storefront.visibility.showFaq && <FaqAccordion items={storefront.productFaqs} />}

      {/* Dramatic Brand CTA Banner */}
      {storefront.visibility.showFinalCta && <FinalCtaBanner />}
    </div>
  );
}
