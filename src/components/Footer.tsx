'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Mail } from 'lucide-react';
import { PAYMENT_METHODS_LIST } from '@/lib/content';
import { POLICY_LIST } from '@/lib/policies';
import { useStore } from './StoreProvider';

export function Footer() {
  const { showToast, storefront } = useStore();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [subscribedMsg, setSubscribedMsg] = useState<string | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast(data.error || 'Could not subscribe.', 'error');
      } else {
        setSubscribedMsg(data.message || 'Subscribed!');
        setEmail('');
        showToast(data.message || 'Welcome to VOVELLE!', 'success');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#05030F] border-t border-white/10 mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        {/* Top Row: Brand + Newsletter + Quick Navigation */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={storefront.brand.fullLogoUrl}
                alt={storefront.brand.name}
                className="w-16 h-16 rounded-2xl object-cover border border-white/15 shadow-lg"
              />
              <div>
                <p className="font-display font-bold text-xl tracking-[0.14em] text-white">
                  {storefront.brand.name}
                </p>
                <p className="text-xs text-[#A4A2C2] mt-1">{storefront.brand.footerTagline}</p>
              </div>
            </div>

            <div className="pt-2">
              <h2 className="font-display font-bold text-lg text-white">
                {storefront.brand.newsletterHeading}
              </h2>
              <p className="text-xs text-[#A4A2C2] mt-1">
                {storefront.brand.newsletterSubtext}{' '}
                <span
                  className="font-semibold"
                  style={{ color: storefront.theme.accentCyan }}
                >
                  {storefront.brand.newsletterPromoCode}
                </span>
                .
              </p>

              {subscribedMsg ? (
                <div className="mt-3.5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00E5FF]/10 border border-[#00E5FF]/30 text-xs text-[#00E5FF]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{subscribedMsg}</span>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="mt-3.5 flex gap-2 max-w-md">
                  <div className="relative flex-1">
                    <Mail className="w-4 h-4 text-[#7F7DA3] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email address"
                      aria-label="Email address"
                      className="w-full h-11 pl-10 pr-3 rounded-xl bg-[#100C28] border border-white/12 text-sm text-white placeholder:text-[#7F7DA3] focus:outline-none focus:border-[#00E5FF]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    aria-label="Subscribe"
                    className="h-11 px-4 rounded-xl vovelle-cta font-semibold text-sm inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <span>Join</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
            <div>
              <h3 className="text-sm font-semibold text-white mb-3">Shop</h3>
              <ul className="space-y-2.5 text-sm text-[#A4A2C2]">
                <li>
                  <Link href="/products/vovelle-projector-kit" className="hover:text-white">
                    GlowWing Projector Kit
                  </Link>
                </li>
                <li>
                  <Link
                    href="/products/vovelle-projector-kit?design=Red+Devil"
                    className="hover:text-white"
                  >
                    Red Devil Edition
                  </Link>
                </li>
                <li>
                  <Link
                    href="/products/vovelle-projector-kit?design=Blue+Angel"
                    className="hover:text-white"
                  >
                    Blue Angel Edition
                  </Link>
                </li>
                <li>
                  <Link
                    href="/products/vovelle-projector-kit?design=Pink+Angel"
                    className="hover:text-white"
                  >
                    Pink Angel Edition
                  </Link>
                </li>
                <li>
                  <Link
                    href="/products/vovelle-projector-kit?design=USA"
                    className="hover:text-white"
                  >
                    USA Edition
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white mb-3">Customer Care</h3>
              <ul className="space-y-2.5 text-sm text-[#A4A2C2]">
                <li>
                  <Link href="/track-order" className="hover:text-white">
                    Track Your Order
                  </Link>
                </li>
                <li>
                  <Link href="/account" className="hover:text-white">
                    My Account
                  </Link>
                </li>
                <li>
                  <Link href="/pages/contact" className="hover:text-white">
                    Contact Support
                  </Link>
                </li>
                <li>
                  <Link href="/products/vovelle-projector-kit#faq" className="hover:text-white">
                    FAQs
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h3 className="text-sm font-semibold text-white mb-3">Policies</h3>
              <ul className="space-y-2.5 text-sm text-[#A4A2C2]">
                {POLICY_LIST.map((p) => (
                  <li key={p.slug}>
                    <Link href={`/policies/${p.slug}`} className="hover:text-white">
                      {p.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Payment Methods + Copyright */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-5">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5">
            {PAYMENT_METHODS_LIST.map((pm) => (
              <span
                key={pm}
                className="px-2.5 py-1 rounded-md bg-white/6 border border-white/10 text-[11px] font-medium text-[#C6C5DE]"
              >
                {pm}
              </span>
            ))}
          </div>

          <p className="text-xs text-[#7F7DA3] text-center md:text-right">
            {storefront.brand.copyrightText}
          </p>
        </div>
      </div>
    </footer>
  );
}
