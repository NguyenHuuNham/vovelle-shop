import type { BundleTier, CouponRecord, PricingConfig, PricingSummary } from './types';
import { DEFAULT_PRICING_CONFIG } from './storefront-config';

export const COMPARE_UNIT_CENTS = DEFAULT_PRICING_CONFIG.compareUnitCents;
export const SINGLE_UNIT_CENTS = DEFAULT_PRICING_CONFIG.singleUnitCents;
export const SHIPPING_PROTECTION_CENTS = DEFAULT_PRICING_CONFIG.shippingProtectionCents;
export const SHIPPING_PROTECTION_COMPARE_CENTS =
  DEFAULT_PRICING_CONFIG.shippingProtectionCompareCents;
export const PRIORITY_PROCESSING_CENTS = DEFAULT_PRICING_CONFIG.priorityProcessingCents;
export const EXPRESS_SHIPPING_CENTS = DEFAULT_PRICING_CONFIG.expressShippingCents;

export function buildBundleTiers(cfg: PricingConfig = DEFAULT_PRICING_CONFIG): BundleTier[] {
  return [
    {
      qty: 1,
      label: cfg.tier1Label,
      unitPriceCents: cfg.singleUnitCents,
      compareUnitCents: cfg.compareUnitCents,
      freeGoodieBag: 1 >= cfg.freeGoodieBagMinQty,
      freeShipping: true,
    },
    {
      qty: 2,
      label: cfg.tier2Label,
      badge: cfg.tier2Badge || undefined,
      unitPriceCents: cfg.tier2UnitCents,
      compareUnitCents: cfg.compareUnitCents,
      freeGoodieBag: 2 >= cfg.freeGoodieBagMinQty,
      freeShipping: true,
    },
    {
      qty: 3,
      label: cfg.tier3Label,
      badge: cfg.tier3Badge || undefined,
      unitPriceCents: cfg.tier3UnitCents,
      compareUnitCents: cfg.compareUnitCents,
      freeGoodieBag: 3 >= cfg.freeGoodieBagMinQty,
      freeShipping: true,
    },
    {
      qty: 4,
      label: cfg.tier4Label,
      badge: cfg.tier4Badge || undefined,
      unitPriceCents: cfg.tier4UnitCents,
      compareUnitCents: cfg.compareUnitCents,
      freeGoodieBag: 4 >= cfg.freeGoodieBagMinQty,
      freeShipping: true,
    },
  ];
}

export const BUNDLE_TIERS: BundleTier[] = buildBundleTiers(DEFAULT_PRICING_CONFIG);

export function getUnitPriceForQuantity(
  totalCollars: number,
  cfg: PricingConfig = DEFAULT_PRICING_CONFIG
): number {
  if (totalCollars >= 4) return cfg.tier4UnitCents;
  if (totalCollars === 3) return cfg.tier3UnitCents;
  if (totalCollars === 2) return cfg.tier2UnitCents;
  return cfg.singleUnitCents;
}

export function calculateCartPricing(params: {
  totalCollars: number;
  shippingProtection: boolean;
  priorityProcessing: boolean;
  shippingMethod?: 'standard' | 'express';
  coupon?: CouponRecord | null;
  pricingConfig?: PricingConfig;
}): PricingSummary {
  const {
    totalCollars,
    shippingProtection,
    priorityProcessing,
    shippingMethod = 'standard',
    coupon = null,
    pricingConfig = DEFAULT_PRICING_CONFIG,
  } = params;

  if (totalCollars <= 0) {
    return {
      totalCollars: 0,
      unitPriceCents: pricingConfig.singleUnitCents,
      compareUnitCents: pricingConfig.compareUnitCents,
      retailSubtotalCents: 0,
      bundleSubtotalCents: 0,
      bundleDiscountCents: 0,
      savingsVsSingleCents: 0,
      savingsPercent: 0,
      freeGoodieBag: false,
      shippingProtectionCents: 0,
      priorityProcessingCents: 0,
      couponCode: null,
      couponDiscountCents: 0,
      shippingMethod,
      shippingCents: 0,
      totalCents: 0,
    };
  }

  const unitPriceCents = getUnitPriceForQuantity(totalCollars, pricingConfig);
  const retailSubtotalCents = pricingConfig.compareUnitCents * totalCollars;
  const singleSubtotalCents = pricingConfig.singleUnitCents * totalCollars;
  const bundleSubtotalCents = unitPriceCents * totalCollars;
  const bundleDiscountCents = Math.max(0, retailSubtotalCents - bundleSubtotalCents);
  const savingsVsSingleCents = Math.max(0, singleSubtotalCents - bundleSubtotalCents);
  const savingsPercent =
    retailSubtotalCents > 0 ? Math.round((bundleDiscountCents / retailSubtotalCents) * 100) : 0;
  const freeGoodieBag = totalCollars >= pricingConfig.freeGoodieBagMinQty;

  const shippingProtectionCents = shippingProtection ? pricingConfig.shippingProtectionCents : 0;
  const priorityProcessingCents = priorityProcessing ? pricingConfig.priorityProcessingCents : 0;

  let couponDiscountCents = 0;
  let appliedCouponCode: string | null = null;
  if (coupon && coupon.active && bundleSubtotalCents >= coupon.minOrderCents) {
    appliedCouponCode = coupon.code;
    if (coupon.type === 'percent') {
      couponDiscountCents = Math.round((bundleSubtotalCents * coupon.value) / 100);
    } else {
      couponDiscountCents = Math.min(bundleSubtotalCents, coupon.value);
    }
  }

  const shippingCents = shippingMethod === 'express' ? pricingConfig.expressShippingCents : 0;
  const totalCents = Math.max(
    0,
    bundleSubtotalCents -
      couponDiscountCents +
      shippingProtectionCents +
      priorityProcessingCents +
      shippingCents
  );

  return {
    totalCollars,
    unitPriceCents,
    compareUnitCents: pricingConfig.compareUnitCents,
    retailSubtotalCents,
    bundleSubtotalCents,
    bundleDiscountCents,
    savingsVsSingleCents,
    savingsPercent,
    freeGoodieBag,
    shippingProtectionCents,
    priorityProcessingCents,
    couponCode: appliedCouponCode,
    couponDiscountCents,
    shippingMethod,
    shippingCents,
    totalCents,
  };
}

export function formatMoney(cents: number): string {
  const dollars = cents / 100;
  if (cents % 100 === 0) {
    return `$${dollars.toFixed(0)}`;
  }
  return `$${dollars.toFixed(2)}`;
}

export function formatMoneyExact(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
