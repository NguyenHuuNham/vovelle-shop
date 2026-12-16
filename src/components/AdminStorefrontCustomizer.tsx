'use client';

import React, { useEffect, useState } from 'react';
import {
  Eye,
  HelpCircle,
  Layout,
  Megaphone,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import type { StorefrontConfig } from '@/lib/types';
import { THEME_PRESETS } from '@/lib/storefront-config';
import { fileToOptimizedDataUrl } from '@/lib/image-upload';

interface AdminStorefrontCustomizerProps {
  storefront: StorefrontConfig;
  onLivePreview: (next: StorefrontConfig) => void;
  onSaved: (next: StorefrontConfig) => Promise<void>;
  showToast: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

export function AdminStorefrontCustomizer({
  storefront,
  onLivePreview,
  onSaved,
  showToast,
}: AdminStorefrontCustomizerProps) {
  const [section, setSection] = useState<'brand' | 'banners' | 'sections' | 'faqs'>('brand');
  const [draft, setDraft] = useState<StorefrontConfig>(storefront);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    setDraft(storefront);
  }, [storefront]);

  const updateDraft = (updater: (prev: StorefrontConfig) => StorefrontConfig, preview = false) => {
    setDraft((prev) => {
      const next = updater(prev);
      if (preview) {
        onLivePreview(next);
      }
      return next;
    });
  };

  const handlePublish = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/storefront', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: draft }),
      });
      const json = (await res.json()) as { config?: StorefrontConfig; error?: string };
      if (!res.ok || !json.config) {
        showToast(json.error || 'Could not publish storefront settings.', 'error');
        return;
      }
      onLivePreview(json.config);
      showToast('Storefront theme, banners, and sections published live!', 'success');
      await onSaved(json.config);
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    setResetting(true);
    try {
      const res = await fetch('/api/admin/storefront', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reset: true }),
      });
      const json = (await res.json()) as { config?: StorefrontConfig; error?: string };
      if (!res.ok || !json.config) {
        showToast(json.error || 'Could not reset storefront.', 'error');
        return;
      }
      setDraft(json.config);
      onLivePreview(json.config);
      showToast('Restored default VOVELLE theme & storefront layout.', 'info');
      await onSaved(json.config);
    } finally {
      setResetting(false);
    }
  };

  const handleImageUpload = async (
    file: File | undefined,
    apply: (url: string) => void,
    maxDim = 960
  ) => {
    if (!file) return;
    try {
      const url = await fileToOptimizedDataUrl(file, maxDim);
      apply(url);
      showToast('Image uploaded to draft — click Publish Live to save.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    }
  };

  const subTabs = [
    { id: 'brand', label: 'Brand, Logos & Theme', icon: Palette },
    { id: 'banners', label: 'Banners, Hero & Trust Bar', icon: Megaphone },
    { id: 'sections', label: 'Spotlights & Comparison', icon: Layout },
    { id: 'faqs', label: 'FAQs & Section Visibility', icon: HelpCircle },
  ] as const;

  const colorFields: { key: keyof StorefrontConfig['theme']; label: string }[] = [
    { key: 'bgObsidian', label: 'Page Background' },
    { key: 'bgIndigo', label: 'Card Surface' },
    { key: 'bgElevated', label: 'Elevated Surface' },
    { key: 'accentCyan', label: 'Primary Accent' },
    { key: 'accentMagma', label: 'CTA Button Start' },
    { key: 'accentCrimson', label: 'CTA Button End' },
    { key: 'bannerEdgeHex', label: 'Banner Edge' },
    { key: 'bannerCenterHex', label: 'Banner Center' },
  ];

  const visibilityItems: { key: keyof StorefrontConfig['visibility']; label: string }[] = [
    { key: 'showAnnouncementBar', label: 'Top Announcement Banner' },
    { key: 'showTrustStrip', label: '5-Feature Trust Strip' },
    { key: 'showWingGrid', label: 'Wing Editions Showcase Grid' },
    { key: 'showReviews', label: 'Verified Customer Reviews' },
    { key: 'showStorySpotlight', label: 'Night Walk Story Spotlight' },
    { key: 'showDaylightSpotlight', label: 'Daylight Hardware Spotlight' },
    { key: 'showComparison', label: 'Comparison Matrix Table' },
    { key: 'showGiftSpotlight', label: 'Gift Spotlight Card' },
    { key: 'showFaq', label: 'FAQ Accordion' },
    { key: 'showFinalCta', label: 'Bottom Final CTA Banner' },
    { key: 'showLiveChat', label: 'Floating Live Support Chat Widget' },
  ];

  return (
    <div className="space-y-6" data-testid="admin-storefront-customizer">
      {/* Top Action Bar */}
      <div className="rounded-3xl p-4 sm:p-5 bg-[#100C28] border border-[#00E5FF]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-lg sm:text-xl text-white">
            Storefront, Banners &amp; App Theme Customizer
          </h2>
          <p className="text-xs text-[#A4A2C2] mt-0.5">
            Customize colors, logos, announcement banners, hero copy, spotlights, FAQs, and visible
            sections. Changes persist to the database for all visitors.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={resetting}
            onClick={() => void handleResetDefaults()}
            className="h-10 px-4 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-semibold text-[#D3D2E8] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {resetting ? 'Resetting...' : 'Reset Default'}
          </button>
          <button
            type="button"
            disabled={saving}
            data-testid="publish-storefront-btn"
            onClick={() => void handlePublish()}
            className="h-10 px-5 rounded-xl vovelle-cta text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Publishing...' : 'Publish Live'}
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        {subTabs.map((t) => {
          const Icon = t.icon;
          const active = section === t.id;
          return (
            <button
              key={t.id}
              type="button"
              data-testid={`customizer-subtab-${t.id}`}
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

      {/* 1. BRAND, LOGOS & THEME */}
      {section === 'brand' && (
        <div className="space-y-5">
          {/* Theme Presets + Live Mini Preview */}
          <div className="rounded-3xl p-5 sm:p-6 bg-[#100C28] border border-white/10 space-y-5">
            <div>
              <h3 className="font-display font-bold text-base text-white">
                One-Click Color Theme Presets
              </h3>
              <p className="text-xs text-[#A4A2C2] mt-0.5">
                Tap a preset to preview live immediately, then fine-tune individual colors below.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {THEME_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`theme-preset-${preset.id}`}
                  onClick={() =>
                    updateDraft((prev) => ({ ...prev, theme: { ...preset.theme } }), true)
                  }
                  className="text-left p-4 rounded-2xl bg-[#0A071E] border border-white/12 hover:border-[#00E5FF] transition-colors cursor-pointer space-y-2.5"
                >
                  <div className="flex items-center gap-1.5">
                    {[
                      preset.theme.bgObsidian,
                      preset.theme.bgIndigo,
                      preset.theme.accentCyan,
                      preset.theme.accentMagma,
                      preset.theme.bannerCenterHex,
                    ].map((hex, i) => (
                      <span
                        key={i}
                        className="w-5 h-5 rounded-full border border-white/20"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <p className="text-xs font-bold text-white">{preset.name}</p>
                  <p className="text-[11px] text-[#A4A2C2] leading-snug">{preset.description}</p>
                </button>
              ))}
            </div>

            {/* Individual Color Pickers */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-white/10">
              {colorFields.map((cf) => (
                <div
                  key={cf.key}
                  className="p-3 rounded-xl bg-[#0A071E] border border-white/10 space-y-1.5"
                >
                  <label className="block text-[11px] font-medium text-[#A4A2C2]">{cf.label}</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={draft.theme[cf.key]}
                      onChange={(e) =>
                        updateDraft(
                          (prev) => ({
                            ...prev,
                            theme: { ...prev.theme, [cf.key]: e.target.value },
                          }),
                          true
                        )
                      }
                      className="w-8 h-8 rounded-lg bg-transparent border border-white/15 cursor-pointer shrink-0"
                    />
                    <input
                      type="text"
                      value={draft.theme[cf.key]}
                      onChange={(e) =>
                        updateDraft(
                          (prev) => ({
                            ...prev,
                            theme: { ...prev.theme, [cf.key]: e.target.value },
                          }),
                          true
                        )
                      }
                      className="w-full h-8 px-2 rounded-lg bg-[#070514] border border-white/10 text-xs text-white font-mono"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Brand Identity & Logos & Footer */}
          <div className="rounded-3xl p-5 sm:p-6 bg-[#100C28] border border-white/10 space-y-5">
            <h3 className="font-display font-bold text-base text-white">
              Brand Identity, Logos &amp; Footer Copy
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Brand Name
                </label>
                <input
                  type="text"
                  data-testid="brand-name-input"
                  value={draft.brand.name}
                  onChange={(e) =>
                    updateDraft((p) => ({ ...p, brand: { ...p.brand, name: e.target.value } }))
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Header Subtitle Tag
                </label>
                <input
                  type="text"
                  value={draft.brand.seriesTag}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      brand: { ...p.brand, seriesTag: e.target.value },
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Support Email
                </label>
                <input
                  type="email"
                  value={draft.brand.supportEmail}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      brand: { ...p.brand, supportEmail: e.target.value },
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                />
              </div>
            </div>

            {/* Logo Uploaders */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-[#0A071E] border border-white/10 flex items-center gap-3.5">
                <img
                  src={draft.brand.emblemUrl}
                  alt="Emblem preview"
                  className="w-14 h-14 rounded-xl object-cover border border-white/15 shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">Header Logo Emblem</span>
                    <label className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/16 text-[11px] font-semibold text-white inline-flex items-center gap-1 cursor-pointer">
                      <Upload className="w-3 h-3 text-[#00E5FF]" /> Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          void handleImageUpload(
                            e.target.files?.[0],
                            (url) =>
                              updateDraft((p) => ({
                                ...p,
                                brand: { ...p.brand, emblemUrl: url },
                              })),
                            400
                          )
                        }
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={draft.brand.emblemUrl}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        brand: { ...p.brand, emblemUrl: e.target.value },
                      }))
                    }
                    className="w-full h-8 px-2.5 rounded-lg bg-[#070514] border border-white/10 text-[11px] text-[#D3D2E8]"
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#0A071E] border border-white/10 flex items-center gap-3.5">
                <img
                  src={draft.brand.fullLogoUrl}
                  alt="Footer logo preview"
                  className="w-14 h-14 rounded-xl object-cover border border-white/15 shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">Footer Brand Logo</span>
                    <label className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/16 text-[11px] font-semibold text-white inline-flex items-center gap-1 cursor-pointer">
                      <Upload className="w-3 h-3 text-[#00E5FF]" /> Upload
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          void handleImageUpload(
                            e.target.files?.[0],
                            (url) =>
                              updateDraft((p) => ({
                                ...p,
                                brand: { ...p.brand, fullLogoUrl: url },
                              })),
                            512
                          )
                        }
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={draft.brand.fullLogoUrl}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        brand: { ...p.brand, fullLogoUrl: e.target.value },
                      }))
                    }
                    className="w-full h-8 px-2.5 rounded-lg bg-[#070514] border border-white/10 text-[11px] text-[#D3D2E8]"
                  />
                </div>
              </div>
            </div>

            {/* Footer Copy */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-white/10">
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Footer Brand Tagline
                </label>
                <input
                  type="text"
                  value={draft.brand.footerTagline}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      brand: { ...p.brand, footerTagline: e.target.value },
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Newsletter Heading
                </label>
                <input
                  type="text"
                  value={draft.brand.newsletterHeading}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      brand: { ...p.brand, newsletterHeading: e.target.value },
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Featured Newsletter Promo Code
                </label>
                <input
                  type="text"
                  value={draft.brand.newsletterPromoCode}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      brand: { ...p.brand, newsletterPromoCode: e.target.value },
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white font-mono"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Copyright Line
                </label>
                <input
                  type="text"
                  value={draft.brand.copyrightText}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      brand: { ...p.brand, copyrightText: e.target.value },
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. ANNOUNCEMENT BANNERS, HERO & TRUST STRIP */}
      {section === 'banners' && (
        <div className="space-y-5">
          {/* Announcement Bar Slides */}
          <div className="rounded-3xl p-5 sm:p-6 bg-[#100C28] border border-white/10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-base text-white">
                  Top Announcement Banner Carousel
                </h3>
                <p className="text-xs text-[#A4A2C2]">
                  Add, edit, or delete rotating promo messages displayed across the top bar.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateDraft((p) => ({
                    ...p,
                    announcements: [
                      ...p.announcements,
                      {
                        id: `ann-${Date.now()}`,
                        text: 'Limited-time offer! Save up to 60% on multi-collar bundles.',
                        href: '/products/vovelle-projector-kit',
                      },
                    ],
                  }))
                }
                className="h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/16 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Banner Slide
              </button>
            </div>

            <div className="space-y-2.5">
              {draft.announcements.map((ann, idx) => (
                <div
                  key={ann.id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2.5 p-3 rounded-2xl bg-[#0A071E] border border-white/10 items-center"
                >
                  <input
                    type="text"
                    data-testid={`announcement-text-${idx}`}
                    value={ann.text}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        announcements: p.announcements.map((item, i) =>
                          i === idx ? { ...item, text: e.target.value } : item
                        ),
                      }))
                    }
                    placeholder="Banner message"
                    className="md:col-span-7 h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                  />
                  <input
                    type="text"
                    value={ann.href}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        announcements: p.announcements.map((item, i) =>
                          i === idx ? { ...item, href: e.target.value } : item
                        ),
                      }))
                    }
                    placeholder="Link URL (e.g. /products/vovelle-projector-kit)"
                    className="md:col-span-4 h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-[#C6C5DE]"
                  />
                  <button
                    type="button"
                    disabled={draft.announcements.length <= 1}
                    onClick={() =>
                      updateDraft((p) => ({
                        ...p,
                        announcements: p.announcements.filter((_, i) => i !== idx),
                      }))
                    }
                    className="md:col-span-1 h-10 rounded-xl bg-rose-500/15 text-rose-300 inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Hero Banner Section */}
          <div className="rounded-3xl p-5 sm:p-6 bg-[#100C28] border border-white/10 space-y-4">
            <h3 className="font-display font-bold text-base text-white">Homepage Hero Banner</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Hero Headline
                </label>
                <input
                  type="text"
                  data-testid="hero-headline-input"
                  value={draft.hero.headline}
                  onChange={(e) =>
                    updateDraft((p) => ({ ...p, hero: { ...p.hero, headline: e.target.value } }))
                  }
                  className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Hero Subheadline
                </label>
                <textarea
                  rows={2}
                  value={draft.hero.subheadline}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      hero: { ...p.hero, subheadline: e.target.value },
                    }))
                  }
                  className="w-full p-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Primary CTA Button Text
                </label>
                <input
                  type="text"
                  value={draft.hero.primaryCtaText}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      hero: { ...p.hero, primaryCtaText: e.target.value },
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Primary CTA Link
                </label>
                <input
                  type="text"
                  value={draft.hero.primaryCtaHref}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      hero: { ...p.hero, primaryCtaHref: e.target.value },
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Secondary CTA Button Text
                </label>
                <input
                  type="text"
                  value={draft.hero.secondaryCtaText}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      hero: { ...p.hero, secondaryCtaText: e.target.value },
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Hero Bundle Promo Line
                </label>
                <input
                  type="text"
                  value={draft.hero.promoLine}
                  onChange={(e) =>
                    updateDraft((p) => ({ ...p, hero: { ...p.hero, promoLine: e.target.value } }))
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                />
              </div>

              <div className="md:col-span-2 p-4 rounded-2xl bg-[#0A071E] border border-white/10 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-white">
                      Custom Hero Banner Photo Override (Optional)
                    </p>
                    <p className="text-[11px] text-[#7F7DA3]">
                      Leave blank to dynamically switch with the selected wing edition, or upload a
                      custom campaign hero banner.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {draft.hero.customBannerImageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            hero: { ...p.hero, customBannerImageUrl: '' },
                          }))
                        }
                        className="h-8 px-3 rounded-lg bg-rose-500/15 text-rose-300 text-xs font-semibold cursor-pointer"
                      >
                        Clear Override
                      </button>
                    )}
                    <label className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/16 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-[#00E5FF]" /> Upload Banner
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          void handleImageUpload(e.target.files?.[0], (url) =>
                            updateDraft((p) => ({
                              ...p,
                              hero: { ...p.hero, customBannerImageUrl: url },
                            }))
                          )
                        }
                      />
                    </label>
                  </div>
                </div>
                <input
                  type="text"
                  value={draft.hero.customBannerImageUrl}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      hero: { ...p.hero, customBannerImageUrl: e.target.value },
                    }))
                  }
                  placeholder="Optional custom hero image URL (leave blank for dynamic variant photo)"
                  className="w-full h-9 px-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-[#D3D2E8]"
                />
              </div>
            </div>
          </div>

          {/* 5-Feature Trust Strip */}
          <div className="rounded-3xl p-5 sm:p-6 bg-[#100C28] border border-white/10 space-y-4">
            <h3 className="font-display font-bold text-base text-white">
              Trust Strip Feature Badges
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {draft.trustFeatures.map((tf, idx) => (
                <input
                  key={tf.id}
                  type="text"
                  value={tf.label}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      trustFeatures: p.trustFeatures.map((item, i) =>
                        i === idx ? { ...item, label: e.target.value } : item
                      ),
                    }))
                  }
                  className="h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-white"
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. PAGE SECTIONS, SPOTLIGHTS & COMPARISON */}
      {section === 'sections' && (
        <div className="space-y-5">
          {/* Wing Grid Heading */}
          <div className="rounded-3xl p-5 sm:p-6 bg-[#100C28] border border-white/10 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                Editions Section Heading
              </label>
              <input
                type="text"
                value={draft.wingGrid.title}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    wingGrid: { ...p.wingGrid, title: e.target.value },
                  }))
                }
                className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                Editions Section Subtitle
              </label>
              <input
                type="text"
                value={draft.wingGrid.subtitle}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    wingGrid: { ...p.wingGrid, subtitle: e.target.value },
                  }))
                }
                className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
              />
            </div>
          </div>

          {/* Gift & Story & Daylight Spotlights */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Gift Spotlight */}
            <div className="rounded-3xl p-5 bg-[#100C28] border border-white/10 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-base text-white">Gift Spotlight Card</h3>
                <label className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/16 text-xs font-semibold text-white inline-flex items-center gap-1 cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#00E5FF]" /> Upload Image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      void handleImageUpload(e.target.files?.[0], (url) =>
                        updateDraft((p) => ({
                          ...p,
                          spotlights: { ...p.spotlights, giftImageUrl: url },
                        }))
                      )
                    }
                  />
                </label>
              </div>
              <input
                type="text"
                value={draft.spotlights.giftTitle}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    spotlights: { ...p.spotlights, giftTitle: e.target.value },
                  }))
                }
                placeholder="Gift heading"
                className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
              />
              <textarea
                rows={3}
                value={draft.spotlights.giftBody}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    spotlights: { ...p.spotlights, giftBody: e.target.value },
                  }))
                }
                className="w-full p-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-white"
              />
              <input
                type="text"
                value={draft.spotlights.giftHighlight}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    spotlights: { ...p.spotlights, giftHighlight: e.target.value },
                  }))
                }
                placeholder="Accent highlight line"
                className="w-full h-9 px-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-[#00E5FF]"
              />
              <input
                type="text"
                value={draft.spotlights.giftImageUrl}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    spotlights: { ...p.spotlights, giftImageUrl: e.target.value },
                  }))
                }
                placeholder="Gift photo URL"
                className="w-full h-9 px-3 rounded-xl bg-[#070514] border border-white/10 text-[11px] text-[#C6C5DE]"
              />
            </div>

            {/* Night Walk Story Spotlight */}
            <div className="rounded-3xl p-5 bg-[#100C28] border border-white/10 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-base text-white">
                  Night Walk Story Spotlight
                </h3>
                <label className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/16 text-xs font-semibold text-white inline-flex items-center gap-1 cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#00E5FF]" /> Upload Image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      void handleImageUpload(e.target.files?.[0], (url) =>
                        updateDraft((p) => ({
                          ...p,
                          spotlights: { ...p.spotlights, storyImageUrl: url },
                        }))
                      )
                    }
                  />
                </label>
              </div>
              <input
                type="text"
                value={draft.spotlights.storyTitle}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    spotlights: { ...p.spotlights, storyTitle: e.target.value },
                  }))
                }
                className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
              />
              <textarea
                rows={3}
                value={draft.spotlights.storyBody}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    spotlights: { ...p.spotlights, storyBody: e.target.value },
                  }))
                }
                className="w-full p-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-white"
              />
              <input
                type="text"
                value={draft.spotlights.storyHighlight}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    spotlights: { ...p.spotlights, storyHighlight: e.target.value },
                  }))
                }
                className="w-full h-9 px-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-[#00E5FF]"
              />
              <input
                type="text"
                value={draft.spotlights.storyImageUrl}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    spotlights: { ...p.spotlights, storyImageUrl: e.target.value },
                  }))
                }
                className="w-full h-9 px-3 rounded-xl bg-[#070514] border border-white/10 text-[11px] text-[#C6C5DE]"
              />
            </div>

            {/* Daylight Hardware Spotlight */}
            <div className="rounded-3xl p-5 bg-[#100C28] border border-white/10 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-base text-white">
                  Daylight Hardware Spotlight
                </h3>
                <label className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/16 text-xs font-semibold text-white inline-flex items-center gap-1 cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#00E5FF]" /> Upload Image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      void handleImageUpload(e.target.files?.[0], (url) =>
                        updateDraft((p) => ({
                          ...p,
                          spotlights: { ...p.spotlights, daylightImageUrl: url },
                        }))
                      )
                    }
                  />
                </label>
              </div>
              <input
                type="text"
                value={draft.spotlights.daylightTitle}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    spotlights: { ...p.spotlights, daylightTitle: e.target.value },
                  }))
                }
                className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
              />
              <textarea
                rows={3}
                value={draft.spotlights.daylightBody}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    spotlights: { ...p.spotlights, daylightBody: e.target.value },
                  }))
                }
                className="w-full p-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-white"
              />
              <input
                type="text"
                value={draft.spotlights.daylightPills.join(', ')}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    spotlights: {
                      ...p.spotlights,
                      daylightPills: e.target.value
                        .split(',')
                        .map((x) => x.trim())
                        .filter(Boolean),
                    },
                  }))
                }
                placeholder="Comma-separated feature pills"
                className="w-full h-9 px-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-white"
              />
              <input
                type="text"
                value={draft.spotlights.daylightImageUrl}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    spotlights: { ...p.spotlights, daylightImageUrl: e.target.value },
                  }))
                }
                className="w-full h-9 px-3 rounded-xl bg-[#070514] border border-white/10 text-[11px] text-[#C6C5DE]"
              />
            </div>

            {/* Final CTA Banner */}
            <div className="rounded-3xl p-5 bg-[#100C28] border border-white/10 space-y-3">
              <h3 className="font-display font-bold text-base text-white">Bottom Final CTA Banner</h3>
              <input
                type="text"
                value={draft.spotlights.finalCtaTitle}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    spotlights: { ...p.spotlights, finalCtaTitle: e.target.value },
                  }))
                }
                placeholder="Banner headline"
                className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
              />
              <input
                type="text"
                value={draft.spotlights.finalCtaSubtitle}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    spotlights: { ...p.spotlights, finalCtaSubtitle: e.target.value },
                  }))
                }
                placeholder="Banner subheadline"
                className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={draft.spotlights.finalCtaPrimaryText}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      spotlights: { ...p.spotlights, finalCtaPrimaryText: e.target.value },
                    }))
                  }
                  placeholder="Primary CTA label"
                  className="h-9 px-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-white"
                />
                <input
                  type="text"
                  value={draft.spotlights.finalCtaSecondaryText}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      spotlights: { ...p.spotlights, finalCtaSecondaryText: e.target.value },
                    }))
                  }
                  placeholder="Secondary CTA label"
                  className="h-9 px-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-white"
                />
              </div>
              <div className="pt-2 border-t border-white/8 grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={draft.spotlights.comparisonBrandCol}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      spotlights: { ...p.spotlights, comparisonBrandCol: e.target.value },
                    }))
                  }
                  placeholder="Comparison: Our column"
                  className="h-9 px-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-white"
                />
                <input
                  type="text"
                  value={draft.spotlights.comparisonOtherCol}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      spotlights: { ...p.spotlights, comparisonOtherCol: e.target.value },
                    }))
                  }
                  placeholder="Comparison: Other column"
                  className="h-9 px-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-white"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. FAQs & SECTION VISIBILITY */}
      {section === 'faqs' && (
        <div className="space-y-5">
          {/* Visibility Switches */}
          <div className="rounded-3xl p-5 sm:p-6 bg-[#100C28] border border-white/10 space-y-4">
            <h3 className="font-display font-bold text-base text-white flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#00E5FF]" /> Storefront Section Visibility
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {visibilityItems.map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#0A071E] border border-white/10 cursor-pointer hover:border-white/20"
                >
                  <span className="text-xs font-medium text-white">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={draft.visibility[item.key]}
                    onChange={(e) =>
                      updateDraft(
                        (p) => ({
                          ...p,
                          visibility: { ...p.visibility, [item.key]: e.target.checked },
                        }),
                        true
                      )
                    }
                    className="w-4 h-4 accent-[#00E5FF] cursor-pointer"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Home FAQs */}
          <div className="rounded-3xl p-5 sm:p-6 bg-[#100C28] border border-white/10 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-bold text-base text-white">
                Homepage FAQs ({draft.homeFaqs.length})
              </h3>
              <button
                type="button"
                onClick={() =>
                  updateDraft((p) => ({
                    ...p,
                    homeFaqs: [
                      ...p.homeFaqs,
                      { q: 'New question?', a: 'Enter your answer here.' },
                    ],
                  }))
                }
                className="h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/16 text-xs font-semibold text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add FAQ
              </button>
            </div>
            <div className="space-y-3">
              {draft.homeFaqs.map((faq, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl bg-[#0A071E] border border-white/10 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={faq.q}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          homeFaqs: p.homeFaqs.map((f, i) =>
                            i === idx ? { ...f, q: e.target.value } : f
                          ),
                        }))
                      }
                      className="flex-1 h-9 px-3 rounded-lg bg-[#070514] border border-white/12 text-xs font-semibold text-white"
                    />
                    <button
                      type="button"
                      disabled={draft.homeFaqs.length <= 1}
                      onClick={() =>
                        updateDraft((p) => ({
                          ...p,
                          homeFaqs: p.homeFaqs.filter((_, i) => i !== idx),
                        }))
                      }
                      className="h-9 w-9 rounded-lg bg-rose-500/15 text-rose-300 inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={faq.a}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        homeFaqs: p.homeFaqs.map((f, i) =>
                          i === idx ? { ...f, a: e.target.value } : f
                        ),
                      }))
                    }
                    className="w-full p-2.5 rounded-lg bg-[#070514] border border-white/10 text-xs text-[#C6C5DE]"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Product Page FAQs */}
          <div className="rounded-3xl p-5 sm:p-6 bg-[#100C28] border border-white/10 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-bold text-base text-white">
                Product Page FAQs ({draft.productFaqs.length})
              </h3>
              <button
                type="button"
                onClick={() =>
                  updateDraft((p) => ({
                    ...p,
                    productFaqs: [
                      ...p.productFaqs,
                      { q: 'New product question?', a: 'Enter your answer here.' },
                    ],
                  }))
                }
                className="h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/16 text-xs font-semibold text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add FAQ
              </button>
            </div>
            <div className="space-y-3">
              {draft.productFaqs.map((faq, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl bg-[#0A071E] border border-white/10 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={faq.q}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          productFaqs: p.productFaqs.map((f, i) =>
                            i === idx ? { ...f, q: e.target.value } : f
                          ),
                        }))
                      }
                      className="flex-1 h-9 px-3 rounded-lg bg-[#070514] border border-white/12 text-xs font-semibold text-white"
                    />
                    <button
                      type="button"
                      disabled={draft.productFaqs.length <= 1}
                      onClick={() =>
                        updateDraft((p) => ({
                          ...p,
                          productFaqs: p.productFaqs.filter((_, i) => i !== idx),
                        }))
                      }
                      className="h-9 w-9 rounded-lg bg-rose-500/15 text-rose-300 inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={faq.a}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        productFaqs: p.productFaqs.map((f, i) =>
                          i === idx ? { ...f, a: e.target.value } : f
                        ),
                      }))
                    }
                    className="w-full p-2.5 rounded-lg bg-[#070514] border border-white/10 text-xs text-[#C6C5DE]"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
