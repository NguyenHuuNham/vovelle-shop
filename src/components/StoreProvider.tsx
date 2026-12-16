'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { CartView, StorefrontConfig, UserPublic } from '@/lib/types';
import { DEFAULT_STOREFRONT_CONFIG } from '@/lib/storefront-config';

interface ToastItem {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  cart: CartView | null;
  cartLoading: boolean;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  user: UserPublic | null;
  userLoaded: boolean;
  storefront: StorefrontConfig;
  setStorefrontConfig: (next: StorefrontConfig) => void;
  refreshStorefront: () => Promise<void>;
  refreshCart: (shippingMethod?: 'standard' | 'express') => Promise<void>;
  refreshUser: () => Promise<void>;
  addBundleToCart: (params: {
    items: { variantId?: number; variantName?: string; quantity: number }[];
    shippingProtection?: boolean;
    priorityProcessing?: boolean;
    replaceCart?: boolean;
  }) => Promise<boolean>;
  updateCartItemQty: (itemId: number, quantity: number) => Promise<void>;
  removeCartItem: (itemId: number) => Promise<void>;
  updateCartOptions: (opts: {
    shippingProtection?: boolean;
    priorityProcessing?: boolean;
    couponCode?: string | null;
    shippingMethod?: 'standard' | 'express';
  }) => Promise<CartView | null>;
  logout: () => Promise<void>;
  showToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({
  children,
  initialStorefront,
}: {
  children: React.ReactNode;
  initialStorefront?: StorefrontConfig;
}) {
  const [cart, setCart] = useState<CartView | null>(null);
  const [cartLoading, setCartLoading] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [user, setUser] = useState<UserPublic | null>(null);
  const [userLoaded, setUserLoaded] = useState(false);
  const [storefront, setStorefront] = useState<StorefrontConfig>(
    initialStorefront || DEFAULT_STOREFRONT_CONFIG
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const applyThemeVars = useCallback((cfg: StorefrontConfig) => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement.style;
    root.setProperty('--bg-obsidian', cfg.theme.bgObsidian);
    root.setProperty('--bg-indigo', cfg.theme.bgIndigo);
    root.setProperty('--bg-elevated', cfg.theme.bgElevated);
    root.setProperty('--ink-ivory', cfg.theme.inkIvory);
    root.setProperty('--ink-muted', cfg.theme.inkMuted);
    root.setProperty('--accent-cyan', cfg.theme.accentCyan);
    root.setProperty('--accent-magma', cfg.theme.accentMagma);
    root.setProperty('--accent-crimson', cfg.theme.accentCrimson);
  }, []);

  const setStorefrontConfig = useCallback(
    (next: StorefrontConfig) => {
      setStorefront(next);
      applyThemeVars(next);
    },
    [applyThemeVars]
  );

  const refreshStorefront = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { config?: StorefrontConfig };
        if (data.config) {
          setStorefront(data.config);
          applyThemeVars(data.config);
        }
      }
    } catch {
      // ignore transient error
    }
  }, [applyThemeVars]);

  useEffect(() => {
    applyThemeVars(storefront);
  }, [storefront, applyThemeVars]);

  const showToast = useCallback(
    (message: string, tone: 'success' | 'error' | 'info' = 'success') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const refreshCart = useCallback(async (shippingMethod: 'standard' | 'express' = 'standard') => {
    try {
      const res = await fetch(`/api/cart?shipping=${shippingMethod}`, { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { cart: CartView };
        setCart(data.cart);
      }
    } catch {
      // silent retry on next user action
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { user: UserPublic | null };
        setUser(data.user);
      }
    } finally {
      setUserLoaded(true);
    }
  }, []);

  useEffect(() => {
    void refreshCart();
    void refreshUser();
  }, [refreshCart, refreshUser]);

  // Global keyboard shortcuts: Cmd/Ctrl+K for search, Escape to close drawers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setCartOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const addBundleToCart = useCallback(
    async (params: {
      items: { variantId?: number; variantName?: string; quantity: number }[];
      shippingProtection?: boolean;
      priorityProcessing?: boolean;
      replaceCart?: boolean;
    }): Promise<boolean> => {
      setCartLoading(true);
      try {
        const res = await fetch('/api/cart/items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        });
        const data = (await res.json()) as { cart?: CartView; error?: string };
        if (!res.ok || !data.cart) {
          showToast(data.error || 'Could not add items to cart.', 'error');
          return false;
        }
        setCart(data.cart);
        setCartOpen(true);
        const addedQty = params.items.reduce((s, i) => s + i.quantity, 0);
        showToast(
          addedQty > 1
            ? `Added ${addedQty} GlowWing collars to your bag!`
            : 'Added GlowWing Projector Kit to your bag!',
          'success'
        );
        return true;
      } catch {
        showToast('Network issue — please try again.', 'error');
        return false;
      } finally {
        setCartLoading(false);
      }
    },
    [showToast]
  );

  const updateCartItemQty = useCallback(
    async (itemId: number, quantity: number) => {
      setCartLoading(true);
      try {
        const res = await fetch(`/api/cart/items/${itemId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ quantity }),
        });
        const data = (await res.json()) as { cart?: CartView; error?: string };
        if (res.ok && data.cart) {
          setCart(data.cart);
        } else if (data.error) {
          showToast(data.error, 'error');
        }
      } finally {
        setCartLoading(false);
      }
    },
    [showToast]
  );

  const removeCartItem = useCallback(async (itemId: number) => {
    setCartLoading(true);
    try {
      const res = await fetch(`/api/cart/items/${itemId}`, { method: 'DELETE' });
      const data = (await res.json()) as { cart?: CartView };
      if (res.ok && data.cart) {
        setCart(data.cart);
      }
    } finally {
      setCartLoading(false);
    }
  }, []);

  const updateCartOptions = useCallback(
    async (opts: {
      shippingProtection?: boolean;
      priorityProcessing?: boolean;
      couponCode?: string | null;
      shippingMethod?: 'standard' | 'express';
    }): Promise<CartView | null> => {
      setCartLoading(true);
      try {
        const res = await fetch('/api/cart/options', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(opts),
        });
        const data = (await res.json()) as { cart?: CartView; error?: string };
        if (res.ok && data.cart) {
          setCart(data.cart);
          return data.cart;
        }
        return null;
      } finally {
        setCartLoading(false);
      }
    },
    []
  );

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    showToast('Signed out cleanly.', 'info');
  }, [showToast]);

  return (
    <StoreContext.Provider
      value={{
        cart,
        cartLoading,
        cartOpen,
        setCartOpen,
        searchOpen,
        setSearchOpen,
        user,
        userLoaded,
        storefront,
        setStorefrontConfig,
        refreshStorefront,
        refreshCart,
        refreshUser,
        addBundleToCart,
        updateCartItemQty,
        removeCartItem,
        updateCartOptions,
        logout,
        showToast,
      }}
    >
      {children}

      {/* Floating Toast Container (positioned bottom-left so it never covers the right-side Cart Drawer Checkout CTA) */}
      <div
        aria-live="polite"
        className="fixed top-20 right-4 sm:top-auto sm:bottom-5 sm:left-6 sm:right-auto z-[90] flex flex-col gap-2 max-w-[calc(100vw-2rem)] sm:max-w-sm pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-xl px-4 py-3 text-sm font-medium shadow-2xl border backdrop-blur-xl transition-all ${
              t.tone === 'error'
                ? 'bg-[#2B0C1A]/95 border-[#FF3B30]/45 text-rose-100'
                : t.tone === 'info'
                  ? 'bg-[#121032]/95 border-[#00E5FF]/35 text-cyan-50'
                  : 'bg-[#0F1B2E]/95 border-[#00E5FF]/45 text-white'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
