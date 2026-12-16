'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Gift,
  Lock,
  Minus,
  Plus,
  Shield,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { formatMoney, formatMoneyExact } from '@/lib/pricing';
import { useStore } from './StoreProvider';

export function CartDrawer() {
  const {
    cart,
    cartLoading,
    cartOpen,
    setCartOpen,
    updateCartItemQty,
    removeCartItem,
    updateCartOptions,
    showToast,
    storefront,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  if (!cartOpen) return null;

  const items = cart?.items ?? [];
  const pricing = cart?.pricing;
  const pricingCfg = storefront.pricing;
  const totalCollars = pricing?.totalCollars ?? 0;
  const goodieUnlocked = totalCollars >= pricingCfg.freeGoodieBagMinQty;
  const missingForGoodie = Math.max(1, pricingCfg.freeGoodieBagMinQty - totalCollars);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setApplyingCoupon(true);
    const updated = await updateCartOptions({ couponCode: code });
    setApplyingCoupon(false);
    if (updated?.couponError) {
      showToast(updated.couponError, 'error');
    } else if (updated?.pricing.couponCode) {
      showToast(`Code ${updated.pricing.couponCode} applied!`, 'success');
      setCouponInput('');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
      className="fixed inset-0 z-[80] flex justify-end"
    >
      {/* Backdrop */}
      <div
        onClick={() => setCartOpen(false)}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
      />

      {/* Drawer Sheet */}
      <aside className="relative z-10 w-full max-w-[440px] h-full bg-[#0C0920] border-l border-white/12 flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#00E5FF]" />
            <h2 className="font-display font-bold text-lg text-white">
              Your Bag{' '}
              <span className="text-sm font-normal text-[#A4A2C2] tabular-nums">
                ({totalCollars})
              </span>
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close bag"
            onClick={() => setCartOpen(false)}
            className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-[#A4A2C2] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping + Free Goodie Bag Progress */}
        {items.length > 0 && (
          <div className="px-5 py-3 bg-[#140F34] border-b border-white/10 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="inline-flex items-center gap-1.5 text-[#00E5FF]">
                <Check className="w-3.5 h-3.5" /> FREE tracked shipping unlocked
              </span>
              <span className="text-[#FF8D57] tabular-nums">
                {pricing?.savingsPercent ?? 0}% bundle savings
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-white/90">
              <Gift
                className={`w-4 h-4 shrink-0 ${goodieUnlocked ? 'text-[#00E5FF]' : 'text-[#FF6B2B]'}`}
              />
              {goodieUnlocked ? (
                <span>
                  <strong className="text-[#00E5FF]">FREE {pricingCfg.freeGoodieBagTitle}</strong>{' '}
                  unlocked with your {totalCollars}-collar bundle!
                </span>
              ) : (
                <span>
                  Add <strong>{missingForGoodie} more collar{missingForGoodie > 1 ? 's' : ''}</strong>{' '}
                  to unlock a <strong className="text-[#FF8D57]">FREE Goodie Bag</strong> + drop to{' '}
                  {formatMoney(pricingCfg.tier2UnitCents)}/ea!
                </span>
              )}
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#00E5FF] to-[#FF6B2B] transition-all duration-300"
                style={{ width: goodieUnlocked ? '100%' : '50%' }}
              />
            </div>
          </div>
        )}

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
              <div className="w-16 h-16 rounded-2xl bg-white/6 border border-white/10 flex items-center justify-center mb-4">
                <Sparkles className="w-7 h-7 text-[#00E5FF]" />
              </div>
              <h3 className="font-display font-bold text-xl text-white">Your bag is empty</h3>
              <p className="text-sm text-[#A4A2C2] mt-2 max-w-xs">
                Pick one of four glowing wing designs — or mix 2+ collars to unlock bundle savings
                and a free goodie bag.
              </p>
              <Link
                href="/products/vovelle-projector-kit"
                onClick={() => setCartOpen(false)}
                className="mt-6 vovelle-cta px-6 py-3 rounded-xl font-semibold text-sm inline-flex items-center gap-2"
              >
                Pick your wings
              </Link>
            </div>
          ) : (
            <>
              {/* Line Items */}
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-3.5 p-3 rounded-2xl bg-[#130E30] border border-white/10"
                  >
                    <img
                      src={item.variantImage}
                      alt={item.variantName}
                      className="w-20 h-20 rounded-xl object-cover shrink-0 border border-white/10"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-sm text-white leading-snug">
                            {item.productTitle}
                          </p>
                          <div className="flex items-center gap-1.5 mt-1">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: item.accentHex }}
                            />
                            <span className="text-xs text-[#C6C5DE]">{item.variantName}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${item.variantName}`}
                          disabled={cartLoading}
                          onClick={() => void removeCartItem(item.id)}
                          className="p-1.5 rounded-lg text-[#A4A2C2] hover:text-rose-400 hover:bg-white/6 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-lg bg-[#0A071A] border border-white/12">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            disabled={cartLoading}
                            onClick={() => void updateCartItemQty(item.id, item.quantity - 1)}
                            className="w-8 h-8 inline-flex items-center justify-center text-[#C6C5DE] hover:text-white cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold tabular-nums text-white">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            disabled={cartLoading}
                            onClick={() => void updateCartItemQty(item.id, item.quantity + 1)}
                            className="w-8 h-8 inline-flex items-center justify-center text-[#C6C5DE] hover:text-white cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-right tabular-nums">
                          <span className="text-sm font-bold text-white">
                            {formatMoneyExact((pricing?.unitPriceCents ?? 4999) * item.quantity)}
                          </span>
                          <span className="block text-[11px] text-[#A4A2C2]">
                            {formatMoney(pricing?.unitPriceCents ?? 4999)}/ea
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Free Goodie Bag Bonus Row */}
                {goodieUnlocked && (
                  <div className="flex items-center gap-3 p-3 rounded-2xl bg-gradient-to-r from-[#00E5FF]/12 to-[#FF6B2B]/12 border border-[#00E5FF]/30">
                    <div className="w-11 h-11 rounded-xl bg-[#00E5FF]/15 flex items-center justify-center shrink-0">
                      <Gift className="w-5 h-5 text-[#00E5FF]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-white">
                        {pricingCfg.freeGoodieBagTitle}
                      </p>
                      <p className="text-xs text-[#C6C5DE]">
                        Included automatically with {pricingCfg.freeGoodieBagMinQty}+ collars
                      </p>
                    </div>
                    <span className="text-xs font-bold text-[#00E5FF] px-2 py-1 rounded-md bg-[#00E5FF]/15">
                      FREE
                    </span>
                  </div>
                )}
              </div>

              {/* Order Bumps inside Drawer */}
              <div className="space-y-2 pt-2 border-t border-white/10">
                <label className="flex items-start gap-3 p-3 rounded-xl bg-[#130E30]/90 border border-white/10 cursor-pointer hover:border-white/20">
                  <input
                    type="checkbox"
                    checked={cart?.shippingProtection ?? false}
                    onChange={(e) =>
                      void updateCartOptions({ shippingProtection: e.target.checked })
                    }
                    className="mt-1 accent-[#FF6B2B] w-4 h-4 rounded cursor-pointer"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white inline-flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5 text-[#00E5FF]" /> Shipping Protection
                      </span>
                      <span className="text-xs font-semibold text-white tabular-nums">
                        +{formatMoneyExact(pricingCfg.shippingProtectionCents)}{' '}
                        {pricingCfg.shippingProtectionCompareCents >
                          pricingCfg.shippingProtectionCents && (
                          <span className="line-through text-[#A4A2C2] font-normal">
                            {formatMoneyExact(pricingCfg.shippingProtectionCompareCents)}
                          </span>
                        )}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#A4A2C2] mt-0.5">
                      Instant replacement if lost, damaged, or stolen in transit.
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3 rounded-xl bg-[#130E30]/90 border border-white/10 cursor-pointer hover:border-white/20">
                  <input
                    type="checkbox"
                    checked={cart?.priorityProcessing ?? false}
                    onChange={(e) =>
                      void updateCartOptions({ priorityProcessing: e.target.checked })
                    }
                    className="mt-1 accent-[#FF6B2B] w-4 h-4 rounded cursor-pointer"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white inline-flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 text-[#FF6B2B]" /> Priority Processing
                      </span>
                      <span className="text-xs font-semibold text-white tabular-nums">
                        +{formatMoneyExact(pricingCfg.priorityProcessingCents)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#A4A2C2] mt-0.5">
                      Packed and shipped ahead of the standard fulfillment queue.
                    </p>
                  </div>
                </label>
              </div>

              {/* Promo Code Box */}
              <div className="pt-2 border-t border-white/10">
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-[#A4A2C2] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Promo code (try VOVELLE10)"
                      className="w-full h-10 pl-8 pr-3 rounded-xl bg-[#130E30] border border-white/12 text-xs text-white placeholder:text-[#7F7DA3] focus:outline-none focus:border-[#00E5FF]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={applyingCoupon || !couponInput.trim()}
                    className="h-10 px-4 rounded-xl bg-white/12 hover:bg-white/18 text-xs font-semibold text-white disabled:opacity-45 cursor-pointer"
                  >
                    Apply
                  </button>
                </form>

                {cart?.pricing.couponCode && (
                  <div className="mt-2 flex items-center justify-between text-xs px-3 py-1.5 rounded-lg bg-[#00E5FF]/10 border border-[#00E5FF]/25 text-[#00E5FF]">
                    <span>
                      Applied: <strong>{cart.pricing.couponCode}</strong> (-
                      {formatMoneyExact(cart.pricing.couponDiscountCents)})
                    </span>
                    <button
                      type="button"
                      onClick={() => void updateCartOptions({ couponCode: null })}
                      className="underline hover:text-white cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                )}
                {cart?.couponError && (
                  <p className="mt-1.5 text-xs text-rose-400">{cart.couponError}</p>
                )}
              </div>
            </>
          )}
        </div>

        {/* Sticky Footer Summary + Checkout CTA */}
        {items.length > 0 && pricing && (
          <div className="p-5 border-t border-white/12 bg-[#090619] space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#A4A2C2]">
                <span>Bundle subtotal ({pricing.totalCollars} collars)</span>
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
                  <span>Promo ({pricing.couponCode})</span>
                  <span className="tabular-nums">
                    -{formatMoneyExact(pricing.couponDiscountCents)}
                  </span>
                </div>
              )}
              {(pricing.shippingProtectionCents > 0 || pricing.priorityProcessingCents > 0) && (
                <div className="flex justify-between text-[#A4A2C2]">
                  <span>Protection & Priority add-ons</span>
                  <span className="text-white tabular-nums">
                    +{formatMoneyExact(
                      pricing.shippingProtectionCents + pricing.priorityProcessingCents
                    )}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#A4A2C2]">
                <span>Tracked shipping</span>
                <span className="text-emerald-400 font-semibold">FREE</span>
              </div>
            </div>

            <div className="pt-2 border-t border-white/10 flex items-baseline justify-between">
              <span className="text-sm font-semibold text-white">Estimated total</span>
              <span
                data-testid="cart-drawer-total"
                className="font-display font-bold text-xl text-white tabular-nums"
              >
                {formatMoneyExact(pricing.totalCents)}
              </span>
            </div>

            <Link
              href="/checkout"
              onClick={() => setCartOpen(false)}
              data-testid="cart-checkout-btn"
              className="w-full h-12 rounded-xl vovelle-cta font-semibold text-sm flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" />
              Checkout · {formatMoneyExact(pricing.totalCents)}
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
