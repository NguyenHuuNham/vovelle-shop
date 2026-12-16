'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut, Package, ShieldCheck, User as UserIcon } from 'lucide-react';
import type { OrderRecord, UserPublic } from '@/lib/types';
import { formatMoneyExact } from '@/lib/pricing';
import { useStore } from '@/components/StoreProvider';

export default function AccountPage() {
  const router = useRouter();
  const { user, userLoaded, refreshUser, logout, showToast } = useStore();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orders, setOrders] = useState<OrderRecord[]>([]);

  const loadAccountOrders = useCallback(async () => {
    const res = await fetch('/api/auth/me', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as { orders: OrderRecord[] };
      setOrders(data.orders || []);
    }
  }, []);

  useEffect(() => {
    if (user) {
      void loadAccountOrders();
    } else {
      setOrders([]);
    }
  }, [user, loadAccountOrders]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login' ? { email, password } : { email, password, fullName, phone };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { user?: UserPublic; error?: string };
      if (!res.ok) {
        showToast(data.error || 'Authentication failed.', 'error');
        return;
      }
      await refreshUser();
      if (data.user?.role === 'admin') {
        showToast('Signed in.', 'success');
        router.push('/admin');
        return;
      }
      await loadAccountOrders();
      showToast(mode === 'login' ? 'Welcome back!' : 'Account created!', 'success');
    } finally {
      setSubmitting(false);
    }
  };

  if (!userLoaded) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center text-[#A4A2C2]">
        Loading account...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 sm:px-6 py-14 sm:py-20">
        <div className="rounded-3xl p-6 sm:p-8 bg-[#100C28] border border-white/12 space-y-6">
          <div className="text-center space-y-2">
            <img
              src="/images/brand/vovelle-emblem.png"
              alt="VOVELLE"
              className="w-14 h-14 rounded-2xl mx-auto border border-[#00E5FF]/35"
            />
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-white">
              {mode === 'login' ? 'Sign in to VOVELLE' : 'Create your account'}
            </h1>
            <p className="text-xs sm:text-sm text-[#A4A2C2]">
              Track GlowWing shipments, save addresses, and manage orders.
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#070514] border border-white/10">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`h-9 rounded-lg text-xs font-semibold cursor-pointer ${
                mode === 'login' ? 'bg-white/12 text-white' : 'text-[#A4A2C2]'
              }`}
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`h-9 rounded-lg text-xs font-semibold cursor-pointer ${
                mode === 'register' ? 'bg-white/12 text-white' : 'text-[#A4A2C2]'
              }`}
            >
              Sign up
            </button>
          </div>

          <form onSubmit={handleAuth} autoComplete="off" className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                    Full name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full name"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                    Phone (optional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (555) 000-0000"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">Email *</label>
              <input
                type="email"
                required
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                data-testid="account-email-input"
                className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">Password *</label>
              <input
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                data-testid="account-password-input"
                className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              data-testid="account-submit-btn"
              className="w-full h-12 rounded-xl vovelle-cta font-semibold text-sm cursor-pointer"
            >
              {submitting ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Create account'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      <div className="rounded-3xl p-6 sm:p-8 bg-[#100C28] border border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#00E5FF]/15 border border-[#00E5FF]/35 flex items-center justify-center">
            <UserIcon className="w-7 h-7 text-[#00E5FF]" />
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl text-white">{user.fullName}</h1>
            <p className="text-sm text-[#A4A2C2]">{user.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user.role === 'admin' && (
            <Link
              href="/admin"
              className="h-10 px-4 rounded-xl bg-[#00E5FF]/15 border border-[#00E5FF]/35 text-xs font-semibold text-[#00E5FF] inline-flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4" /> Operations Dashboard
            </Link>
          )}
          <button
            type="button"
            onClick={() => void logout()}
            className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/16 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>
      </div>

      {/* Order History */}
      <section className="space-y-4">
        <h2 className="font-display font-bold text-xl text-white flex items-center gap-2">
          <Package className="w-5 h-5 text-[#FF6B2B]" /> Your orders ({orders.length})
        </h2>

        {orders.length === 0 ? (
          <div className="rounded-3xl p-8 bg-[#100C28] border border-white/10 text-center space-y-3">
            <p className="text-[#A4A2C2]">You haven&apos;t placed any orders yet.</p>
            <Link
              href="/products/vovelle-projector-kit"
              className="inline-flex items-center justify-center h-11 px-6 rounded-xl vovelle-cta text-sm font-semibold"
            >
              Explore GlowWing Kits
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((ord) => (
              <div
                key={ord.id}
                className="rounded-3xl p-5 sm:p-6 bg-[#100C28] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-display font-bold text-base text-white tabular-nums">
                      {ord.orderNumber}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#00E5FF]/15 text-[#00E5FF] text-[11px] font-bold">
                      {ord.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#A4A2C2]">
                    {ord.items.map((i) => `${i.variantName} ×${i.quantity}`).join(', ')}
                    {ord.freeGoodieBag ? ' + Free Goodie Bag' : ''}
                  </p>
                  <p className="text-xs text-[#7F7DA3] tabular-nums">
                    {ord.carrier} · Tracking: {ord.trackingCode} · Total:{' '}
                    {formatMoneyExact(ord.totalCents)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/orders/${ord.orderNumber}`}
                    className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/16 text-xs font-semibold text-white inline-flex items-center"
                  >
                    Receipt
                  </Link>
                  <Link
                    href={`/track-order?order=${encodeURIComponent(ord.orderNumber)}`}
                    className="h-10 px-4 rounded-xl vovelle-cta text-xs font-semibold inline-flex items-center"
                  >
                    Track
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
