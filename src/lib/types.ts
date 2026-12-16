export type WingDesignName = string;

export interface ProductVariant {
  id: number;
  productId: number;
  sku: string;
  name: WingDesignName;
  tagline: string;
  accentHex: string;
  glowRgba: string;
  imageUrl: string;
  swatchUrl: string;
  galleryUrl: string;
  stockQty: number;
  sortOrder: number;
}

export interface Product {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  basePriceCents: number;
  compareAtCents: number;
  ratingAvg: number;
  happyOwnersCount: number;
  active: boolean;
  variants: ProductVariant[];
}

export interface BundleTier {
  qty: number;
  label: string;
  badge?: string;
  unitPriceCents: number;
  compareUnitCents: number;
  freeGoodieBag: boolean;
  freeShipping: boolean;
}

export interface CouponRecord {
  id: number;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minOrderCents: number;
  active: boolean;
  usageCount: number;
  createdAt: string;
}

export interface CartItemView {
  id: number;
  productId: number;
  variantId: number;
  productSlug: string;
  productTitle: string;
  variantName: WingDesignName;
  variantImage: string;
  accentHex: string;
  quantity: number;
  stockQty: number;
}

export interface PricingSummary {
  totalCollars: number;
  unitPriceCents: number;
  compareUnitCents: number;
  retailSubtotalCents: number;
  bundleSubtotalCents: number;
  bundleDiscountCents: number;
  savingsVsSingleCents: number;
  savingsPercent: number;
  freeGoodieBag: boolean;
  shippingProtectionCents: number;
  priorityProcessingCents: number;
  couponCode: string | null;
  couponDiscountCents: number;
  shippingMethod: 'standard' | 'express';
  shippingCents: number;
  totalCents: number;
}

export interface CartView {
  id: string;
  items: CartItemView[];
  shippingProtection: boolean;
  priorityProcessing: boolean;
  couponCode: string | null;
  couponError?: string | null;
  pricing: PricingSummary;
}

export type OrderStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'PACKED'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED';

export interface OrderTimelineStep {
  status: string;
  label: string;
  note: string;
  timestamp: string;
  completed: boolean;
}

export interface ShippingAddress {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface OrderItemRecord {
  id: number;
  orderId: number;
  productId: number;
  variantId: number;
  productTitle: string;
  variantName: string;
  variantImage: string;
  unitPriceCents: number;
  quantity: number;
}

export type PaymentMethodId = 'paypal_qr' | 'bank_transfer' | 'custom_qr' | 'card';

export type PaymentStatus = 'AWAITING_PAYMENT' | 'PROOF_SUBMITTED' | 'PAID' | 'REFUNDED';

export interface PaymentSettingsConfig {
  defaultMethodId: PaymentMethodId;
  requirePaymentProof: boolean;
  checkoutNotice: string;
  paypal: {
    enabled: boolean;
    label: string;
    subtitle: string;
    accountName: string;
    paypalEmail: string;
    paypalHandle: string;
    paypalLink: string;
    qrImageUrl: string;
    instructions: string;
  };
  bankTransfer: {
    enabled: boolean;
    label: string;
    subtitle: string;
    bankName: string;
    accountHolder: string;
    accountNumber: string;
    routingOrSwift: string;
    branchName: string;
    qrImageUrl: string;
    transferMemoTemplate: string;
    instructions: string;
  };
  customQr: {
    enabled: boolean;
    label: string;
    subtitle: string;
    providerName: string;
    accountHolder: string;
    accountIdentifier: string;
    qrImageUrl: string;
    instructions: string;
  };
  card: {
    enabled: boolean;
    label: string;
    subtitle: string;
    note: string;
  };
  internalAdminNote: string;
}

export interface PublicCheckoutPaymentConfig {
  defaultMethodId: PaymentMethodId;
  requirePaymentProof: boolean;
  checkoutNotice: string;
  paypal?: PaymentSettingsConfig['paypal'];
  bankTransfer?: PaymentSettingsConfig['bankTransfer'];
  customQr?: PaymentSettingsConfig['customQr'];
  card?: PaymentSettingsConfig['card'];
}

export interface OrderRecord {
  id: number;
  orderNumber: string;
  trackingCode: string;
  carrier: string;
  adminNote: string;
  approvedAt: string | null;
  shippedAt: string | null;
  userId: number | null;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  shippingAddress: ShippingAddress;
  shippingMethod: 'standard' | 'express';
  paymentMethod: string;
  paymentLast4: string;
  paymentStatus: PaymentStatus;
  paymentReference: string;
  paymentProofUrl: string;
  paidAt: string | null;
  status: OrderStatus;
  subtotalCents: number;
  bundleDiscountCents: number;
  couponCode: string | null;
  couponDiscountCents: number;
  shippingProtectionCents: number;
  priorityProcessingCents: number;
  shippingCents: number;
  totalCents: number;
  freeGoodieBag: boolean;
  timeline: OrderTimelineStep[];
  items: OrderItemRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface ReviewRecord {
  id: number;
  productId: number;
  authorName: string;
  dogBreed: string;
  variantName: string;
  rating: number;
  title: string;
  body: string;
  verifiedPurchase: boolean;
  approved: boolean;
  createdAt: string;
}

export interface UserPublic {
  id: number;
  email: string;
  fullName: string;
  phone: string;
  role: 'customer' | 'admin';
  defaultAddress: ShippingAddress | null;
  createdAt: string;
}

export interface ContactMessageRecord {
  id: number;
  name: string;
  email: string;
  phone: string;
  comment: string;
  status: 'NEW' | 'REPLIED' | 'ARCHIVED';
  createdAt: string;
}

export interface ChatSessionRecord {
  id: string;
  customerName: string;
  customerEmail: string;
  orderNumber: string;
  status: 'OPEN' | 'RESOLVED';
  unreadAdmin: number;
  unreadCustomer: number;
  lastMessagePreview: string;
  lastMessageAt: string;
  createdAt: string;
}

export interface ChatMessageRecord {
  id: number;
  sessionId: string;
  senderRole: 'customer' | 'admin' | 'system';
  senderName: string;
  body: string;
  createdAt: string;
}

export interface AnnouncementItem {
  id: string;
  text: string;
  href: string;
}

export interface TrustFeatureItem {
  id: string;
  label: string;
  icon: 'sparkles' | 'gift' | 'sliders' | 'droplets' | 'battery';
}

export interface GalleryMediaItem {
  id: string;
  src: string;
  alt: string;
  variantName: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface ComparisonRowItem {
  feature: string;
  vovelle: boolean | string;
  regular: boolean | string;
}

export interface PricingConfig {
  compareUnitCents: number;
  singleUnitCents: number;
  tier2UnitCents: number;
  tier3UnitCents: number;
  tier4UnitCents: number;
  tier1Label: string;
  tier2Label: string;
  tier2Badge: string;
  tier3Label: string;
  tier3Badge: string;
  tier4Label: string;
  tier4Badge: string;
  freeGoodieBagMinQty: number;
  freeGoodieBagTitle: string;
  shippingProtectionCents: number;
  shippingProtectionCompareCents: number;
  priorityProcessingCents: number;
  expressShippingCents: number;
}

export interface StorefrontConfig {
  brand: {
    name: string;
    seriesTag: string;
    emblemUrl: string;
    fullLogoUrl: string;
    faviconUrl: string;
    footerTagline: string;
    newsletterHeading: string;
    newsletterSubtext: string;
    newsletterPromoCode: string;
    copyrightText: string;
    supportEmail: string;
  };
  theme: {
    bgObsidian: string;
    bgIndigo: string;
    bgElevated: string;
    inkIvory: string;
    inkMuted: string;
    accentCyan: string;
    accentMagma: string;
    accentCrimson: string;
    bannerEdgeHex: string;
    bannerCenterHex: string;
  };
  visibility: {
    showAnnouncementBar: boolean;
    showTrustStrip: boolean;
    showWingGrid: boolean;
    showReviews: boolean;
    showStorySpotlight: boolean;
    showDaylightSpotlight: boolean;
    showComparison: boolean;
    showGiftSpotlight: boolean;
    showFaq: boolean;
    showFinalCta: boolean;
    showLiveChat: boolean;
  };
  announcements: AnnouncementItem[];
  hero: {
    headline: string;
    subheadline: string;
    primaryCtaText: string;
    primaryCtaHref: string;
    secondaryCtaText: string;
    secondaryCtaHref: string;
    promoLine: string;
    customBannerImageUrl: string;
  };
  trustFeatures: TrustFeatureItem[];
  wingGrid: {
    title: string;
    subtitle: string;
  };
  productDetails: {
    featureBullets: string[];
    whatsInBoxText: string;
    sizingFitText: string;
    galleryMedia: GalleryMediaItem[];
  };
  spotlights: {
    storyTitle: string;
    storyBody: string;
    storyHighlight: string;
    storyCtaText: string;
    storyImageUrl: string;
    daylightTitle: string;
    daylightBody: string;
    daylightImageUrl: string;
    daylightPills: string[];
    giftTitle: string;
    giftBody: string;
    giftHighlight: string;
    giftCtaText: string;
    giftImageUrl: string;
    comparisonTitle: string;
    comparisonBrandCol: string;
    comparisonOtherCol: string;
    comparisonRows: ComparisonRowItem[];
    finalCtaTitle: string;
    finalCtaSubtitle: string;
    finalCtaPrimaryText: string;
    finalCtaSecondaryText: string;
  };
  homeFaqs: FaqItem[];
  productFaqs: FaqItem[];
  pricing: PricingConfig;
}
