'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Gift, PackageSearch, Search, Truck } from 'lucide-react';
import type { OrderRecord } from '@/lib/types';
import { formatMoneyExact } from '@/lib/pricing';

function TrackOrderInner() {
  const searchParams = useSearchParams();
  const initialOrder = searchParams.get('order') || '';

  const [orderNumber, setOrderNumber] = useState(initialOrder);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<OrderRecord | null>(null);

  const performLookup = useCallback(async (num: string, mail: string) => {
    if (!num.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ orderNumber: num.trim() });
      if (mail.trim()) qs.set('email', mail.trim());
      const res = await fetch(`/api/orders/track?${qs.toString()}`, { cache: 'no-store' });
      const data = (await res.json()) as { order?: OrderRecord; error?: string };
      if (!res.ok || !data.order) {
        setOrder(null);
        setError(data.error || 'Order not found.');
      } else {
        setOrder(data.order);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialOrder) {
      void performLookup(initialOrder, '');
    }
  }, [initialOrder, performLookup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(orderNumber, email);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      <div className="max-w-2xl">
        <h1 className="font-display font-bold text-3xl sm:text-5xl text-white">
          Track your order.
        </h1>
        <p className="text-[#A4A2C2] mt-2.5 text-base">
          Enter your VOVELLE order number to inspect live fulfillment milestones and carrier updates.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-5 sm:p-6 rounded-3xl bg-[#100C28] border border-white/12 grid grid-cols-1 sm:grid-cols-12 gap-3"
      >
        <div className="sm:col-span-5">
          <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">Order Number *</label>
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="VVL-2026-88421"
            className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF] tabular-nums"
          />
        </div>
        <div className="sm:col-span-4">
          <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
            Email (optional)
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
          />
        </div>
        <div className="sm:col-span-3 flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl vovelle-cta font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            {loading ? 'Searching...' : 'Track'}
          </button>
        </div>
      </form>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/35 text-sm text-rose-200 flex items-center gap-2.5">
          <PackageSearch className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {order && (
        <div className="rounded-3xl p-6 sm:p-8 bg-[#100C28] border border-white/12 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-white/10">
            <div>
              <p className="text-xs text-[#A4A2C2]">Order {order.orderNumber}</p>
              <h2 className="font-display font-bold text-2xl text-white mt-0.5 tabular-nums">
                Tracking: {order.trackingCode}
              </h2>
              <p className="text-xs text-[#00E5FF] mt-1 font-medium">
                Carrier: {order.carrier}
              </p>
              <p className="text-xs text-[#A4A2C2] mt-0.5">
                Destination: {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
                {order.shippingAddress.country}
              </p>
            </div>
            <span className="px-3.5 py-1.5 rounded-full bg-[#00E5FF]/15 border border-[#00E5FF]/35 text-xs font-bold text-[#00E5FF]">
              {order.status}
            </span>
          </div>

          {/* Timeline */}
          <div className="space-y-5">
            {order.timeline.map((step, i) => (
              <div key={i} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <span
                    className={`w-4 h-4 rounded-full mt-1 ${
                      step.completed
                        ? 'bg-[#00E5FF] shadow-[0_0_12px_rgba(0,229,255,0.75)]'
                        : 'bg-white/15 border border-white/25'
                    }`}
                  />
                  {i < order.timeline.length - 1 && (
                    <span
                      className={`w-0.5 flex-1 my-1 ${
                        step.completed ? 'bg-[#00E5FF]/50' : 'bg-white/10'
                      }`}
                    />
                  )}
                </div>
                <div className="pb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-white">{step.label}</p>
                    <span className="text-xs text-[#8D8BB0] tabular-nums">{step.timestamp}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#A4A2C2] mt-0.5">{step.note}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Contents */}
          <div className="pt-5 border-t border-white/10">
            <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#FF6B2B]" /> Package contents ({formatMoneyExact(order.totalCents)})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 p-3 rounded-2xl bg-[#0B0820] border border-white/8"
                >
                  <img
                    src={item.variantImage}
                    alt={item.variantName}
                    className="w-12 h-12 rounded-lg object-cover"
                  />
                  <div>
                    <p className="text-sm font-semibold text-white">{item.variantName}</p>
                    <p className="text-xs text-[#A4A2C2]">Qty {item.quantity}</p>
                  </div>
                </div>
              ))}
              {order.freeGoodieBag && (
                <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#00E5FF]/10 border border-[#00E5FF]/25">
                  <Gift className="w-5 h-5 text-[#00E5FF]" />
                  <div>
                    <p className="text-sm font-semibold text-white">Free Goodie Bag</p>
                    <p className="text-xs text-[#A4A2C2]">Included bonus gift</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="max-w-4xl mx-auto px-4 py-20 text-[#A4A2C2]">Loading tracker...</div>}>
      <TrackOrderInner />
    </Suspense>
  );
}
