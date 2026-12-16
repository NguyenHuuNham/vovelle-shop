'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Flame,
  Gift,
  Lock,
  RefreshCw,
  Shield,
  Sparkles,
  Star,
  Truck,
  Zap,
} from 'lucide-react';
import { PAYMENT_METHODS_LIST } from '@/lib/content';
import {
  buildBundleTiers,
  calculateCartPricing,
  formatMoney,
  formatMoneyExact,
} from '@/lib/pricing';
import type { Product, WingDesignName } from '@/lib/types';
import { useStore } from './StoreProvider';

interface ProductBuyBoxProps {
  product: Product;
  mode: 'home' | 'product';
  selectedDesign: WingDesignName;
  onSelectDesign: (design: WingDesignName) => void;
}

export function ProductBuyBox({
  product,
  mode,
  selectedDesign,
  onSelectDesign,
}: ProductBuyBoxProps) {
  const { addBundleToCart, cartLoading, storefront } = useStore();
  const pricingCfg = storefront.pricing;
  const galleryMedia = useMemo(
    () =>
      storefront.productDetails.galleryMedia.length > 0
        ? storefront.productDetails.galleryMedia
        : product.variants.map((v) => ({
            id: `v-${v.id}`,
            src: v.galleryUrl || v.imageUrl,
            alt: `${v.name} edition`,
            variantName: v.name,
          })),
    [storefront.productDetails.galleryMedia, product.variants]
  );
  const allTiers = useMemo(() => buildBundleTiers(pricingCfg), [pricingCfg]);

  const [bundleQty, setBundleQty] = useState<number>(2);
  const [collarSelections, setCollarSelections] = useState<WingDesignName[]>([
    selectedDesign,
    selectedDesign,
    selectedDesign,
    selectedDesign,
  ]);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [shippingProtection, setShippingProtection] = useState(mode === 'product');
  const [priorityProcessing, setPriorityProcessing] = useState(mode === 'product');
  const [openBoxAccordion, setOpenBoxAccordion] = useState<'box' | 'fit' | null>(null);
  const [showStickyBar, setShowStickyBar] = useState(false);

  const buyBoxRef = useRef<HTMLDivElement>(null);

  // Sync primary design into gallery & slot #1
  useEffect(() => {
    setCollarSelections((prev) => {
      const next = [...prev];
      next[0] = selectedDesign;
      return next;
    });
    const matchIdx = galleryMedia.findIndex((g) => g.variantName === selectedDesign);
    if (matchIdx >= 0) {
      setGalleryIndex(matchIdx);
    }
  }, [selectedDesign, galleryMedia]);

  // Show sticky bar once scrolled past buy box
  useEffect(() => {
    const onScroll = () => {
      if (!buyBoxRef.current) return;
      const rect = buyBoxRef.current.getBoundingClientRect();
      setShowStickyBar(rect.bottom < 120);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const activeVariant = useMemo(
    () => product.variants.find((v) => v.name === selectedDesign) || product.variants[0],
    [product.variants, selectedDesign]
  );

  const visibleTiers = mode === 'home' ? allTiers.slice(0, 3) : allTiers;

  const pricing = useMemo(
    () =>
      calculateCartPricing({
        totalCollars: bundleQty,
        shippingProtection: mode === 'product' ? shippingProtection : false,
        priorityProcessing: mode === 'product' ? priorityProcessing : false,
        pricingConfig: pricingCfg,
      }),
    [bundleQty, mode, shippingProtection, priorityProcessing, pricingCfg]
  );

  const handleCollarSlotChange = (slotIdx: number, design: WingDesignName) => {
    setCollarSelections((prev) => {
      const next = [...prev];
      next[slotIdx] = design;
      return next;
    });
    if (slotIdx === 0) {
      onSelectDesign(design);
    }
  };

  const handleAddToCart = async () => {
    // Group selected slots into variant quantities
    const counts = new Map<WingDesignName, number>();
    for (let i = 0; i < bundleQty; i++) {
      const design = collarSelections[i] || selectedDesign;
      counts.set(design, (counts.get(design) || 0) + 1);
    }

    const items = [...counts.entries()].map(([variantName, quantity]) => {
      const v = product.variants.find((x) => x.name === variantName);
      return { variantId: v?.id, variantName, quantity };
    });

    await addBundleToCart({
      items,
      shippingProtection: mode === 'product' ? shippingProtection : undefined,
      priorityProcessing: mode === 'product' ? priorityProcessing : undefined,
    });
  };

  const currentGallery = galleryMedia[galleryIndex] || galleryMedia[0];

  return (
    <>
      <section
        id="buy"
        ref={buyBoxRef}
        className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-20 scroll-mt-24"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left: Interactive Studio Gallery (Sticky on Desktop) */}
          <div className="lg:col-span-6 lg:sticky lg:top-32 space-y-3.5">
            <div
              className="relative aspect-square rounded-3xl overflow-hidden bg-[#0E0A24] border border-white/12 transition-shadow duration-500"
              style={{
                boxShadow: `0 25px 80px -20px ${activeVariant.glowRgba}`,
              }}
            >
              <img
                src={currentGallery.src}
                alt={currentGallery.alt}
                className="w-full h-full object-cover transition-all duration-300"
              />

              {/* Active Wing Floating Pill */}
              <div className="absolute top-4 left-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#070514]/82 backdrop-blur-md border border-white/15 text-xs font-semibold text-white">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{
                    backgroundColor: activeVariant.accentHex,
                    boxShadow: `0 0 10px ${activeVariant.accentHex}`,
                  }}
                />
                {activeVariant.name} Edition
              </div>

              {/* Prev / Next Chevrons */}
              <button
                type="button"
                aria-label="Previous image"
                onClick={() =>
                  setGalleryIndex((i) => (i - 1 + galleryMedia.length) % galleryMedia.length)
                }
                className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#070514]/75 hover:bg-[#070514] border border-white/15 text-white flex items-center justify-center backdrop-blur-md transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={() => setGalleryIndex((i) => (i + 1) % galleryMedia.length)}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#070514]/75 hover:bg-[#070514] border border-white/15 text-white flex items-center justify-center backdrop-blur-md transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Gallery Thumbnails */}
            <div className="grid grid-cols-5 gap-2.5">
              {galleryMedia.map((media, idx) => {
                const isSelected = idx === galleryIndex;
                return (
                  <button
                    key={media.id}
                    type="button"
                    aria-label={`View gallery image ${idx + 1}`}
                    onClick={() => setGalleryIndex(idx)}
                    className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#00E5FF] shadow-[0_0_16px_rgba(0,229,255,0.35)] scale-[1.02]'
                        : 'border-white/10 opacity-70 hover:opacity-100 hover:border-white/25'
                    }`}
                  >
                    <img
                      src={media.src}
                      alt={media.alt}
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Configurator & Bundle Selector */}
          <div className="lg:col-span-6 space-y-5">
            <div>
              {mode === 'product' && (
                <div className="flex items-center gap-2 mb-2.5">
                  <div className="flex items-center text-amber-400">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                  <span className="text-xs sm:text-sm font-medium text-[#D3D2E8] tabular-nums">
                    {product.ratingAvg} · {product.happyOwnersCount.toLocaleString('en-US')}+ Happy Owners
                  </span>
                </div>
              )}

              <h2 className="font-display font-bold text-2xl sm:text-4xl text-white leading-tight">
                {product.title}
              </h2>

              {/* Price Row */}
              <div className="mt-3 flex flex-wrap items-baseline gap-3 tabular-nums">
                <span
                  data-testid="buybox-price"
                  className="font-display font-bold text-3xl sm:text-4xl text-white"
                >
                  {formatMoney(pricing.bundleSubtotalCents)}
                </span>
                <span className="text-lg text-[#7F7DA3] line-through">
                  {formatMoneyExact(pricing.retailSubtotalCents)}
                </span>
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#FF6B2B]/20 text-[#FF8D57] border border-[#FF6B2B]/35">
                  Save {pricing.savingsPercent}%
                </span>
                {pricing.freeGoodieBag && (
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#00E5FF]/15 text-[#00E5FF] border border-[#00E5FF]/30 inline-flex items-center gap-1">
                    <Gift className="w-3 h-3" /> Free Goodie Bag
                  </span>
                )}
              </div>

              {mode === 'product' && (
                <ul className="mt-4 space-y-2 text-sm text-[#D3D2E8]">
                  {storefront.productDetails.featureBullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#00E5FF] shrink-0 mt-0.5" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Wing Design Visual Swatch Picker */}
            <div className="pt-2">
              <div className="flex items-center justify-between text-sm mb-2.5">
                <p className="text-[#A4A2C2]">
                  Wing design:{' '}
                  <strong className="text-white font-semibold">{activeVariant.name}</strong>
                </p>
                <span className="text-xs text-emerald-400 tabular-nums">
                  {activeVariant.stockQty > 15
                    ? `${activeVariant.stockQty} in stock`
                    : `Only ${activeVariant.stockQty} left`}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2.5">
                {product.variants.map((variant) => {
                  const active = variant.name === activeVariant.name;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSelectDesign(variant.name)}
                      className={`group rounded-xl p-1.5 text-center border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#19143B] border-[#00E5FF] shadow-[0_0_20px_rgba(0,229,255,0.25)]'
                          : 'bg-[#100C28] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="aspect-[4/3] rounded-lg overflow-hidden bg-black mb-1.5">
                        <img
                          src={variant.swatchUrl}
                          alt={variant.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                      </div>
                      <span className="block text-[11px] sm:text-xs font-medium text-white truncate">
                        {variant.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bundle Tier Radio Selector */}
            <div className="pt-1 space-y-2.5">
              <div className="flex items-center gap-3">
                <span className="h-px flex-1 bg-white/12" />
                <span className="text-xs font-semibold text-[#00E5FF] tracking-wide">
                  {mode === 'product' ? 'Holiday bundles' : 'Bundle & save'}
                </span>
                <span className="h-px flex-1 bg-white/12" />
              </div>

              <div role="radiogroup" aria-label="Holiday bundles" className="space-y-2.5">
                {visibleTiers.map((tier) => {
                  const selected = bundleQty === tier.qty;
                  const tierPricing = calculateCartPricing({
                    totalCollars: tier.qty,
                    shippingProtection: false,
                    priorityProcessing: false,
                    pricingConfig: pricingCfg,
                  });

                  return (
                    <div
                      key={tier.qty}
                      role="radio"
                      aria-checked={selected}
                      tabIndex={0}
                      onClick={() => setBundleQty(tier.qty)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setBundleQty(tier.qty);
                        }
                      }}
                      data-testid={`bundle-tier-${tier.qty}`}
                      className={`relative rounded-2xl p-4 border transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#18133A] border-[#FF6B2B] shadow-[0_0_28px_rgba(255,107,43,0.18)]'
                          : 'bg-[#100C28]/85 border-white/10 hover:border-white/25'
                      }`}
                    >
                      {tier.badge && (
                        <span
                          className={`absolute -top-2.5 right-4 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-tight ${
                            tier.qty === 2
                              ? 'bg-gradient-to-r from-[#FF6B2B] to-[#FF3B4E] text-white'
                              : 'bg-[#00E5FF] text-[#070514]'
                          }`}
                        >
                          {tier.badge}
                        </span>
                      )}

                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              selected ? 'border-[#FF6B2B]' : 'border-white/30'
                            }`}
                          >
                            {selected && (
                              <span className="w-2.5 h-2.5 rounded-full bg-[#FF6B2B]" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display font-bold text-base text-white">
                                {tier.label}
                              </span>
                              {tier.freeGoodieBag ? (
                                <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#00E5FF]/15 text-[#00E5FF] inline-flex items-center gap-1">
                                  <Gift className="w-3 h-3" /> Free goodie bag
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-white/8 text-[#C6C5DE]">
                                  Free shipping
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#A4A2C2] mt-0.5 tabular-nums">
                              {tier.qty === 1
                                ? `You save ${formatMoney(tierPricing.bundleDiscountCents)} off retail`
                                : `You save ${formatMoneyExact(tierPricing.savingsVsSingleCents)} vs single (${tierPricing.savingsPercent}% off retail)`}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0 tabular-nums">
                          <p className="font-display font-bold text-base sm:text-lg text-white">
                            {formatMoney(tier.unitPriceCents)}
                            <span className="text-xs font-normal text-[#A4A2C2]">/ea</span>
                          </p>
                          <p className="text-xs text-[#7F7DA3] line-through">
                            {formatMoneyExact(
                              tier.qty === 1 ? tier.compareUnitCents : 4999
                            )}
                            /ea
                          </p>
                        </div>
                      </div>

                      {/* Mix-and-Match Per-Collar Selectors */}
                      {selected && tier.qty >= 2 && (
                        <div
                          className="mt-3.5 pt-3.5 border-t border-white/10 space-y-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {Array.from({ length: tier.qty }).map((_, idx) => {
                            const val = collarSelections[idx] || selectedDesign;
                            const vObj = product.variants.find((v) => v.name === val);
                            return (
                              <div key={idx} className="flex items-center gap-2.5">
                                <span className="w-7 text-xs font-bold text-[#A4A2C2] tabular-nums">
                                  #{idx + 1}
                                </span>
                                <span
                                  className="w-3 h-3 rounded-full shrink-0"
                                  style={{ backgroundColor: vObj?.accentHex || '#FF3B30' }}
                                />
                                <select
                                  aria-label={`Collar #${idx + 1} wing design`}
                                  value={val}
                                  onChange={(e) =>
                                    handleCollarSlotChange(idx, e.target.value as WingDesignName)
                                  }
                                  className="flex-1 h-10 px-3 rounded-xl bg-[#0B0820] border border-white/15 text-sm text-white focus:outline-none focus:border-[#00E5FF] cursor-pointer"
                                >
                                  {product.variants.map((v) => (
                                    <option key={v.id} value={v.name} className="bg-[#0B0820]">
                                      {v.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <p className="text-xs text-[#A4A2C2]">
                {mode === 'product'
                  ? 'Fully adjustable · fits necks 12–23 in (30–58 cm) · medium and large dogs'
                  : 'Pick a design for each collar. Bundle savings come off automatically at checkout.'}
              </p>
            </div>

            {/* Product Page Order Bumps */}
            {mode === 'product' && (
              <div className="space-y-2.5 pt-1">
                <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#100C28] border border-white/12 hover:border-white/22 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={shippingProtection}
                    onChange={(e) => setShippingProtection(e.target.checked)}
                    className="mt-1 w-4 h-4 accent-[#FF6B2B] cursor-pointer"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white inline-flex items-center gap-1.5">
                        <Shield className="w-4 h-4 text-[#00E5FF]" /> Shipping Protection
                      </span>
                      <span className="text-sm font-bold text-white tabular-nums">
                        +{formatMoneyExact(pricingCfg.shippingProtectionCents)}{' '}
                        {pricingCfg.shippingProtectionCompareCents >
                          pricingCfg.shippingProtectionCents && (
                          <span className="text-xs font-normal text-[#7F7DA3] line-through">
                            {formatMoneyExact(pricingCfg.shippingProtectionCompareCents)}
                          </span>
                        )}
                      </span>
                    </div>
                    <p className="text-xs text-[#A4A2C2] mt-0.5">
                      Replaces your order free if it&apos;s lost, damaged, or stolen on the way.
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#100C28] border border-white/12 hover:border-white/22 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={priorityProcessing}
                    onChange={(e) => setPriorityProcessing(e.target.checked)}
                    className="mt-1 w-4 h-4 accent-[#FF6B2B] cursor-pointer"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white inline-flex items-center gap-1.5">
                        <Zap className="w-4 h-4 text-[#FF6B2B]" /> Priority Processing
                      </span>
                      <span className="text-sm font-bold text-white tabular-nums">
                        +{formatMoneyExact(pricingCfg.priorityProcessingCents)}
                      </span>
                    </div>
                    <p className="text-xs text-[#A4A2C2] mt-0.5">
                      Your order is packed and shipped ahead of the standard fulfillment queue.
                    </p>
                  </div>
                </label>

                <p className="text-xs font-semibold text-[#FF8D57] inline-flex items-center gap-1.5 pt-1">
                  <Flame className="w-3.5 h-3.5 fill-[#FF6B2B]" /> Selling out fast — holiday
                  reservation batch active
                </p>
              </div>
            )}

            {/* Primary Add to Cart CTA */}
            <div className="space-y-3 pt-1">
              <button
                type="button"
                disabled={cartLoading}
                onClick={() => void handleAddToCart()}
                data-testid="buybox-atc-btn"
                className="w-full h-14 rounded-2xl vovelle-cta font-display font-bold text-base sm:text-lg flex items-center justify-center gap-2 cursor-pointer tabular-nums"
              >
                <Sparkles className="w-5 h-5" />
                {cartLoading
                  ? 'Adding to your bag...'
                  : `Add to cart · ${formatMoney(pricing.totalCents)}`}
              </button>

              {mode === 'product' && (
                <p className="text-center text-xs text-[#A4A2C2]">
                  Ships in reservation order · Cancel anytime for a full refund
                </p>
              )}

              {/* 3 Trust Mini-Cards */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="rounded-xl bg-[#100C28] border border-white/8 py-3 px-2 text-center">
                  <Truck className="w-4 h-4 text-[#00E5FF] mx-auto mb-1" />
                  <span className="text-[11px] sm:text-xs font-medium text-[#D3D2E8] block">
                    Tracked shipping
                  </span>
                </div>
                <div className="rounded-xl bg-[#100C28] border border-white/8 py-3 px-2 text-center">
                  <RefreshCw className="w-4 h-4 text-[#00E5FF] mx-auto mb-1" />
                  <span className="text-[11px] sm:text-xs font-medium text-[#D3D2E8] block">
                    90-day returns
                  </span>
                </div>
                <div className="rounded-xl bg-[#100C28] border border-white/8 py-3 px-2 text-center">
                  <Lock className="w-4 h-4 text-[#00E5FF] mx-auto mb-1" />
                  <span className="text-[11px] sm:text-xs font-medium text-[#D3D2E8] block">
                    Secure checkout
                  </span>
                </div>
              </div>

              {/* Payment Method Strip */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                {PAYMENT_METHODS_LIST.map((pm) => (
                  <span
                    key={pm}
                    className="px-2 py-0.5 rounded bg-white/6 border border-white/8 text-[10px] font-medium text-[#A4A2C2]"
                  >
                    {pm}
                  </span>
                ))}
              </div>
            </div>

            {/* Product Page Quick Inline Accordions */}
            {mode === 'product' && (
              <div className="pt-3 border-t border-white/10 divide-y divide-white/10">
                <div>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenBoxAccordion((prev) => (prev === 'box' ? null : 'box'))
                    }
                    className="w-full py-3.5 flex items-center justify-between text-left text-sm font-semibold text-white cursor-pointer"
                  >
                    <span>What&apos;s in the box</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#A4A2C2] transition-transform ${
                        openBoxAccordion === 'box' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {openBoxAccordion === 'box' && (
                    <p className="pb-3.5 text-sm text-[#A4A2C2] leading-relaxed">
                      {storefront.productDetails.whatsInBoxText}
                    </p>
                  )}
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenBoxAccordion((prev) => (prev === 'fit' ? null : 'fit'))
                    }
                    className="w-full py-3.5 flex items-center justify-between text-left text-sm font-semibold text-white cursor-pointer"
                  >
                    <span>Will it fit my dog?</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#A4A2C2] transition-transform ${
                        openBoxAccordion === 'fit' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {openBoxAccordion === 'fit' && (
                    <p className="pb-3.5 text-sm text-[#A4A2C2] leading-relaxed">
                      {storefront.productDetails.sizingFitText}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Sticky Floating Bottom Purchase Bar (Desktop & Mobile) */}
      {showStickyBar && (
        <div className="fixed bottom-0 inset-x-0 z-40 bg-[#0B0820]/94 backdrop-blur-xl border-t border-white/15 px-4 py-3 shadow-[0_-10px_40px_rgba(0,0,0,0.6)]">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={activeVariant.imageUrl}
                alt={activeVariant.name}
                className="w-11 h-11 rounded-xl object-cover border border-white/15 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-white truncate">
                  {bundleQty === 1 ? '1 Collar' : `${bundleQty} Collars`} · {activeVariant.name}
                </p>
                <p className="text-xs text-[#00E5FF] truncate">
                  {pricing.freeGoodieBag
                    ? 'Free Goodie Bag + Free Shipping'
                    : 'Free Tracked Shipping'}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={cartLoading}
              onClick={() => void handleAddToCart()}
              className="h-11 px-4 sm:px-6 rounded-xl vovelle-cta font-semibold text-xs sm:text-sm shrink-0 cursor-pointer tabular-nums"
            >
              Add to cart · {formatMoney(pricing.totalCents)}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
