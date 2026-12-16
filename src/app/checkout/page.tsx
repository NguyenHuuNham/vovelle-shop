'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  CreditCard,
  Gift,
  Lock,
  Shield,
  Tag,
  Truck,
  Zap,
} from 'lucide-react';
import { formatMoneyExact } from '@/lib/pricing';
import type { PaymentMethodId, PublicCheckoutPaymentConfig } from '@/lib/types';
import { useStore } from '@/components/StoreProvider';
import { PaymentInstructionPanel } from '@/components/PaymentInstructionPanel';

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, user, refreshCart, updateCartOptions, showToast, storefront } = useStore();
  const pricingCfg = storefront.pricing;

  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('United States');
  const [shippingMethod, setShippingMethod] = useState<'standard' | 'express'>('standard');
  const [paymentConfig, setPaymentConfig] = useState<PublicCheckoutPaymentConfig | null>(null);
  const [paymentLoading, setPaymentLoading] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('paypal_qr');
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentProofUrl, setPaymentProofUrl] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadPaymentMethods = async () => {
      setPaymentLoading(true);
      try {
        const res = await fetch('/api/checkout/payment-methods', { cache: 'no-store' });
        if (!res.ok) return;
        const json = (await res.json()) as { payment: PublicCheckoutPaymentConfig | null };
        if (active && json.payment) {
          setPaymentConfig(json.payment);
          setPaymentMethod(json.payment.defaultMethodId);
        }
      } finally {
        if (active) setPaymentLoading(false);
      }
    };
    if (cart && cart.items.length > 0) {
      void loadPaymentMethods();
    } else {
      setPaymentLoading(false);
    }
    return () => {
      active = false;
    };
  }, [cart?.items.length]);

  useEffect(() => {
    if (!user) return;
    setEmail((prev) => prev || user.email);
    setFullName((prev) => prev || user.fullName);
    setPhone((prev) => prev || user.phone);
    if (user.defaultAddress) {
      setLine1((prev) => prev || user.defaultAddress!.line1);
      setLine2((prev) => prev || user.defaultAddress!.line2 || '');
      setCity((prev) => prev || user.defaultAddress!.city);
      setStateCode((prev) => prev || user.defaultAddress!.state);
      setPostalCode((prev) => prev || user.defaultAddress!.postalCode);
      setCountry((prev) => prev || user.defaultAddress!.country);
    }
  }, [user]);

  const handleShippingChange = async (method: 'standard' | 'express') => {
    setShippingMethod(method);
    await refreshCart(method);
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const updated = await updateCartOptions({
      couponCode: couponInput.trim().toUpperCase(),
      shippingMethod,
    });
    if (updated?.couponError) {
      showToast(updated.couponError, 'error');
    } else if (updated?.pricing.couponCode) {
      showToast(`Applied ${updated.pricing.couponCode}!`, 'success');
      setCouponInput('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerEmail: email,
          customerName: fullName,
          customerPhone: phone,
          shippingAddress: {
            line1,
            line2,
            city,
            state: stateCode,
            postalCode,
            country,
          },
          shippingMethod,
          paymentMethod,
          paymentReference: paymentMethod !== 'card' ? paymentReference : undefined,
          paymentProofUrl: paymentMethod !== 'card' ? paymentProofUrl : undefined,
          cardNumber: paymentMethod === 'card' ? cardNumber : undefined,
        }),
      });
      const data = (await res.json()) as {
        order?: { orderNumber: string };
        error?: string;
      };
      if (!res.ok || !data.order) {
        setErrorMsg(data.error || 'Checkout failed.');
        showToast(data.error || 'Checkout failed.', 'error');
        return;
      }
      await refreshCart('standard');
      showToast(`Order ${data.order.orderNumber} confirmed!`, 'success');
      router.push(`/orders/${data.order.orderNumber}`);
    } finally {
      setSubmitting(false);
    }
  };

  const items = cart?.items ?? [];
  const pricing = cart?.pricing;

  if (cart && items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <h1 className="font-display font-bold text-3xl text-white">Your bag is empty</h1>
        <p className="text-[#A4A2C2]">
          Pick a VOVELLE GlowWing collar or bundle before heading to checkout.
        </p>
        <Link
          href="/products/vovelle-projector-kit"
          className="inline-flex items-center justify-center h-12 px-7 rounded-xl vovelle-cta font-semibold text-sm"
        >
          Pick your wings
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-14">
      <div className="mb-6 flex items-center justify-between gap-4">
        <Link
          href="/products/vovelle-projector-kit"
          className="inline-flex items-center gap-2 text-sm text-[#A4A2C2] hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" /> Back to store
        </Link>
        <span className="inline-flex items-center gap-1.5 text-xs text-[#00E5FF] font-medium">
          <Lock className="w-3.5 h-3.5" /> 256-bit Encrypted Checkout
        </span>
      </div>

      <h1 className="font-display font-bold text-3xl sm:text-4xl text-white mb-8">Checkout</h1>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Customer, Shipping & Payment */}
        <div className="lg:col-span-7 space-y-6">
          {errorMsg && (
            <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-sm text-rose-200">
              {errorMsg}
            </div>
          )}

          {/* 1. Contact */}
          <section className="p-5 sm:p-6 rounded-3xl bg-[#100C28] border border-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-white">Contact information</h2>
              {!user && (
                <Link href="/account" className="text-xs text-[#00E5FF] hover:underline">
                  Have an account? Log in
                </Link>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Email address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Full name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Mercer"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Phone (for tracking SMS)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (555) 234-5678"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
                />
              </div>
            </div>
          </section>

          {/* 2. Shipping Address */}
          <section className="p-5 sm:p-6 rounded-3xl bg-[#100C28] border border-white/10 space-y-4">
            <h2 className="font-display font-bold text-lg text-white">Shipping address</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Street address *
                </label>
                <input
                  type="text"
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="742 Evergreen Terrace"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Apartment, suite, etc. (optional)
                </label>
                <input
                  type="text"
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  placeholder="Apt 4B"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">City *</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="San Francisco"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  State / Province
                </label>
                <input
                  type="text"
                  value={stateCode}
                  onChange={(e) => setStateCode(e.target.value)}
                  placeholder="CA"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  ZIP / Postal code *
                </label>
                <input
                  type="text"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="94107"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Country *
                </label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
                >
                  {[
                    'United States',
                    'Canada',
                    'United Kingdom',
                    'Australia',
                    'Vietnam',
                    'Germany',
                    'France',
                    'Japan',
                  ].map((c) => (
                    <option key={c} value={c} className="bg-[#070514]">
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* 3. Shipping Method */}
          <section className="p-5 sm:p-6 rounded-3xl bg-[#100C28] border border-white/10 space-y-3">
            <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <Truck className="w-5 h-5 text-[#00E5FF]" /> Shipping method
            </h2>
            <div className="space-y-2.5">
              <label
                className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer ${
                  shippingMethod === 'standard'
                    ? 'bg-[#18133A] border-[#00E5FF]'
                    : 'bg-[#0A071A] border-white/10'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="shipping"
                    checked={shippingMethod === 'standard'}
                    onChange={() => void handleShippingChange('standard')}
                    className="accent-[#00E5FF]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-white">Standard Tracked Shipping</p>
                    <p className="text-xs text-[#A4A2C2]">Tracked delivery · Insured transit</p>
                  </div>
                </div>
                <span className="text-sm font-bold text-emerald-400">FREE</span>
              </label>

              <label
                className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer ${
                  shippingMethod === 'express'
                    ? 'bg-[#18133A] border-[#00E5FF]'
                    : 'bg-[#0A071A] border-white/10'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="shipping"
                    checked={shippingMethod === 'express'}
                    onChange={() => void handleShippingChange('express')}
                    className="accent-[#00E5FF]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-white">Express Insured Air</p>
                    <p className="text-xs text-[#A4A2C2]">4–7 business days · Expedited handoff</p>
                  </div>
                </div>
                <span className="text-sm font-bold text-white tabular-nums">
                  {formatMoneyExact(pricingCfg.expressShippingCents)}
                </span>
              </label>
            </div>
          </section>

          {/* 4. Payment */}
          <section className="p-5 sm:p-6 rounded-3xl bg-[#100C28] border border-white/10 space-y-4">
            <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-[#FF6B2B]" /> Payment
            </h2>
            <p className="text-xs text-[#A4A2C2]">
              {paymentConfig?.checkoutNotice ||
                'Select your preferred payment method below. All checkout sessions are encrypted.'}
            </p>

            {paymentLoading ? (
              <div className="p-4 rounded-2xl bg-[#0A071A] border border-white/10 text-xs text-[#A4A2C2]">
                Loading available payment methods...
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    paymentConfig?.paypal
                      ? {
                          id: 'paypal_qr' as PaymentMethodId,
                          label: paymentConfig.paypal.label,
                          subtitle: paymentConfig.paypal.subtitle,
                        }
                      : null,
                    paymentConfig?.bankTransfer
                      ? {
                          id: 'bank_transfer' as PaymentMethodId,
                          label: paymentConfig.bankTransfer.label,
                          subtitle: paymentConfig.bankTransfer.subtitle,
                        }
                      : null,
                    paymentConfig?.customQr
                      ? {
                          id: 'custom_qr' as PaymentMethodId,
                          label: paymentConfig.customQr.label,
                          subtitle: paymentConfig.customQr.subtitle,
                        }
                      : null,
                    paymentConfig?.card
                      ? {
                          id: 'card' as PaymentMethodId,
                          label: paymentConfig.card.label,
                          subtitle: paymentConfig.card.subtitle,
                        }
                      : null,
                  ]
                    .filter((x): x is { id: PaymentMethodId; label: string; subtitle: string } =>
                      Boolean(x)
                    )
                    .map((pm) => (
                      <button
                        key={pm.id}
                        type="button"
                        data-testid={`checkout-method-${pm.id}`}
                        onClick={() => setPaymentMethod(pm.id)}
                        className={`text-left p-3.5 rounded-2xl border transition-colors cursor-pointer ${
                          paymentMethod === pm.id
                            ? 'bg-[#18133A] border-[#00E5FF] text-white'
                            : 'bg-[#0A071A] border-white/10 text-[#A4A2C2] hover:text-white'
                        }`}
                      >
                        <p className="text-xs sm:text-sm font-bold text-white">{pm.label}</p>
                        {pm.subtitle && (
                          <p className="text-[11px] text-[#A4A2C2] mt-0.5 line-clamp-1">
                            {pm.subtitle}
                          </p>
                        )}
                      </button>
                    ))}
                </div>

                {paymentConfig && paymentMethod !== 'card' && (
                  <PaymentInstructionPanel
                    methodId={paymentMethod}
                    paymentConfig={paymentConfig}
                    amountCents={pricing?.totalCents ?? 0}
                    paymentReference={paymentReference}
                    onChangeReference={setPaymentReference}
                    paymentProofUrl={paymentProofUrl}
                    onChangeProofUrl={setPaymentProofUrl}
                    requireProof={paymentConfig.requirePaymentProof}
                    showToast={showToast}
                  />
                )}

                {paymentMethod === 'card' && (
                  <div className="space-y-3 pt-1">
                    {paymentConfig?.card?.note && (
                      <p className="text-xs text-[#A4A2C2]">{paymentConfig.card.note}</p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                          Card number
                        </label>
                        <input
                          type="text"
                          autoComplete="off"
                          value={cardNumber}
                          onChange={(e) => setCardNumber(e.target.value)}
                          placeholder="•••• •••• •••• ••••"
                          className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                          Expiration (MM/YY)
                        </label>
                        <input
                          type="text"
                          autoComplete="off"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          placeholder="MM/YY"
                          className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                          Security code
                        </label>
                        <input
                          type="password"
                          autoComplete="new-password"
                          value={cardCvc}
                          onChange={(e) => setCardCvc(e.target.value)}
                          placeholder="•••"
                          className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF] tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>

          <button
            type="submit"
            disabled={submitting || !pricing || pricing.totalCollars === 0}
            data-testid="checkout-submit-btn"
            className="w-full h-14 rounded-2xl vovelle-cta font-display font-bold text-base sm:text-lg flex items-center justify-center gap-2 cursor-pointer tabular-nums"
          >
            <Lock className="w-5 h-5" />
            {submitting
              ? 'Processing order...'
              : `Complete order · ${pricing ? formatMoneyExact(pricing.totalCents) : ''}`}
          </button>
        </div>

        {/* Right: Sticky Order Summary */}
        <aside className="lg:col-span-5 lg:sticky lg:top-28 rounded-3xl p-5 sm:p-6 bg-[#100C28] border border-white/12 space-y-5">
          <h2 className="font-display font-bold text-lg text-white">Order summary</h2>

          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="flex items-center gap-3.5">
                <div className="relative shrink-0">
                  <img
                    src={item.variantImage}
                    alt={item.variantName}
                    className="w-16 h-16 rounded-xl object-cover border border-white/12"
                  />
                  <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[#00E5FF] text-[#070514] text-[11px] font-bold flex items-center justify-center tabular-nums">
                    {item.quantity}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{item.productTitle}</p>
                  <p className="text-xs text-[#A4A2C2]">{item.variantName} Edition</p>
                </div>
                <span className="text-sm font-bold text-white tabular-nums">
                  {formatMoneyExact((pricing?.unitPriceCents ?? 4999) * item.quantity)}
                </span>
              </div>
            ))}

            {pricing?.freeGoodieBag && (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#00E5FF]/10 border border-[#00E5FF]/25">
                <Gift className="w-5 h-5 text-[#00E5FF] shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-white">
                    {pricingCfg.freeGoodieBagTitle}
                  </p>
                  <p className="text-[11px] text-[#A4A2C2]">Bonus gift unlocked</p>
                </div>
                <span className="text-xs font-bold text-[#00E5FF]">FREE</span>
              </div>
            )}
          </div>

          {/* Add-on Toggles */}
          <div className="space-y-2 pt-3 border-t border-white/10">
            <label className="flex items-center justify-between gap-2 text-xs text-[#D3D2E8] cursor-pointer">
              <span className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={cart?.shippingProtection ?? false}
                  onChange={(e) =>
                    void updateCartOptions({
                      shippingProtection: e.target.checked,
                      shippingMethod,
                    })
                  }
                  className="accent-[#FF6B2B]"
                />
                <Shield className="w-3.5 h-3.5 text-[#00E5FF]" /> Shipping Protection
              </span>
              <span className="tabular-nums font-semibold">
                +{formatMoneyExact(pricingCfg.shippingProtectionCents)}
              </span>
            </label>
            <label className="flex items-center justify-between gap-2 text-xs text-[#D3D2E8] cursor-pointer">
              <span className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={cart?.priorityProcessing ?? false}
                  onChange={(e) =>
                    void updateCartOptions({
                      priorityProcessing: e.target.checked,
                      shippingMethod,
                    })
                  }
                  className="accent-[#FF6B2B]"
                />
                <Zap className="w-3.5 h-3.5 text-[#FF6B2B]" /> Priority Processing
              </span>
              <span className="tabular-nums font-semibold">
                +{formatMoneyExact(pricingCfg.priorityProcessingCents)}
              </span>
            </label>
          </div>

          {/* Coupon Input */}
          <div className="pt-3 border-t border-white/10">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 text-[#A4A2C2] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Promo code (VOVELLE10)"
                  className="w-full h-10 pl-8 pr-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-white focus:outline-none focus:border-[#00E5FF]"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="h-10 px-4 rounded-xl bg-white/12 hover:bg-white/18 text-xs font-semibold text-white cursor-pointer"
              >
                Apply
              </button>
            </div>
            {cart?.pricing.couponCode && (
              <p className="mt-2 text-xs text-[#00E5FF] inline-flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> Code {cart.pricing.couponCode} active (-
                {formatMoneyExact(cart.pricing.couponDiscountCents)})
              </p>
            )}
          </div>

          {/* Totals */}
          {pricing && (
            <div className="pt-3 border-t border-white/10 space-y-2 text-sm">
              <div className="flex justify-between text-[#A4A2C2]">
                <span>Subtotal</span>
                <span className="text-white tabular-nums">
                  {formatMoneyExact(pricing.bundleSubtotalCents)}
                </span>
              </div>
              {pricing.bundleDiscountCents > 0 && (
                <div className="flex justify-between text-[#00E5FF]">
                  <span>Holiday bundle savings</span>
                  <span className="tabular-nums">
                    -{formatMoneyExact(pricing.bundleDiscountCents)}
                  </span>
                </div>
              )}
              {pricing.couponDiscountCents > 0 && (
                <div className="flex justify-between text-[#00E5FF]">
                  <span>Coupon ({pricing.couponCode})</span>
                  <span className="tabular-nums">
                    -{formatMoneyExact(pricing.couponDiscountCents)}
                  </span>
                </div>
              )}
              {pricing.shippingProtectionCents > 0 && (
                <div className="flex justify-between text-[#A4A2C2]">
                  <span>Shipping Protection</span>
                  <span className="text-white tabular-nums">
                    {formatMoneyExact(pricing.shippingProtectionCents)}
                  </span>
                </div>
              )}
              {pricing.priorityProcessingCents > 0 && (
                <div className="flex justify-between text-[#A4A2C2]">
                  <span>Priority Processing</span>
                  <span className="text-white tabular-nums">
                    {formatMoneyExact(pricing.priorityProcessingCents)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#A4A2C2]">
                <span>Shipping</span>
                <span className="text-emerald-400 font-semibold tabular-nums">
                  {pricing.shippingCents === 0 ? 'FREE' : formatMoneyExact(pricing.shippingCents)}
                </span>
              </div>

              <div className="pt-3 border-t border-white/10 flex items-baseline justify-between">
                <span className="font-display font-bold text-base text-white">Total</span>
                <span className="font-display font-bold text-2xl text-white tabular-nums">
                  {formatMoneyExact(pricing.totalCents)}
                </span>
              </div>
            </div>
          )}
        </aside>
      </form>
    </div>
  );
}
