'use client';

import React, { useEffect, useState } from 'react';
import {
  Box,
  DollarSign,
  Image as ImageIcon,
  Layers,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Product, ProductVariant, StorefrontConfig } from '@/lib/types';
import { formatMoneyExact } from '@/lib/pricing';
import { fileToOptimizedDataUrl } from '@/lib/image-upload';

interface AdminProductStudioProps {
  product: Product;
  storefront: StorefrontConfig;
  onSaved: (nextStorefront?: StorefrontConfig) => Promise<void>;
  showToast: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

function centsToDollarsInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

function dollarsInputToCents(val: string, fallback: number): number {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return Math.round(num * 100);
}

export function AdminProductStudio({
  product,
  storefront,
  onSaved,
  showToast,
}: AdminProductStudioProps) {
  const [section, setSection] = useState<'details' | 'pricing' | 'variants' | 'gallery'>('details');

  // Product core info
  const [title, setTitle] = useState(product.title);
  const [subtitle, setSubtitle] = useState(product.subtitle);
  const [description, setDescription] = useState(product.description);
  const [ratingAvg, setRatingAvg] = useState(String(product.ratingAvg));
  const [happyOwners, setHappyOwners] = useState(String(product.happyOwnersCount));
  const [bulletsText, setBulletsText] = useState(
    storefront.productDetails.featureBullets.join('\n')
  );
  const [whatsInBox, setWhatsInBox] = useState(storefront.productDetails.whatsInBoxText);
  const [sizingFit, setSizingFit] = useState(storefront.productDetails.sizingFitText);
  const [savingProduct, setSavingProduct] = useState(false);

  // Dynamic Pricing & Bundles
  const [comparePrice, setComparePrice] = useState(
    centsToDollarsInput(storefront.pricing.compareUnitCents)
  );
  const [singlePrice, setSinglePrice] = useState(
    centsToDollarsInput(storefront.pricing.singleUnitCents)
  );
  const [tier2Price, setTier2Price] = useState(
    centsToDollarsInput(storefront.pricing.tier2UnitCents)
  );
  const [tier3Price, setTier3Price] = useState(
    centsToDollarsInput(storefront.pricing.tier3UnitCents)
  );
  const [tier4Price, setTier4Price] = useState(
    centsToDollarsInput(storefront.pricing.tier4UnitCents)
  );
  const [tier1Label, setTier1Label] = useState(storefront.pricing.tier1Label);
  const [tier2Label, setTier2Label] = useState(storefront.pricing.tier2Label);
  const [tier2Badge, setTier2Badge] = useState(storefront.pricing.tier2Badge);
  const [tier3Label, setTier3Label] = useState(storefront.pricing.tier3Label);
  const [tier3Badge, setTier3Badge] = useState(storefront.pricing.tier3Badge);
  const [tier4Label, setTier4Label] = useState(storefront.pricing.tier4Label);
  const [tier4Badge, setTier4Badge] = useState(storefront.pricing.tier4Badge);
  const [goodieMinQty, setGoodieMinQty] = useState(String(storefront.pricing.freeGoodieBagMinQty));
  const [goodieTitle, setGoodieTitle] = useState(storefront.pricing.freeGoodieBagTitle);
  const [shipProtPrice, setShipProtPrice] = useState(
    centsToDollarsInput(storefront.pricing.shippingProtectionCents)
  );
  const [shipProtCompare, setShipProtCompare] = useState(
    centsToDollarsInput(storefront.pricing.shippingProtectionCompareCents)
  );
  const [priorityPrice, setPriorityPrice] = useState(
    centsToDollarsInput(storefront.pricing.priorityProcessingCents)
  );
  const [expressPrice, setExpressPrice] = useState(
    centsToDollarsInput(storefront.pricing.expressShippingCents)
  );
  const [savingPricing, setSavingPricing] = useState(false);

  // Variants editor
  const [variantDrafts, setVariantDrafts] = useState<Record<number, ProductVariant>>({});
  const [savingVariantId, setSavingVariantId] = useState<number | null>(null);
  const [addingVariant, setAddingVariant] = useState(false);
  const [newVariant, setNewVariant] = useState({
    name: '',
    sku: '',
    tagline: '',
    accentHex: '#A855F7',
    imageUrl: '/images/products/blue-angel.jpg',
    swatchUrl: '/images/products/swatch-blue-angel.jpg',
    stockQty: '50',
  });

  // Gallery editor
  const [gallery, setGallery] = useState(storefront.productDetails.galleryMedia);
  const [savingGallery, setSavingGallery] = useState(false);

  useEffect(() => {
    setTitle(product.title);
    setSubtitle(product.subtitle);
    setDescription(product.description);
    setRatingAvg(String(product.ratingAvg));
    setHappyOwners(String(product.happyOwnersCount));
    const map: Record<number, ProductVariant> = {};
    for (const v of product.variants) {
      map[v.id] = { ...v };
    }
    setVariantDrafts(map);
  }, [product]);

  useEffect(() => {
    setBulletsText(storefront.productDetails.featureBullets.join('\n'));
    setWhatsInBox(storefront.productDetails.whatsInBoxText);
    setSizingFit(storefront.productDetails.sizingFitText);
    setGallery(storefront.productDetails.galleryMedia);
    setComparePrice(centsToDollarsInput(storefront.pricing.compareUnitCents));
    setSinglePrice(centsToDollarsInput(storefront.pricing.singleUnitCents));
    setTier2Price(centsToDollarsInput(storefront.pricing.tier2UnitCents));
    setTier3Price(centsToDollarsInput(storefront.pricing.tier3UnitCents));
    setTier4Price(centsToDollarsInput(storefront.pricing.tier4UnitCents));
    setTier1Label(storefront.pricing.tier1Label);
    setTier2Label(storefront.pricing.tier2Label);
    setTier2Badge(storefront.pricing.tier2Badge);
    setTier3Label(storefront.pricing.tier3Label);
    setTier3Badge(storefront.pricing.tier3Badge);
    setTier4Label(storefront.pricing.tier4Label);
    setTier4Badge(storefront.pricing.tier4Badge);
    setGoodieMinQty(String(storefront.pricing.freeGoodieBagMinQty));
    setGoodieTitle(storefront.pricing.freeGoodieBagTitle);
    setShipProtPrice(centsToDollarsInput(storefront.pricing.shippingProtectionCents));
    setShipProtCompare(centsToDollarsInput(storefront.pricing.shippingProtectionCompareCents));
    setPriorityPrice(centsToDollarsInput(storefront.pricing.priorityProcessingCents));
    setExpressPrice(centsToDollarsInput(storefront.pricing.expressShippingCents));
  }, [storefront]);

  const handleSaveProductDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    try {
      const res1 = await fetch('/api/admin/product', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          subtitle,
          description,
          ratingAvg: Number(ratingAvg),
          happyOwnersCount: Number(happyOwners),
        }),
      });
      if (!res1.ok) {
        const err = (await res1.json()) as { error?: string };
        showToast(err.error || 'Failed to update product details.', 'error');
        return;
      }

      const featureBullets = bulletsText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      const nextCfg: StorefrontConfig = {
        ...storefront,
        productDetails: {
          ...storefront.productDetails,
          featureBullets:
            featureBullets.length > 0 ? featureBullets : storefront.productDetails.featureBullets,
          whatsInBoxText: whatsInBox,
          sizingFitText: sizingFit,
        },
      };
      const res2 = await fetch('/api/admin/storefront', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: nextCfg }),
      });
      const data2 = (await res2.json()) as { config?: StorefrontConfig; error?: string };
      if (!res2.ok) {
        showToast(data2.error || 'Failed to save product copy.', 'error');
        return;
      }
      showToast('Product details published live!', 'success');
      await onSaved(data2.config);
    } finally {
      setSavingProduct(false);
    }
  };

  const handleSavePricing = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPricing(true);
    try {
      const nextCfg: StorefrontConfig = {
        ...storefront,
        pricing: {
          compareUnitCents: dollarsInputToCents(comparePrice, storefront.pricing.compareUnitCents),
          singleUnitCents: dollarsInputToCents(singlePrice, storefront.pricing.singleUnitCents),
          tier2UnitCents: dollarsInputToCents(tier2Price, storefront.pricing.tier2UnitCents),
          tier3UnitCents: dollarsInputToCents(tier3Price, storefront.pricing.tier3UnitCents),
          tier4UnitCents: dollarsInputToCents(tier4Price, storefront.pricing.tier4UnitCents),
          tier1Label,
          tier2Label,
          tier2Badge,
          tier3Label,
          tier3Badge,
          tier4Label,
          tier4Badge,
          freeGoodieBagMinQty: Math.max(1, Math.min(10, Math.round(Number(goodieMinQty) || 2))),
          freeGoodieBagTitle: goodieTitle,
          shippingProtectionCents: dollarsInputToCents(
            shipProtPrice,
            storefront.pricing.shippingProtectionCents
          ),
          shippingProtectionCompareCents: dollarsInputToCents(
            shipProtCompare,
            storefront.pricing.shippingProtectionCompareCents
          ),
          priorityProcessingCents: dollarsInputToCents(
            priorityPrice,
            storefront.pricing.priorityProcessingCents
          ),
          expressShippingCents: dollarsInputToCents(
            expressPrice,
            storefront.pricing.expressShippingCents
          ),
        },
      };
      const res = await fetch('/api/admin/storefront', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: nextCfg }),
      });
      const json = (await res.json()) as { config?: StorefrontConfig; error?: string };
      if (!res.ok) {
        showToast(json.error || 'Failed to update pricing.', 'error');
        return;
      }
      showToast('Bundle pricing & add-on fees updated live across store & checkout!', 'success');
      await onSaved(json.config);
    } finally {
      setSavingPricing(false);
    }
  };

  const handleSaveVariant = async (id: number) => {
    const v = variantDrafts[id];
    if (!v) return;
    setSavingVariantId(id);
    try {
      const res = await fetch(`/api/admin/variants/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: v.name,
          sku: v.sku,
          tagline: v.tagline,
          accentHex: v.accentHex,
          imageUrl: v.imageUrl,
          swatchUrl: v.swatchUrl,
          galleryUrl: v.galleryUrl,
          stockQty: v.stockQty,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(json.error || 'Could not update variant.', 'error');
        return;
      }
      showToast(`Saved "${v.name}" variant!`, 'success');
      await onSaved();
    } finally {
      setSavingVariantId(null);
    }
  };

  const handleDeleteVariant = async (v: ProductVariant) => {
    const res = await fetch(`/api/admin/variants/${v.id}`, { method: 'DELETE' });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      showToast(json.error || 'Could not delete variant.', 'error');
      return;
    }
    showToast(`Removed variant "${v.name}".`, 'info');
    await onSaved();
  };

  const handleCreateVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVariant.name.trim()) return;
    setAddingVariant(true);
    try {
      const res = await fetch('/api/admin/variants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newVariant.name,
          sku: newVariant.sku,
          tagline: newVariant.tagline,
          accentHex: newVariant.accentHex,
          imageUrl: newVariant.imageUrl,
          swatchUrl: newVariant.swatchUrl || newVariant.imageUrl,
          galleryUrl: newVariant.imageUrl,
          stockQty: Number(newVariant.stockQty) || 50,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(json.error || 'Could not add variant.', 'error');
        return;
      }
      setNewVariant({
        name: '',
        sku: '',
        tagline: '',
        accentHex: '#A855F7',
        imageUrl: '/images/products/blue-angel.jpg',
        swatchUrl: '/images/products/swatch-blue-angel.jpg',
        stockQty: '50',
      });
      showToast('New product edition added live!', 'success');
      await onSaved();
    } finally {
      setAddingVariant(false);
    }
  };

  const handleUploadVariantImg = async (
    variantId: number,
    field: 'imageUrl' | 'swatchUrl',
    file: File | undefined
  ) => {
    if (!file) return;
    try {
      const dataUrl = await fileToOptimizedDataUrl(file, field === 'swatchUrl' ? 480 : 960);
      setVariantDrafts((prev) => ({
        ...prev,
        [variantId]: {
          ...prev[variantId],
          [field]: dataUrl,
          ...(field === 'imageUrl' ? { galleryUrl: dataUrl } : {}),
        },
      }));
      showToast('Photo uploaded to draft — click Save Variant to publish.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image upload failed.', 'error');
    }
  };

  const handleSaveGallery = async () => {
    setSavingGallery(true);
    try {
      const nextCfg: StorefrontConfig = {
        ...storefront,
        productDetails: {
          ...storefront.productDetails,
          galleryMedia: gallery,
        },
      };
      const res = await fetch('/api/admin/storefront', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: nextCfg }),
      });
      const json = (await res.json()) as { config?: StorefrontConfig; error?: string };
      if (!res.ok) {
        showToast(json.error || 'Failed to save gallery.', 'error');
        return;
      }
      showToast('Product studio gallery updated live!', 'success');
      await onSaved(json.config);
    } finally {
      setSavingGallery(false);
    }
  };

  const subTabs = [
    { id: 'details', label: 'Product Info & Copy', icon: Box },
    { id: 'pricing', label: 'Pricing & Bundles', icon: DollarSign },
    { id: 'variants', label: `Variants & Stock (${product.variants.length})`, icon: Layers },
    { id: 'gallery', label: `Studio Gallery (${gallery.length})`, icon: ImageIcon },
  ] as const;

  return (
    <div className="space-y-6" data-testid="admin-product-studio">
      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {subTabs.map((t) => {
          const Icon = t.icon;
          const active = section === t.id;
          return (
            <button
              key={t.id}
              type="button"
              data-testid={`product-subtab-${t.id}`}
              onClick={() => setSection(t.id)}
              className={`h-10 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                active
                  ? 'bg-white text-[#070514]'
                  : 'bg-[#100C28] border border-white/10 text-[#C6C5DE] hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 1. PRODUCT CORE INFO & COPY */}
      {section === 'details' && (
        <form
          onSubmit={handleSaveProductDetails}
          className="rounded-3xl p-5 sm:p-6 bg-[#100C28] border border-white/10 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <h2 className="font-display font-bold text-xl text-white">
                Flagship Product Information
              </h2>
              <p className="text-xs text-[#A4A2C2] mt-0.5">
                Customize title, description, social proof counters, feature bullets, and box/sizing
                details shown on both Home and Product pages.
              </p>
            </div>
            <button
              type="submit"
              disabled={savingProduct}
              data-testid="save-product-details-btn"
              className="h-10 px-5 rounded-xl vovelle-cta text-xs font-bold inline-flex items-center gap-2 cursor-pointer shrink-0"
            >
              <Save className="w-4 h-4" />
              {savingProduct ? 'Saving...' : 'Save Product Info'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                Product Title *
              </label>
              <input
                type="text"
                required
                data-testid="product-title-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                Average Star Rating (1.0 – 5.0)
              </label>
              <input
                type="number"
                step="0.1"
                min="1"
                max="5"
                value={ratingAvg}
                onChange={(e) => setRatingAvg(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white tabular-nums focus:outline-none focus:border-[#00E5FF]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                Happy Owners Counter
              </label>
              <input
                type="number"
                min="0"
                value={happyOwners}
                onChange={(e) => setHappyOwners(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white tabular-nums focus:outline-none focus:border-[#00E5FF]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                Short Subtitle
              </label>
              <textarea
                rows={2}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                Full Product Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                Key Feature Bullets (one bullet per line)
              </label>
              <textarea
                rows={4}
                value={bulletsText}
                onChange={(e) => setBulletsText(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                &ldquo;What&apos;s in the box&rdquo; Accordion Copy
              </label>
              <textarea
                rows={4}
                value={whatsInBox}
                onChange={(e) => setWhatsInBox(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                &ldquo;Will it fit my dog?&rdquo; Accordion Copy
              </label>
              <textarea
                rows={4}
                value={sizingFit}
                onChange={(e) => setSizingFit(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
              />
            </div>
          </div>
        </form>
      )}

      {/* 2. DYNAMIC PRICING & BUNDLES */}
      {section === 'pricing' && (
        <form
          onSubmit={handleSavePricing}
          className="rounded-3xl p-5 sm:p-6 bg-[#100C28] border border-white/10 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <h2 className="font-display font-bold text-xl text-white">
                Server-Side Pricing, Bundles &amp; Add-Ons
              </h2>
              <p className="text-xs text-[#A4A2C2] mt-0.5">
                All prices apply authoritatively on the server across Buy Box, Cart Drawer, and
                Checkout.
              </p>
            </div>
            <button
              type="submit"
              disabled={savingPricing}
              data-testid="save-pricing-btn"
              className="h-10 px-5 rounded-xl vovelle-cta text-xs font-bold inline-flex items-center gap-2 cursor-pointer shrink-0"
            >
              <Save className="w-4 h-4" />
              {savingPricing ? 'Saving...' : 'Publish Pricing'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-[#0A071E] border border-white/10 space-y-2">
              <label className="block text-xs font-semibold text-[#00E5FF]">
                Compare-at Retail Price (USD)
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                value={comparePrice}
                onChange={(e) => setComparePrice(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white tabular-nums"
              />
              <p className="text-[11px] text-[#7F7DA3]">Strikethrough MSRP per collar</p>
            </div>

            <div className="p-4 rounded-2xl bg-[#0A071E] border border-white/10 space-y-2">
              <label className="block text-xs font-semibold text-white">
                Tier 1 · Single Collar Price (USD)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  value={singlePrice}
                  onChange={(e) => setSinglePrice(e.target.value)}
                  className="h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white tabular-nums"
                />
                <input
                  type="text"
                  value={tier1Label}
                  onChange={(e) => setTier1Label(e.target.value)}
                  placeholder="1 Collar"
                  className="h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-white"
                />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#0A071E] border border-white/10 space-y-2">
              <label className="block text-xs font-semibold text-white">
                Tier 2 · 2 Collars Unit Price (USD/ea)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  value={tier2Price}
                  onChange={(e) => setTier2Price(e.target.value)}
                  className="h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white tabular-nums"
                />
                <input
                  type="text"
                  value={tier2Badge}
                  onChange={(e) => setTier2Badge(e.target.value)}
                  placeholder="Most popular"
                  className="h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-white"
                />
              </div>
              <input
                type="text"
                value={tier2Label}
                onChange={(e) => setTier2Label(e.target.value)}
                placeholder="2 Collars"
                className="w-full h-9 px-3 rounded-lg bg-[#070514] border border-white/10 text-xs text-[#C6C5DE]"
              />
            </div>

            <div className="p-4 rounded-2xl bg-[#0A071E] border border-white/10 space-y-2">
              <label className="block text-xs font-semibold text-white">
                Tier 3 · 3 Collars Unit Price (USD/ea)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  value={tier3Price}
                  onChange={(e) => setTier3Price(e.target.value)}
                  className="h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white tabular-nums"
                />
                <input
                  type="text"
                  value={tier3Badge}
                  onChange={(e) => setTier3Badge(e.target.value)}
                  placeholder="Best value"
                  className="h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-white"
                />
              </div>
              <input
                type="text"
                value={tier3Label}
                onChange={(e) => setTier3Label(e.target.value)}
                placeholder="3 Collars"
                className="w-full h-9 px-3 rounded-lg bg-[#070514] border border-white/10 text-xs text-[#C6C5DE]"
              />
            </div>

            <div className="p-4 rounded-2xl bg-[#0A071E] border border-white/10 space-y-2">
              <label className="block text-xs font-semibold text-white">
                Tier 4 · 4+ Collars Unit Price (USD/ea)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  value={tier4Price}
                  onChange={(e) => setTier4Price(e.target.value)}
                  className="h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white tabular-nums"
                />
                <input
                  type="text"
                  value={tier4Badge}
                  onChange={(e) => setTier4Badge(e.target.value)}
                  placeholder="Squad pack"
                  className="h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-white"
                />
              </div>
              <input
                type="text"
                value={tier4Label}
                onChange={(e) => setTier4Label(e.target.value)}
                placeholder="4 Collars"
                className="w-full h-9 px-3 rounded-lg bg-[#070514] border border-white/10 text-xs text-[#C6C5DE]"
              />
            </div>

            <div className="p-4 rounded-2xl bg-[#0A071E] border border-white/10 space-y-2">
              <label className="block text-xs font-semibold text-[#00E5FF]">
                Free Bonus Gift Rule
              </label>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={goodieMinQty}
                  onChange={(e) => setGoodieMinQty(e.target.value)}
                  title="Minimum collars for Free Goodie Bag"
                  className="h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white tabular-nums"
                />
                <input
                  type="text"
                  value={goodieTitle}
                  onChange={(e) => setGoodieTitle(e.target.value)}
                  placeholder="Gift name"
                  className="col-span-2 h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-white"
                />
              </div>
              <p className="text-[11px] text-[#7F7DA3]">
                Unlocked automatically at {goodieMinQty}+ collars
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-white/10">
            <div>
              <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                Shipping Protection (USD)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={shipProtPrice}
                onChange={(e) => setShipProtPrice(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                Protection Compare-at (USD)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={shipProtCompare}
                onChange={(e) => setShipProtCompare(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                Priority Processing (USD)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={priorityPrice}
                onChange={(e) => setPriorityPrice(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                Express Shipping Fee (USD)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={expressPrice}
                onChange={(e) => setExpressPrice(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white tabular-nums"
              />
            </div>
          </div>
        </form>
      )}

      {/* 3. FULL VARIANTS & INVENTORY STUDIO */}
      {section === 'variants' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {product.variants.map((orig) => {
              const v = variantDrafts[orig.id] || orig;
              const isSaving = savingVariantId === orig.id;
              return (
                <div
                  key={orig.id}
                  className="p-5 rounded-3xl bg-[#100C28] border border-white/10 space-y-4"
                >
                  <div className="flex items-start gap-3.5">
                    <img
                      src={v.imageUrl}
                      alt={v.name}
                      className="w-20 h-20 rounded-2xl object-cover border border-white/15 shrink-0 bg-black"
                    />
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={v.name}
                          onChange={(e) =>
                            setVariantDrafts((prev) => ({
                              ...prev,
                              [orig.id]: { ...v, name: e.target.value },
                            }))
                          }
                          placeholder="Variant name"
                          className="h-9 px-3 rounded-lg bg-[#070514] border border-white/12 text-sm font-semibold text-white"
                        />
                        <input
                          type="text"
                          value={v.sku}
                          onChange={(e) =>
                            setVariantDrafts((prev) => ({
                              ...prev,
                              [orig.id]: { ...v, sku: e.target.value },
                            }))
                          }
                          placeholder="SKU"
                          className="h-9 px-3 rounded-lg bg-[#070514] border border-white/12 text-xs text-[#C6C5DE] font-mono"
                        />
                      </div>
                      <input
                        type="text"
                        value={v.tagline}
                        onChange={(e) =>
                          setVariantDrafts((prev) => ({
                            ...prev,
                            [orig.id]: { ...v, tagline: e.target.value },
                          }))
                        }
                        placeholder="Short variant tagline"
                        className="w-full h-9 px-3 rounded-lg bg-[#070514] border border-white/12 text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-[#A4A2C2] mb-1">Accent Color</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={v.accentHex}
                          onChange={(e) =>
                            setVariantDrafts((prev) => ({
                              ...prev,
                              [orig.id]: { ...v, accentHex: e.target.value },
                            }))
                          }
                          className="w-9 h-9 rounded-lg bg-transparent cursor-pointer border border-white/15"
                        />
                        <input
                          type="text"
                          value={v.accentHex}
                          onChange={(e) =>
                            setVariantDrafts((prev) => ({
                              ...prev,
                              [orig.id]: { ...v, accentHex: e.target.value },
                            }))
                          }
                          className="w-full h-9 px-2.5 rounded-lg bg-[#070514] border border-white/12 text-xs text-white font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] text-[#A4A2C2] mb-1">Stock Qty</label>
                      <input
                        type="number"
                        min={0}
                        value={v.stockQty}
                        onChange={(e) =>
                          setVariantDrafts((prev) => ({
                            ...prev,
                            [orig.id]: { ...v, stockQty: Math.max(0, Number(e.target.value) || 0) },
                          }))
                        }
                        className="w-full h-9 px-3 rounded-lg bg-[#070514] border border-white/12 text-sm text-white tabular-nums"
                      />
                    </div>

                    <div className="col-span-2 sm:col-span-1 flex items-end gap-1.5">
                      <label className="flex-1 h-9 px-3 rounded-lg bg-white/8 hover:bg-white/14 border border-white/12 text-[11px] font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer">
                        <Upload className="w-3.5 h-3.5 text-[#00E5FF]" />
                        Photo
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            void handleUploadVariantImg(orig.id, 'imageUrl', e.target.files?.[0])
                          }
                        />
                      </label>
                      <label className="flex-1 h-9 px-3 rounded-lg bg-white/8 hover:bg-white/14 border border-white/12 text-[11px] font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer">
                        <Upload className="w-3.5 h-3.5 text-[#FF6B2B]" />
                        Swatch
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            void handleUploadVariantImg(orig.id, 'swatchUrl', e.target.files?.[0])
                          }
                        />
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-[#7F7DA3] mb-1">
                        Main Image URL
                      </label>
                      <input
                        type="text"
                        value={v.imageUrl}
                        onChange={(e) =>
                          setVariantDrafts((prev) => ({
                            ...prev,
                            [orig.id]: { ...v, imageUrl: e.target.value },
                          }))
                        }
                        className="w-full h-8 px-2.5 rounded-lg bg-[#070514] border border-white/10 text-[11px] text-[#D3D2E8]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[#7F7DA3] mb-1">
                        Swatch Thumbnail URL
                      </label>
                      <input
                        type="text"
                        value={v.swatchUrl}
                        onChange={(e) =>
                          setVariantDrafts((prev) => ({
                            ...prev,
                            [orig.id]: { ...v, swatchUrl: e.target.value },
                          }))
                        }
                        className="w-full h-8 px-2.5 rounded-lg bg-[#070514] border border-white/10 text-[11px] text-[#D3D2E8]"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/8">
                    <button
                      type="button"
                      disabled={product.variants.length <= 1}
                      onClick={() => void handleDeleteVariant(orig)}
                      className="h-9 px-3 rounded-xl bg-rose-500/12 hover:bg-rose-500/20 text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => void handleSaveVariant(orig.id)}
                      className="h-9 px-4 rounded-xl vovelle-cta text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {isSaving ? 'Saving...' : 'Save Variant'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Add New Variant Form */}
          <form
            onSubmit={handleCreateVariant}
            className="p-5 rounded-3xl bg-[#100C28] border border-[#00E5FF]/25 space-y-4"
          >
            <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#00E5FF]" /> Add New Product Variant / Edition
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <input
                type="text"
                required
                placeholder="Edition name (e.g. Violet Phoenix)"
                value={newVariant.name}
                onChange={(e) => setNewVariant((p) => ({ ...p, name: e.target.value }))}
                className="h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
              />
              <input
                type="text"
                placeholder="SKU (optional)"
                value={newVariant.sku}
                onChange={(e) => setNewVariant((p) => ({ ...p, sku: e.target.value }))}
                className="h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white font-mono"
              />
              <input
                type="text"
                placeholder="Tagline"
                value={newVariant.tagline}
                onChange={(e) => setNewVariant((p) => ({ ...p, tagline: e.target.value }))}
                className="h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
              />
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={newVariant.accentHex}
                  onChange={(e) => setNewVariant((p) => ({ ...p, accentHex: e.target.value }))}
                  className="w-10 h-10 rounded-xl bg-transparent border border-white/12 cursor-pointer"
                />
                <input
                  type="number"
                  min={0}
                  value={newVariant.stockQty}
                  onChange={(e) => setNewVariant((p) => ({ ...p, stockQty: e.target.value }))}
                  placeholder="Stock"
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white tabular-nums"
                />
              </div>
              <button
                type="submit"
                disabled={addingVariant}
                className="h-10 px-4 rounded-xl vovelle-cta text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {addingVariant ? 'Adding...' : 'Add Variant'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Image URL"
                value={newVariant.imageUrl}
                onChange={(e) => setNewVariant((p) => ({ ...p, imageUrl: e.target.value }))}
                className="h-9 px-3 rounded-xl bg-[#070514] border border-white/10 text-xs text-[#D3D2E8]"
              />
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Swatch URL"
                  value={newVariant.swatchUrl}
                  onChange={(e) => setNewVariant((p) => ({ ...p, swatchUrl: e.target.value }))}
                  className="flex-1 h-9 px-3 rounded-xl bg-[#070514] border border-white/10 text-xs text-[#D3D2E8]"
                />
                <label className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/16 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5 text-[#00E5FF]" /> Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const url = await fileToOptimizedDataUrl(file);
                        setNewVariant((p) => ({ ...p, imageUrl: url, swatchUrl: url }));
                        showToast('Image ready for new variant.', 'info');
                      } catch (err) {
                        showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* 4. STUDIO GALLERY MEDIA EDITOR */}
      {section === 'gallery' && (
        <div className="rounded-3xl p-5 sm:p-6 bg-[#100C28] border border-white/10 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <h2 className="font-display font-bold text-xl text-white">
                Product Buy-Box Photo Gallery
              </h2>
              <p className="text-xs text-[#A4A2C2] mt-0.5">
                Customize gallery slides, upload new images, or link each slide to a wing variant.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setGallery((prev) => [
                    ...prev,
                    {
                      id: `gal-${Date.now()}`,
                      src: '/images/products/gallery-1-red.png',
                      alt: 'Product gallery photo',
                      variantName: product.variants[0]?.name || 'Red Devil',
                    },
                  ])
                }
                className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/16 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Slide
              </button>
              <button
                type="button"
                disabled={savingGallery}
                onClick={() => void handleSaveGallery()}
                className="h-10 px-5 rounded-xl vovelle-cta text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {savingGallery ? 'Saving...' : 'Publish Gallery'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {gallery.map((item, idx) => (
              <div
                key={item.id}
                className="p-4 rounded-2xl bg-[#0A071E] border border-white/10 flex gap-3.5"
              >
                <img
                  src={item.src}
                  alt={item.alt}
                  className="w-20 h-20 rounded-xl object-cover border border-white/15 shrink-0 bg-black"
                />
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center gap-2">
                    <select
                      value={item.variantName}
                      onChange={(e) =>
                        setGallery((prev) =>
                          prev.map((g, i) =>
                            i === idx ? { ...g, variantName: e.target.value } : g
                          )
                        )
                      }
                      className="flex-1 h-8 px-2.5 rounded-lg bg-[#070514] border border-white/12 text-xs text-white"
                    >
                      {product.variants.map((v) => (
                        <option key={v.id} value={v.name} className="bg-[#070514]">
                          Linked: {v.name}
                        </option>
                      ))}
                    </select>
                    <label className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/16 text-[11px] font-semibold text-white inline-flex items-center gap-1 cursor-pointer">
                      <Upload className="w-3 h-3 text-[#00E5FF]" /> Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const url = await fileToOptimizedDataUrl(file);
                            setGallery((prev) =>
                              prev.map((g, i) => (i === idx ? { ...g, src: url } : g))
                            );
                          } catch (err) {
                            showToast(
                              err instanceof Error ? err.message : 'Upload failed.',
                              'error'
                            );
                          }
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      disabled={gallery.length <= 1}
                      onClick={() => setGallery((prev) => prev.filter((_, i) => i !== idx))}
                      className="h-8 w-8 rounded-lg bg-rose-500/15 text-rose-300 inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={item.src}
                    onChange={(e) =>
                      setGallery((prev) =>
                        prev.map((g, i) => (i === idx ? { ...g, src: e.target.value } : g))
                      )
                    }
                    placeholder="Image URL"
                    className="w-full h-8 px-2.5 rounded-lg bg-[#070514] border border-white/10 text-[11px] text-[#D3D2E8]"
                  />
                  <input
                    type="text"
                    value={item.alt}
                    onChange={(e) =>
                      setGallery((prev) =>
                        prev.map((g, i) => (i === idx ? { ...g, alt: e.target.value } : g))
                      )
                    }
                    placeholder="Image alt description"
                    className="w-full h-8 px-2.5 rounded-lg bg-[#070514] border border-white/10 text-[11px] text-[#A4A2C2]"
                  />
                </div>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-[#7F7DA3]">
            Current live single price: {formatMoneyExact(storefront.pricing.singleUnitCents)} · 2+
            bundle starts at {formatMoneyExact(storefront.pricing.tier2UnitCents)}/ea.
          </p>
        </div>
      )}
    </div>
  );
}
