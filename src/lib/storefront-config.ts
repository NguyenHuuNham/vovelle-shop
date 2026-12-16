import {
  ANNOUNCEMENTS,
  COMPARISON_ROWS,
  GALLERY_MEDIA,
  HOME_FAQS,
  PRODUCT_FAQS,
  TRUST_FEATURES,
} from './content';
import type { PricingConfig, StorefrontConfig } from './types';

export const DEFAULT_PRICING_CONFIG: PricingConfig = {
  compareUnitCents: 7999,
  singleUnitCents: 4999,
  tier2UnitCents: 3600,
  tier3UnitCents: 3400,
  tier4UnitCents: 3200,
  tier1Label: '1 Collar',
  tier2Label: '2 Collars',
  tier2Badge: 'Most popular',
  tier3Label: '3 Collars',
  tier3Badge: 'Best value',
  tier4Label: '4 Collars',
  tier4Badge: 'Squad pack',
  freeGoodieBagMinQty: 2,
  freeGoodieBagTitle: 'VOVELLE Night-Walk Goodie Bag',
  shippingProtectionCents: 499,
  shippingProtectionCompareCents: 599,
  priorityProcessingCents: 499,
  expressShippingCents: 999,
};

export const DEFAULT_STOREFRONT_CONFIG: StorefrontConfig = {
  brand: {
    name: 'VOVELLE',
    seriesTag: 'GLOWWING SERIES',
    emblemUrl: '/images/brand/vovelle-emblem.png',
    fullLogoUrl: '/images/brand/vovelle-logo-full.png',
    faviconUrl: '/images/brand/favicon.png',
    footerTagline: 'Nocturnal pet-tech engineered to turn every night walk into a spectacle.',
    newsletterHeading: 'New wing designs land here first',
    newsletterSubtext: 'Join early drops and unlock 10% off with code',
    newsletterPromoCode: 'VOVELLE10',
    copyrightText: '© 2026 VOVELLE. All rights reserved. 90-Day Satisfaction Guarantee.',
    supportEmail: 'support@vovelle.shop',
  },
  theme: {
    bgObsidian: '#070514',
    bgIndigo: '#100C28',
    bgElevated: '#18133A',
    inkIvory: '#F5F6FA',
    inkMuted: '#A4A2C2',
    accentCyan: '#00E5FF',
    accentMagma: '#FF6B2B',
    accentCrimson: '#FF3B4E',
    bannerEdgeHex: '#1A0E3D',
    bannerCenterHex: '#FF5328',
  },
  visibility: {
    showAnnouncementBar: true,
    showTrustStrip: true,
    showWingGrid: true,
    showReviews: true,
    showStorySpotlight: true,
    showDaylightSpotlight: true,
    showComparison: true,
    showGiftSpotlight: true,
    showFaq: true,
    showFinalCta: true,
    showLiveChat: true,
  },
  announcements: ANNOUNCEMENTS.map((a) => ({ ...a })),
  hero: {
    headline: 'Give your dog wings.',
    subheadline:
      'A black collar with two tiny projectors that cast glowing wings on the ground around your dog. Every night walk turns heads.',
    primaryCtaText: 'Pick your wings',
    primaryCtaHref: '/products/vovelle-projector-kit',
    secondaryCtaText: 'See the four designs',
    secondaryCtaHref: '#designs',
    promoLine: 'Holiday bundles are live. 2 collars $36 each, 3 collars $34 each + Free Goodie Bag.',
    customBannerImageUrl: '',
  },
  trustFeatures: TRUST_FEATURES.map((f) => ({ ...f })),
  wingGrid: {
    title: 'Pick your wings.',
    subtitle:
      'Four designs, each one its own collar. Tap a design to choose it. Getting two or three? Mix them inside your bundle.',
  },
  productDetails: {
    featureBullets: [
      'Wings of light on the ground that travel with every step',
      'Premium black leather-look collar with brushed gold hardware',
      'Matching black leash & USB charger included in the box',
      'Adjustable (12–23 in), water resistant, USB rechargeable',
    ],
    whatsInBoxText:
      '1× Adjustable black leather-look collar with brushed gold buckle, twin built-in micro-LED wing projectors in your selected design, 1× matching black nylon-weave leash, 1× USB charging cable, and a quick-start guide.',
    sizingFitText:
      'Adjusts smoothly from 12 to 23 inches (30–58 cm) neck circumference — fits Labs, Golden Retrievers, Huskies, German Shepherds, Pit Bulls, Beagles, French Bulldogs, Aussies, and most medium-to-large breeds. IPX4 rain & splash resistant.',
    galleryMedia: GALLERY_MEDIA.map((g) => ({ ...g })),
  },
  spotlights: {
    storyTitle: 'A normal walk. Then the wings come on.',
    storyBody:
      'Clip on the leash, switch on the projectors, and step outside. Two glowing wings land on the ground on either side of your dog and travel smoothly with every single step.',
    storyHighlight: 'The darker the street, the brighter they look.',
    storyCtaText: 'Pick your wings',
    storyImageUrl: '/images/products/blue-angel.jpg',
    daylightTitle: 'Looks good with the lights off, too.',
    daylightBody:
      "In daylight it's a tailored black leather-look collar with a brushed gold buckle — the kind you'd pick even without the light show. A matching black leash and USB cable come right inside the box.",
    daylightImageUrl: '/images/products/collar-daylight.png',
    daylightPills: [
      'LED projection',
      'Dynamic wing effect',
      'Adjustable collar',
      'Water resistant',
      'USB rechargeable',
    ],
    giftTitle: "The gift for someone who's obsessed with their dog.",
    giftBody:
      'You know the one. The dog has a wardrobe and its own side of the couch. This is the present they open, clip on, and walk straight outside with.',
    giftHighlight:
      'Grab two or more collars and a free VOVELLE goodie bag comes along automatically.',
    giftCtaText: 'Pick your wings',
    giftImageUrl: '/images/products/pink-angel.jpg',
    comparisonTitle: 'A regular light-up collar glows. This one gets you stopped.',
    comparisonBrandCol: 'VOVELLE GlowWing',
    comparisonOtherCol: 'A regular LED collar',
    comparisonRows: COMPARISON_ROWS.map((r) => ({ ...r })),
    finalCtaTitle: 'Give your dog wings.',
    finalCtaSubtitle: 'Four designs. One very famous dog on your street.',
    finalCtaPrimaryText: 'Pick your wings',
    finalCtaSecondaryText: 'Track an order',
  },
  homeFaqs: HOME_FAQS.map((f) => ({ ...f })),
  productFaqs: PRODUCT_FAQS.map((f) => ({ ...f })),
  pricing: { ...DEFAULT_PRICING_CONFIG },
};

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  theme: StorefrontConfig['theme'];
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'nocturnal-luxury',
    name: 'Nocturnal Luxury (Default)',
    description: 'Midnight obsidian with electric cyan and magma orange',
    theme: { ...DEFAULT_STOREFRONT_CONFIG.theme },
  },
  {
    id: 'cyber-emerald',
    name: 'Cyber Emerald',
    description: 'Deep carbon forest with neon mint and solar coral',
    theme: {
      bgObsidian: '#041010',
      bgIndigo: '#091E1E',
      bgElevated: '#102B2B',
      inkIvory: '#F3FBF9',
      inkMuted: '#8DB3B0',
      accentCyan: '#10F5B8',
      accentMagma: '#FF6B4A',
      accentCrimson: '#F43F5E',
      bannerEdgeHex: '#062C28',
      bannerCenterHex: '#059669',
    },
  },
  {
    id: 'royal-amethyst',
    name: 'Royal Amethyst',
    description: 'Velvet plum night sky with orchid pink and gold CTA',
    theme: {
      bgObsidian: '#0C0618',
      bgIndigo: '#180E2E',
      bgElevated: '#231642',
      inkIvory: '#FAF6FF',
      inkMuted: '#B3A1CE',
      accentCyan: '#F472B6',
      accentMagma: '#A855F7',
      accentCrimson: '#EC4899',
      bannerEdgeHex: '#251042',
      bannerCenterHex: '#C026D3',
    },
  },
  {
    id: 'obsidian-gold',
    name: 'Obsidian Gold',
    description: 'Pure charcoal noir with champagne gold luxury highlights',
    theme: {
      bgObsidian: '#0A0908',
      bgIndigo: '#171412',
      bgElevated: '#241F1B',
      inkIvory: '#FAF8F5',
      inkMuted: '#B0A69B',
      accentCyan: '#FBBF24',
      accentMagma: '#F59E0B',
      accentCrimson: '#D97706',
      bannerEdgeHex: '#1C1610',
      bannerCenterHex: '#B45309',
    },
  },
];

export function sanitizeHex(input: unknown, fallback: string): string {
  const str = String(input ?? '').trim();
  if (/^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.test(str)) {
    return str;
  }
  return fallback;
}

export function sanitizeImageUrl(input: unknown, fallback: string, allowEmpty = false): string {
  const str = String(input ?? '').trim();
  if (!str) return allowEmpty ? '' : fallback;
  if (str.length > 520_000) return fallback;
  if (
    str.startsWith('/images/') ||
    str.startsWith('https://') ||
    str.startsWith('http://') ||
    /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(str)
  ) {
    return str;
  }
  return fallback;
}

export function sanitizeHref(input: unknown, fallback: string): string {
  const str = String(input ?? '').trim();
  if (!str) return fallback;
  if (str.startsWith('/') || str.startsWith('#') || str.startsWith('https://') || str.startsWith('http://')) {
    return str.slice(0, 300);
  }
  return fallback;
}

function clampCents(input: unknown, fallback: number, min = 0, max = 500_000): number {
  const n = Math.round(Number(input));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function cleanStr(input: unknown, fallback: string, maxLen = 400): string {
  if (typeof input !== 'string') return fallback;
  const trimmed = input.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}

export function mergeStorefrontConfig(raw: unknown): StorefrontConfig {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Partial<StorefrontConfig>;
  const d = DEFAULT_STOREFRONT_CONFIG;

  const brandSrc = (src.brand && typeof src.brand === 'object' ? src.brand : {}) as Partial<
    StorefrontConfig['brand']
  >;
  const themeSrc = (src.theme && typeof src.theme === 'object' ? src.theme : {}) as Partial<
    StorefrontConfig['theme']
  >;
  const visSrc = (src.visibility && typeof src.visibility === 'object' ? src.visibility : {}) as Partial<
    StorefrontConfig['visibility']
  >;
  const heroSrc = (src.hero && typeof src.hero === 'object' ? src.hero : {}) as Partial<
    StorefrontConfig['hero']
  >;
  const wingSrc = (src.wingGrid && typeof src.wingGrid === 'object' ? src.wingGrid : {}) as Partial<
    StorefrontConfig['wingGrid']
  >;
  const prodSrc = (src.productDetails && typeof src.productDetails === 'object'
    ? src.productDetails
    : {}) as Partial<StorefrontConfig['productDetails']>;
  const spotSrc = (src.spotlights && typeof src.spotlights === 'object'
    ? src.spotlights
    : {}) as Partial<StorefrontConfig['spotlights']>;
  const priceSrc = (src.pricing && typeof src.pricing === 'object' ? src.pricing : {}) as Partial<
    PricingConfig
  >;

  const announcements =
    Array.isArray(src.announcements) && src.announcements.length > 0
      ? src.announcements
          .slice(0, 10)
          .map((a, idx) => ({
            id: cleanStr(a?.id, `ann-${idx + 1}`, 40),
            text: cleanStr(a?.text, d.announcements[0].text, 180),
            href: sanitizeHref(a?.href, '/products/vovelle-projector-kit'),
          }))
      : d.announcements.map((a) => ({ ...a }));

  const validIcons = new Set(['sparkles', 'gift', 'sliders', 'droplets', 'battery']);
  const trustFeatures =
    Array.isArray(src.trustFeatures) && src.trustFeatures.length > 0
      ? src.trustFeatures.slice(0, 6).map((f, idx) => ({
          id: cleanStr(f?.id, `trust-${idx + 1}`, 40),
          label: cleanStr(f?.label, d.trustFeatures[idx % d.trustFeatures.length].label, 80),
          icon: (validIcons.has(String(f?.icon))
            ? f.icon
            : d.trustFeatures[idx % d.trustFeatures.length].icon) as StorefrontConfig['trustFeatures'][number]['icon'],
        }))
      : d.trustFeatures.map((f) => ({ ...f }));

  const galleryMedia =
    Array.isArray(prodSrc.galleryMedia) && prodSrc.galleryMedia.length > 0
      ? prodSrc.galleryMedia.slice(0, 12).map((g, idx) => ({
          id: cleanStr(g?.id, `gal-${idx + 1}`, 40),
          src: sanitizeImageUrl(g?.src, d.productDetails.galleryMedia[0].src),
          alt: cleanStr(g?.alt, 'VOVELLE product photo', 200),
          variantName: cleanStr(g?.variantName, 'Red Devil', 60),
        }))
      : d.productDetails.galleryMedia.map((g) => ({ ...g }));

  const featureBullets =
    Array.isArray(prodSrc.featureBullets) && prodSrc.featureBullets.length > 0
      ? prodSrc.featureBullets
          .slice(0, 8)
          .map((b) => String(b ?? '').trim().slice(0, 180))
          .filter(Boolean)
      : [...d.productDetails.featureBullets];

  const daylightPills =
    Array.isArray(spotSrc.daylightPills) && spotSrc.daylightPills.length > 0
      ? spotSrc.daylightPills
          .slice(0, 10)
          .map((p) => String(p ?? '').trim().slice(0, 60))
          .filter(Boolean)
      : [...d.spotlights.daylightPills];

  const comparisonRows =
    Array.isArray(spotSrc.comparisonRows) && spotSrc.comparisonRows.length > 0
      ? spotSrc.comparisonRows.slice(0, 12).map((r) => ({
          feature: cleanStr(r?.feature, 'Feature', 140),
          vovelle: typeof r?.vovelle === 'boolean' ? r.vovelle : cleanStr(r?.vovelle, 'Yes', 60),
          regular: typeof r?.regular === 'boolean' ? r.regular : cleanStr(r?.regular, 'No', 60),
        }))
      : d.spotlights.comparisonRows.map((r) => ({ ...r }));

  const cleanFaqs = (input: unknown, fallback: StorefrontConfig['homeFaqs']) =>
    Array.isArray(input) && input.length > 0
      ? input
          .slice(0, 20)
          .map((item) => ({
            q: cleanStr((item as { q?: unknown })?.q, '', 200),
            a: cleanStr((item as { a?: unknown })?.a, '', 800),
          }))
          .filter((item) => item.q && item.a)
      : fallback.map((f) => ({ ...f }));

  return {
    brand: {
      name: cleanStr(brandSrc.name, d.brand.name, 40),
      seriesTag: cleanStr(brandSrc.seriesTag, d.brand.seriesTag, 50),
      emblemUrl: sanitizeImageUrl(brandSrc.emblemUrl, d.brand.emblemUrl),
      fullLogoUrl: sanitizeImageUrl(brandSrc.fullLogoUrl, d.brand.fullLogoUrl),
      faviconUrl: sanitizeImageUrl(brandSrc.faviconUrl, d.brand.faviconUrl),
      footerTagline: cleanStr(brandSrc.footerTagline, d.brand.footerTagline, 240),
      newsletterHeading: cleanStr(brandSrc.newsletterHeading, d.brand.newsletterHeading, 120),
      newsletterSubtext: cleanStr(brandSrc.newsletterSubtext, d.brand.newsletterSubtext, 180),
      newsletterPromoCode: cleanStr(brandSrc.newsletterPromoCode, d.brand.newsletterPromoCode, 30),
      copyrightText: cleanStr(brandSrc.copyrightText, d.brand.copyrightText, 180),
      supportEmail: cleanStr(brandSrc.supportEmail, d.brand.supportEmail, 120),
    },
    theme: {
      bgObsidian: sanitizeHex(themeSrc.bgObsidian, d.theme.bgObsidian),
      bgIndigo: sanitizeHex(themeSrc.bgIndigo, d.theme.bgIndigo),
      bgElevated: sanitizeHex(themeSrc.bgElevated, d.theme.bgElevated),
      inkIvory: sanitizeHex(themeSrc.inkIvory, d.theme.inkIvory),
      inkMuted: sanitizeHex(themeSrc.inkMuted, d.theme.inkMuted),
      accentCyan: sanitizeHex(themeSrc.accentCyan, d.theme.accentCyan),
      accentMagma: sanitizeHex(themeSrc.accentMagma, d.theme.accentMagma),
      accentCrimson: sanitizeHex(themeSrc.accentCrimson, d.theme.accentCrimson),
      bannerEdgeHex: sanitizeHex(themeSrc.bannerEdgeHex, d.theme.bannerEdgeHex),
      bannerCenterHex: sanitizeHex(themeSrc.bannerCenterHex, d.theme.bannerCenterHex),
    },
    visibility: {
      showAnnouncementBar: visSrc.showAnnouncementBar ?? d.visibility.showAnnouncementBar,
      showTrustStrip: visSrc.showTrustStrip ?? d.visibility.showTrustStrip,
      showWingGrid: visSrc.showWingGrid ?? d.visibility.showWingGrid,
      showReviews: visSrc.showReviews ?? d.visibility.showReviews,
      showStorySpotlight: visSrc.showStorySpotlight ?? d.visibility.showStorySpotlight,
      showDaylightSpotlight: visSrc.showDaylightSpotlight ?? d.visibility.showDaylightSpotlight,
      showComparison: visSrc.showComparison ?? d.visibility.showComparison,
      showGiftSpotlight: visSrc.showGiftSpotlight ?? d.visibility.showGiftSpotlight,
      showFaq: visSrc.showFaq ?? d.visibility.showFaq,
      showFinalCta: visSrc.showFinalCta ?? d.visibility.showFinalCta,
      showLiveChat: visSrc.showLiveChat ?? d.visibility.showLiveChat,
    },
    announcements,
    hero: {
      headline: cleanStr(heroSrc.headline, d.hero.headline, 120),
      subheadline: cleanStr(heroSrc.subheadline, d.hero.subheadline, 400),
      primaryCtaText: cleanStr(heroSrc.primaryCtaText, d.hero.primaryCtaText, 50),
      primaryCtaHref: sanitizeHref(heroSrc.primaryCtaHref, d.hero.primaryCtaHref),
      secondaryCtaText: cleanStr(heroSrc.secondaryCtaText, d.hero.secondaryCtaText, 50),
      secondaryCtaHref: sanitizeHref(heroSrc.secondaryCtaHref, d.hero.secondaryCtaHref),
      promoLine: cleanStr(heroSrc.promoLine, d.hero.promoLine, 240),
      customBannerImageUrl: sanitizeImageUrl(heroSrc.customBannerImageUrl, '', true),
    },
    trustFeatures,
    wingGrid: {
      title: cleanStr(wingSrc.title, d.wingGrid.title, 100),
      subtitle: cleanStr(wingSrc.subtitle, d.wingGrid.subtitle, 300),
    },
    productDetails: {
      featureBullets: featureBullets.length > 0 ? featureBullets : [...d.productDetails.featureBullets],
      whatsInBoxText: cleanStr(prodSrc.whatsInBoxText, d.productDetails.whatsInBoxText, 800),
      sizingFitText: cleanStr(prodSrc.sizingFitText, d.productDetails.sizingFitText, 800),
      galleryMedia,
    },
    spotlights: {
      storyTitle: cleanStr(spotSrc.storyTitle, d.spotlights.storyTitle, 140),
      storyBody: cleanStr(spotSrc.storyBody, d.spotlights.storyBody, 600),
      storyHighlight: cleanStr(spotSrc.storyHighlight, d.spotlights.storyHighlight, 180),
      storyCtaText: cleanStr(spotSrc.storyCtaText, d.spotlights.storyCtaText, 50),
      storyImageUrl: sanitizeImageUrl(spotSrc.storyImageUrl, d.spotlights.storyImageUrl),
      daylightTitle: cleanStr(spotSrc.daylightTitle, d.spotlights.daylightTitle, 140),
      daylightBody: cleanStr(spotSrc.daylightBody, d.spotlights.daylightBody, 600),
      daylightImageUrl: sanitizeImageUrl(spotSrc.daylightImageUrl, d.spotlights.daylightImageUrl),
      daylightPills,
      giftTitle: cleanStr(spotSrc.giftTitle, d.spotlights.giftTitle, 140),
      giftBody: cleanStr(spotSrc.giftBody, d.spotlights.giftBody, 600),
      giftHighlight: cleanStr(spotSrc.giftHighlight, d.spotlights.giftHighlight, 240),
      giftCtaText: cleanStr(spotSrc.giftCtaText, d.spotlights.giftCtaText, 50),
      giftImageUrl: sanitizeImageUrl(spotSrc.giftImageUrl, d.spotlights.giftImageUrl),
      comparisonTitle: cleanStr(spotSrc.comparisonTitle, d.spotlights.comparisonTitle, 160),
      comparisonBrandCol: cleanStr(spotSrc.comparisonBrandCol, d.spotlights.comparisonBrandCol, 60),
      comparisonOtherCol: cleanStr(spotSrc.comparisonOtherCol, d.spotlights.comparisonOtherCol, 60),
      comparisonRows,
      finalCtaTitle: cleanStr(spotSrc.finalCtaTitle, d.spotlights.finalCtaTitle, 120),
      finalCtaSubtitle: cleanStr(spotSrc.finalCtaSubtitle, d.spotlights.finalCtaSubtitle, 240),
      finalCtaPrimaryText: cleanStr(spotSrc.finalCtaPrimaryText, d.spotlights.finalCtaPrimaryText, 50),
      finalCtaSecondaryText: cleanStr(
        spotSrc.finalCtaSecondaryText,
        d.spotlights.finalCtaSecondaryText,
        50
      ),
    },
    homeFaqs: cleanFaqs(src.homeFaqs, d.homeFaqs),
    productFaqs: cleanFaqs(src.productFaqs, d.productFaqs),
    pricing: {
      compareUnitCents: clampCents(priceSrc.compareUnitCents, d.pricing.compareUnitCents, 100),
      singleUnitCents: clampCents(priceSrc.singleUnitCents, d.pricing.singleUnitCents, 100),
      tier2UnitCents: clampCents(priceSrc.tier2UnitCents, d.pricing.tier2UnitCents, 100),
      tier3UnitCents: clampCents(priceSrc.tier3UnitCents, d.pricing.tier3UnitCents, 100),
      tier4UnitCents: clampCents(priceSrc.tier4UnitCents, d.pricing.tier4UnitCents, 100),
      tier1Label: cleanStr(priceSrc.tier1Label, d.pricing.tier1Label, 40),
      tier2Label: cleanStr(priceSrc.tier2Label, d.pricing.tier2Label, 40),
      tier2Badge: cleanStr(priceSrc.tier2Badge, d.pricing.tier2Badge, 40),
      tier3Label: cleanStr(priceSrc.tier3Label, d.pricing.tier3Label, 40),
      tier3Badge: cleanStr(priceSrc.tier3Badge, d.pricing.tier3Badge, 40),
      tier4Label: cleanStr(priceSrc.tier4Label, d.pricing.tier4Label, 40),
      tier4Badge: cleanStr(priceSrc.tier4Badge, d.pricing.tier4Badge, 40),
      freeGoodieBagMinQty: Math.max(
        1,
        Math.min(10, Math.round(Number(priceSrc.freeGoodieBagMinQty ?? d.pricing.freeGoodieBagMinQty)))
      ),
      freeGoodieBagTitle: cleanStr(priceSrc.freeGoodieBagTitle, d.pricing.freeGoodieBagTitle, 80),
      shippingProtectionCents: clampCents(
        priceSrc.shippingProtectionCents,
        d.pricing.shippingProtectionCents,
        0
      ),
      shippingProtectionCompareCents: clampCents(
        priceSrc.shippingProtectionCompareCents,
        d.pricing.shippingProtectionCompareCents,
        0
      ),
      priorityProcessingCents: clampCents(
        priceSrc.priorityProcessingCents,
        d.pricing.priorityProcessingCents,
        0
      ),
      expressShippingCents: clampCents(
        priceSrc.expressShippingCents,
        d.pricing.expressShippingCents,
        0
      ),
    },
  };
}
