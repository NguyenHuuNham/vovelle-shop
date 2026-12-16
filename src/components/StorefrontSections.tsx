'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  BatteryCharging,
  Check,
  ChevronDown,
  Droplets,
  Gift,
  Minus,
  Plus,
  Sliders,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import type { ProductVariant, ReviewRecord, WingDesignName } from '@/lib/types';
import { useStore } from './StoreProvider';

export function TrustStrip() {
  const { storefront } = useStore();
  const icons = {
    sparkles: Sparkles,
    gift: Gift,
    sliders: Sliders,
    droplets: Droplets,
    battery: BatteryCharging,
  };

  return (
    <div className="border-y border-white/10 bg-[#0D0922]/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {storefront.trustFeatures.map((f) => {
            const Icon = icons[f.icon] || Sparkles;
            return (
              <div
                key={f.id}
                className="flex items-center justify-center sm:justify-start lg:justify-center gap-2 text-xs sm:text-sm font-medium text-[#D3D2E8]"
              >
                <Icon className="w-4 h-4 shrink-0" style={{ color: storefront.theme.accentCyan }} />
                <span>{f.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function WingDesignGrid({
  variants,
  selectedDesign,
  onPickDesign,
}: {
  variants: ProductVariant[];
  selectedDesign: WingDesignName;
  onPickDesign: (name: WingDesignName) => void;
}) {
  const { storefront } = useStore();
  return (
    <section id="designs" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 scroll-mt-24">
      <div className="max-w-2xl">
        <h2 className="font-display font-bold text-3xl sm:text-5xl text-white">
          {storefront.wingGrid.title}
        </h2>
        <p className="text-[#A4A2C2] text-base sm:text-lg mt-3">{storefront.wingGrid.subtitle}</p>
      </div>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {variants.map((v) => {
          const active = v.name === selectedDesign;
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => onPickDesign(v.name)}
              className={`group text-left rounded-3xl overflow-hidden bg-[#100C28] border transition-all duration-300 cursor-pointer flex flex-col ${
                active
                  ? 'border-[#00E5FF] -translate-y-1'
                  : 'border-white/10 hover:border-white/25 hover:-translate-y-0.5'
              }`}
              style={
                active ? { boxShadow: `0 18px 50px -15px ${v.glowRgba}` } : undefined
              }
            >
              <div className="aspect-square w-full overflow-hidden bg-black relative">
                <img
                  src={v.imageUrl}
                  alt={`${v.name} wings projected on the ground`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                {active && (
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#070514]/85 border border-[#00E5FF]/50 text-[11px] font-semibold text-[#00E5FF]">
                    Selected
                  </span>
                )}
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <h3 className="font-display font-bold text-xl text-white">{v.name}</h3>
                  <p className="text-sm text-[#A4A2C2] mt-1.5 leading-relaxed">{v.tagline}</p>
                </div>

                <div className="pt-3 border-t border-white/8 flex items-center justify-between text-xs font-semibold">
                  <span className="inline-flex items-center gap-2 text-white">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{
                        backgroundColor: v.accentHex,
                        boxShadow: `0 0 8px ${v.accentHex}`,
                      }}
                    />
                    Choose this one
                  </span>
                  <span className="text-[#00E5FF] group-hover:translate-x-0.5 transition-transform">
                    Select
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function ReviewsSection({
  initialReviews,
  variants,
  ratingAvg = 4.9,
  happyOwnersCount = 14274,
}: {
  initialReviews: ReviewRecord[];
  variants: ProductVariant[];
  ratingAvg?: number;
  happyOwnersCount?: number;
}) {
  const { showToast } = useStore();
  const [reviews, setReviews] = useState<ReviewRecord[]>(initialReviews);
  const [formOpen, setFormOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [dogBreed, setDogBreed] = useState('');
  const [variantName, setVariantName] = useState<string>(variants[0]?.name || 'Red Devil');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ authorName, dogBreed, variantName, rating, title, body }),
      });
      const data = (await res.json()) as { review?: ReviewRecord; error?: string };
      if (!res.ok || !data.review) {
        showToast(data.error || 'Could not post review.', 'error');
      } else {
        setReviews((prev) => [data.review!, ...prev]);
        setAuthorName('');
        setDogBreed('');
        setTitle('');
        setBody('');
        setFormOpen(false);
        showToast('Thanks! Your verified review is now live.', 'success');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="reviews" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-3xl sm:text-5xl text-white">
            People stop. Then they ask where you got it.
          </h2>
          <p className="text-[#A4A2C2] text-sm sm:text-base mt-2.5">
            {ratingAvg.toFixed(1)} average rating from {happyOwnersCount.toLocaleString('en-US')}+
            night walks around the world.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFormOpen((v) => !v)}
          className="self-start sm:self-auto h-11 px-5 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-sm font-semibold text-white transition-colors cursor-pointer shrink-0"
        >
          {formOpen ? 'Close form' : 'Write a review'}
        </button>
      </div>

      {/* Live Review Submission Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="mt-6 p-5 sm:p-6 rounded-3xl bg-[#100C28] border border-[#00E5FF]/30 grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <div>
            <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">Your name *</label>
            <input
              type="text"
              required
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="e.g. Jordan R."
              className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">Dog breed</label>
            <input
              type="text"
              value={dogBreed}
              onChange={(e) => setDogBreed(e.target.value)}
              placeholder="e.g. Golden Retriever"
              className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">Wing edition</label>
            <select
              value={variantName}
              onChange={(e) => setVariantName(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
            >
              {variants.map((v) => (
                <option key={v.id} value={v.name} className="bg-[#070514]">
                  {v.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">Rating</label>
            <div className="flex items-center gap-1.5 h-11">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-1 cursor-pointer"
                  aria-label={`Rate ${star} stars`}
                >
                  <Star
                    className={`w-6 h-6 ${
                      star <= rating ? 'text-amber-400 fill-amber-400' : 'text-white/20'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">Headline *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Summarize your dog's night walk reaction"
              className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">Your review *</label>
            <textarea
              required
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="How bright were the wings on your street?"
              className="w-full p-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="h-11 px-6 rounded-xl vovelle-cta text-sm font-semibold cursor-pointer"
            >
              {submitting ? 'Publishing...' : 'Publish review'}
            </button>
          </div>
        </form>
      )}

      {/* Review Masonry/Grid */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {reviews.map((rev) => (
          <article
            key={rev.id}
            className="rounded-3xl p-6 bg-[#100C28]/90 border border-white/10 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-0.5 text-amber-400">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-amber-400" />
                  ))}
                </div>
                <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-white/8 text-[#C6C5DE]">
                  {rev.variantName}
                </span>
              </div>
              <h3 className="font-display font-bold text-lg text-white leading-snug">
                {rev.title}
              </h3>
              <p className="text-sm text-[#B7B5D4] mt-2.5 leading-relaxed">{rev.body}</p>
            </div>

            <div className="pt-3 border-t border-white/8 flex items-center justify-between text-xs text-[#8D8BB0]">
              <span className="font-semibold text-white/90">
                {rev.authorName} · {rev.dogBreed}
              </span>
              {rev.verifiedPurchase && (
                <span className="text-[#00E5FF] inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Verified
                </span>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function ComparisonMatrix() {
  const { storefront } = useStore();
  const s = storefront.spotlights;
  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
      <div className="max-w-2xl">
        <h2 className="font-display font-bold text-3xl sm:text-5xl text-white leading-tight">
          {s.comparisonTitle}
        </h2>
      </div>

      <div className="mt-8 rounded-3xl overflow-hidden border border-white/12 bg-[#100C28]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[540px]">
            <thead>
              <tr className="border-b border-white/10">
                <th className="py-4 px-5 text-sm font-semibold text-[#A4A2C2] w-[46%]">Feature</th>
                <th className="py-4 px-5 text-sm font-display font-bold text-white text-center bg-gradient-to-b from-[#FF6B2B]/25 to-[#FF6B2B]/10 w-[27%]">
                  {s.comparisonBrandCol}
                </th>
                <th className="py-4 px-5 text-sm font-semibold text-[#A4A2C2] text-center w-[27%]">
                  {s.comparisonOtherCol}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8 text-sm">
              {s.comparisonRows.map((row) => (
                <tr key={row.feature}>
                  <td className="py-4 px-5 font-medium text-white/90">{row.feature}</td>
                  <td className="py-4 px-5 text-center bg-[#FF6B2B]/[0.06]">
                    {row.vovelle === true ? (
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#00E5FF]/18 text-[#00E5FF]">
                        <Check className="w-4 h-4" />
                      </span>
                    ) : row.vovelle === false ? (
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-white/5 text-white/30">
                        <X className="w-4 h-4" />
                      </span>
                    ) : (
                      <span className="text-xs sm:text-sm text-[#00E5FF] font-semibold">
                        {row.vovelle}
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-5 text-center text-[#A4A2C2]">
                    {row.regular === true ? (
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-white/8 text-white/70">
                        <Check className="w-4 h-4" />
                      </span>
                    ) : row.regular === false ? (
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-white/5 text-white/30">
                        <X className="w-4 h-4" />
                      </span>
                    ) : (
                      <span className="text-xs sm:text-sm text-[#8D8BB0]">{row.regular}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-7">
        <a
          href="#buy"
          className="inline-flex items-center justify-center h-12 px-7 rounded-xl vovelle-cta font-semibold text-sm"
        >
          {storefront.hero.primaryCtaText}
        </a>
      </div>
    </section>
  );
}

export function GiftSpotlight() {
  const { storefront } = useStore();
  const s = storefront.spotlights;
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
      <div className="rounded-[2rem] p-6 sm:p-10 lg:p-12 bg-gradient-to-br from-[#130E32] via-[#100C28] to-[#0C0820] border border-white/12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-5 order-2 lg:order-1">
          <h2 className="font-display font-bold text-3xl sm:text-5xl text-white leading-tight">
            {s.giftTitle}
          </h2>
          <p className="text-[#C6C5DE] text-base sm:text-lg leading-relaxed">{s.giftBody}</p>
          <p
            className="text-sm sm:text-base font-medium"
            style={{ color: storefront.theme.accentCyan }}
          >
            {s.giftHighlight}
          </p>
          <div className="pt-2">
            <a
              href="#buy"
              className="inline-flex items-center justify-center h-12 px-7 rounded-xl vovelle-cta font-semibold text-sm"
            >
              {s.giftCtaText}
            </a>
          </div>
        </div>

        <div className="lg:col-span-6 order-1 lg:order-2">
          <div className="aspect-square max-w-lg mx-auto rounded-3xl overflow-hidden border border-white/15 shadow-[0_25px_70px_-15px_rgba(255,56,184,0.35)]">
            <img
              src={s.giftImageUrl}
              alt={s.giftTitle}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export function FaqAccordion({ items }: { items: { q: string; a: string }[] }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 py-14 sm:py-20 scroll-mt-24">
      <h2 className="font-display font-bold text-3xl sm:text-5xl text-white">
        Questions before you buy.
      </h2>

      <div className="mt-8 divide-y divide-white/10 border-y border-white/10">
        {items.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={item.q}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer group"
              >
                <span className="font-display font-semibold text-base sm:text-lg text-white group-hover:text-[#00E5FF] transition-colors">
                  {item.q}
                </span>
                <span className="w-8 h-8 rounded-full bg-white/6 flex items-center justify-center shrink-0 text-[#00E5FF]">
                  {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                </span>
              </button>
              {isOpen && (
                <p className="pb-5 pr-8 text-sm sm:text-base text-[#B7B5D4] leading-relaxed">
                  {item.a}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function FinalCtaBanner() {
  const { storefront } = useStore();
  const s = storefront.spotlights;
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
      <div className="relative overflow-hidden rounded-[2rem] px-6 py-14 sm:py-20 text-center bg-gradient-to-br from-[#1A0E46] via-[#2B104E] to-[#130A2E] border border-white/15">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#00E5FF]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-[#FF6B2B]/25 blur-3xl"
        />

        <div className="relative z-10 max-w-xl mx-auto space-y-5">
          <img
            src={storefront.brand.emblemUrl}
            alt={`${storefront.brand.name} emblem`}
            className="w-20 h-20 rounded-2xl mx-auto object-cover border border-[#00E5FF]/40 shadow-[0_0_35px_rgba(0,229,255,0.3)]"
          />
          <h2 className="font-display font-bold text-4xl sm:text-6xl text-white leading-none">
            {s.finalCtaTitle}
          </h2>
          <p className="text-base sm:text-lg text-[#D3D2E8]">{s.finalCtaSubtitle}</p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/products/vovelle-projector-kit#buy"
              className="h-12 px-8 rounded-xl vovelle-cta font-semibold text-sm inline-flex items-center justify-center"
            >
              {s.finalCtaPrimaryText}
            </Link>
            <Link
              href="/track-order"
              className="h-12 px-6 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-sm font-semibold text-white inline-flex items-center justify-center"
            >
              {s.finalCtaSecondaryText}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function StoryWalkSpotlight() {
  const { storefront } = useStore();
  const s = storefront.spotlights;
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6">
          <div className="aspect-square max-w-lg mx-auto rounded-3xl overflow-hidden border border-white/12 shadow-[0_25px_70px_-15px_rgba(0,229,255,0.3)]">
            <img
              src={s.storyImageUrl}
              alt={s.storyTitle}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
        <div className="lg:col-span-6 space-y-5">
          <h2 className="font-display font-bold text-3xl sm:text-5xl text-white leading-tight">
            {s.storyTitle}
          </h2>
          <p className="text-[#C6C5DE] text-base sm:text-lg leading-relaxed">{s.storyBody}</p>
          <p
            className="text-base font-medium"
            style={{ color: storefront.theme.accentCyan }}
          >
            {s.storyHighlight}
          </p>
          <div className="pt-2">
            <a
              href="#buy"
              className="inline-flex items-center justify-center h-12 px-7 rounded-xl vovelle-cta font-semibold text-sm"
            >
              {s.storyCtaText}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export function DaylightHardwareSpotlight() {
  const { storefront } = useStore();
  const s = storefront.spotlights;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-5 order-2 lg:order-1">
          <h2 className="font-display font-bold text-3xl sm:text-5xl text-white leading-tight">
            {s.daylightTitle}
          </h2>
          <p className="text-[#C6C5DE] text-base sm:text-lg leading-relaxed">{s.daylightBody}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            {s.daylightPills.map((pill) => (
              <span
                key={pill}
                className="px-3.5 py-1.5 rounded-full bg-[#130E30] border border-white/12 text-xs sm:text-sm font-medium text-[#E5E4F5]"
              >
                {pill}
              </span>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 order-1 lg:order-2">
          <div className="aspect-[4/3] max-w-xl mx-auto rounded-3xl overflow-hidden bg-[#0E0A22] border border-white/12 shadow-2xl">
            <img
              src={s.daylightImageUrl}
              alt={s.daylightTitle}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export function ChevronHint() {
  return <ChevronDown className="w-4 h-4" />;
}
