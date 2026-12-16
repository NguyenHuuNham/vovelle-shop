'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Box,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  DollarSign,
  ExternalLink,
  Gift,
  Image as ImageIcon,
  Inbox,
  LogOut,
  MapPin,
  MessageCircle,
  MessageSquare,
  Package,
  PackageCheck,
  Palette,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Send,
  Shield,
  ShieldCheck,
  Star,
  Tag,
  Trash2,
  Truck,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import type {
  ChatMessageRecord,
  ChatSessionRecord,
  ContactMessageRecord,
  CouponRecord,
  OrderRecord,
  OrderStatus,
  PaymentSettingsConfig,
  Product,
  ReviewRecord,
  StorefrontConfig,
} from '@/lib/types';
import { formatMoneyExact } from '@/lib/pricing';
import {
  DEFAULT_PAYMENT_SETTINGS,
  formatPaymentMethodLabel,
  PAYMENT_STATUS_META,
} from '@/lib/payment-settings';
import { useStore } from '@/components/StoreProvider';
import { AdminProductStudio } from '@/components/AdminProductStudio';
import { AdminStorefrontCustomizer } from '@/components/AdminStorefrontCustomizer';
import { AdminPaymentSettings } from '@/components/AdminPaymentSettings';

interface AdminOverview {
  kpis: {
    totalRevenueCents: number;
    totalOrders: number;
    pendingOrders: number;
    processingOrders: number;
    shippedOrders: number;
    avgOrderCents: number;
    pendingMessages: number;
    subscribersCount: number;
    lowStockCount: number;
    unreadChats: number;
    openChats: number;
    awaitingPaymentOrders?: number;
  };
  product: Product;
  storefront: StorefrontConfig;
  paymentSettings: PaymentSettingsConfig;
  orders: OrderRecord[];
  reviews: ReviewRecord[];
  coupons: CouponRecord[];
  messages: ContactMessageRecord[];
  subscribers: { id: number; email: string; subscribedAt: string }[];
  chatSessions: ChatSessionRecord[];
}

const CARRIERS = [
  'USPS Priority',
  'DHL Express',
  'FedEx Express',
  'UPS Ground',
  'Royal Mail Tracked',
  'Canada Post',
  'Australia Post',
];

const STATUS_META: Record<OrderStatus, { label: string; badgeClass: string }> = {
  PENDING: {
    label: 'Pending Approval',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
  },
  PROCESSING: {
    label: 'Approved',
    badgeClass: 'bg-[#00E5FF]/15 text-[#00E5FF] border-[#00E5FF]/35',
  },
  PACKED: {
    label: 'Packed',
    badgeClass: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40',
  },
  SHIPPED: {
    label: 'Shipped',
    badgeClass: 'bg-[#FF6B2B]/20 text-[#FF8D57] border-[#FF6B2B]/40',
  },
  DELIVERED: {
    label: 'Delivered',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
  },
  CANCELLED: {
    label: 'Cancelled',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-400/40',
  },
};

const QUICK_REPLIES = [
  'Hi there! Your order has been approved and our team is calibrating the LED projectors before packing.',
  'Your package has been dispatched! You can follow live carrier updates anytime on our Track Order page.',
  'The VOVELLE collar adjusts smoothly from 12 to 23 inches (30–58 cm), fitting most medium and large breeds.',
  'Orders with 2 or more collars automatically unlock bundle pricing plus a complimentary VOVELLE Goodie Bag!',
];

export default function AdminPortalPage() {
  const { user, userLoaded, refreshUser, logout, showToast, storefront, setStorefrontConfig } =
    useStore();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<
    'orders' | 'livechat' | 'products' | 'customizer' | 'payments' | 'coupons' | 'reviews' | 'inbox'
  >('orders');
  const [proofPreviewOrder, setProofPreviewOrder] = useState<OrderRecord | null>(null);

  // Blank sign-in form (never pre-filled or hinted)
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Order Approval & Dispatch UI state
  const [statusFilter, setStatusFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [orderSearch, setOrderSearch] = useState('');
  const [dispatchingOrderId, setDispatchingOrderId] = useState<number | null>(null);
  const [dispatchCarrier, setDispatchCarrier] = useState('USPS Priority');
  const [dispatchTracking, setDispatchTracking] = useState('');
  const [dispatchNote, setDispatchNote] = useState('');
  const [expandedTimelineId, setExpandedTimelineId] = useState<number | null>(null);
  const [busyOrderId, setBusyOrderId] = useState<number | null>(null);

  // Live Chat Inbox state
  const [chatSessions, setChatSessions] = useState<ChatSessionRecord[]>([]);
  const [chatUnreadTotal, setChatUnreadTotal] = useState(0);
  const [chatFilter, setChatFilter] = useState<'ALL' | 'OPEN' | 'RESOLVED'>('ALL');
  const [activeChatId, setActiveChatId] = useState<string>('');
  const [chatMessages, setChatMessages] = useState<ChatMessageRecord[]>([]);
  const [replyDraft, setReplyDraft] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  // Coupon creation form
  const [newCode, setNewCode] = useState('');
  const [newType, setNewType] = useState<'percent' | 'fixed'>('percent');
  const [newVal, setNewVal] = useState('15');
  const [newMin, setNewMin] = useState('0');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/overview', { cache: 'no-store' });
      if (res.ok) {
        const json = (await res.json()) as AdminOverview;
        setData(json);
        setChatSessions(json.chatSessions || []);
        setChatUnreadTotal(json.kpis.unreadChats || 0);
        if (json.storefront) {
          setStorefrontConfig(json.storefront);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [setStorefrontConfig]);

  const loadLiveChat = useCallback(async (sessionId: string) => {
    try {
      const qs = sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : '';
      const res = await fetch(`/api/admin/chat${qs}`, { cache: 'no-store' });
      if (!res.ok) return;
      const json = (await res.json()) as {
        sessions: ChatSessionRecord[];
        totalUnread: number;
        messages: ChatMessageRecord[];
      };
      setChatSessions(json.sessions || []);
      setChatUnreadTotal(json.totalUnread || 0);
      if (sessionId) {
        setChatMessages(json.messages || []);
      }
    } catch {
      // ignore transient poll errors
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') {
      void loadOverview();
    }
  }, [user, loadOverview]);

  // Real-time polling for Live Chat inbox (2.5s when viewing chat, 6s in background for unread badge)
  useEffect(() => {
    if (user?.role !== 'admin') return;
    if (tab === 'livechat') {
      void loadLiveChat(activeChatId);
    }
    const timer = setInterval(
      () => {
        void loadLiveChat(tab === 'livechat' ? activeChatId : '');
      },
      tab === 'livechat' ? 2500 : 6000
    );
    return () => clearInterval(timer);
  }, [user?.role, tab, activeChatId, loadLiveChat]);

  useEffect(() => {
    if (tab === 'livechat' && activeChatId && chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages.length, tab, activeChatId]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPass }),
      });
      const json = (await res.json()) as { user?: { role: string }; error?: string };
      if (!res.ok) {
        showToast(json.error || 'Invalid email or password.', 'error');
        return;
      }
      if (json.user?.role !== 'admin') {
        showToast('Access restricted to authorized staff accounts.', 'error');
        return;
      }
      await refreshUser();
      setLoginEmail('');
      setLoginPass('');
      showToast('Signed in to VOVELLE Operations Console.', 'success');
    } finally {
      setLoggingIn(false);
    }
  };

  const runOrderAction = async (
    order: OrderRecord,
    action: 'APPROVE' | 'PACK' | 'SHIP' | 'DELIVER' | 'CANCEL' | 'MARK_PAID' | 'MARK_REFUNDED',
    extra?: { carrier?: string; trackingCode?: string; dispatchNote?: string; adminNote?: string }
  ) => {
    setBusyOrderId(order.id);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...extra }),
      });
      const json = (await res.json()) as { order?: OrderRecord; error?: string };
      if (!res.ok) {
        showToast(json.error || 'Could not update order.', 'error');
        return;
      }
      const labels: Record<typeof action, string> = {
        APPROVE: `Order ${order.orderNumber} approved!`,
        PACK: `Order ${order.orderNumber} marked as packed!`,
        SHIP: `Order ${order.orderNumber} dispatched via ${extra?.carrier || order.carrier}!`,
        DELIVER: `Order ${order.orderNumber} marked delivered!`,
        CANCEL: `Order ${order.orderNumber} cancelled and stock restored.`,
        MARK_PAID: `Payment confirmed for order ${order.orderNumber}!`,
        MARK_REFUNDED: `Order ${order.orderNumber} marked refunded.`,
      };
      showToast(labels[action], action === 'CANCEL' || action === 'MARK_REFUNDED' ? 'info' : 'success');
      if (dispatchingOrderId === order.id) {
        setDispatchingOrderId(null);
      }
      await loadOverview();
    } finally {
      setBusyOrderId(null);
    }
  };

  const openDispatchPanel = (order: OrderRecord) => {
    setDispatchingOrderId(order.id);
    setDispatchCarrier(order.carrier || 'USPS Priority');
    setDispatchTracking(order.trackingCode || '');
    setDispatchNote(order.adminNote || '');
  };

  const handleChatFromOrder = async (order: OrderRecord) => {
    const res = await fetch('/api/admin/chat/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: order.customerName,
        customerEmail: order.customerEmail,
        orderNumber: order.orderNumber,
      }),
    });
    const json = (await res.json()) as { session?: ChatSessionRecord; error?: string };
    if (!res.ok || !json.session) {
      showToast(json.error || 'Could not open conversation.', 'error');
      return;
    }
    setActiveChatId(json.session.id);
    setTab('livechat');
    await loadLiveChat(json.session.id);
  };

  const handleSendAdminReply = async (e: React.FormEvent, overrideText?: string) => {
    e.preventDefault();
    const text = (overrideText ?? replyDraft).trim();
    if (!activeChatId || !text || sendingReply) return;
    setSendingReply(true);
    if (!overrideText) setReplyDraft('');
    try {
      const res = await fetch(`/api/admin/chat/${encodeURIComponent(activeChatId)}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text }),
      });
      const json = (await res.json()) as {
        message?: ChatMessageRecord;
        error?: string;
      };
      if (!res.ok || !json.message) {
        if (!overrideText) setReplyDraft(text);
        showToast(json.error || 'Failed to send reply.', 'error');
        return;
      }
      setChatMessages((prev) => [...prev, json.message!]);
      await loadLiveChat(activeChatId);
    } finally {
      setSendingReply(false);
    }
  };

  const handleToggleChatStatus = async (session: ChatSessionRecord) => {
    const nextStatus = session.status === 'OPEN' ? 'RESOLVED' : 'OPEN';
    const res = await fetch(`/api/admin/chat/${encodeURIComponent(session.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      showToast(
        nextStatus === 'RESOLVED' ? 'Conversation marked as resolved.' : 'Conversation reopened.',
        'info'
      );
      await loadLiveChat(activeChatId);
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: newCode,
        type: newType,
        value: newType === 'fixed' ? Math.round(Number(newVal) * 100) : Number(newVal),
        minOrderCents: Math.round(Number(newMin) * 100),
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      showToast(json.error || 'Failed to create promo code.', 'error');
      return;
    }
    setNewCode('');
    showToast('Promo code created!', 'success');
    await loadOverview();
  };

  const handleToggleCoupon = async (id: number, active: boolean) => {
    await fetch(`/api/admin/coupons/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active }),
    });
    await loadOverview();
  };

  const handleDeleteCoupon = async (id: number) => {
    await fetch(`/api/admin/coupons/${id}`, { method: 'DELETE' });
    showToast('Promo code deleted.', 'info');
    await loadOverview();
  };

  const handleToggleReview = async (id: number, approved: boolean) => {
    await fetch(`/api/admin/reviews/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approved }),
    });
    await loadOverview();
  };

  const handleDeleteReview = async (id: number) => {
    await fetch(`/api/admin/reviews/${id}`, { method: 'DELETE' });
    showToast('Review deleted.', 'info');
    await loadOverview();
  };

  const handleMessageStatus = async (id: number, status: 'NEW' | 'REPLIED' | 'ARCHIVED') => {
    await fetch(`/api/admin/messages/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    await loadOverview();
  };

  const filteredOrders = useMemo(() => {
    const all = data?.orders ?? [];
    const q = orderSearch.trim().toLowerCase();
    return all.filter((o) => {
      if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.trackingCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q)
      );
    });
  }, [data?.orders, statusFilter, orderSearch]);

  const filteredChats = useMemo(() => {
    if (chatFilter === 'ALL') return chatSessions;
    return chatSessions.filter((c) => c.status === chatFilter);
  }, [chatSessions, chatFilter]);

  const activeChatSession = useMemo(
    () => chatSessions.find((c) => c.id === activeChatId) || null,
    [chatSessions, activeChatId]
  );

  if (!userLoaded) {
    return <div className="max-w-7xl mx-auto px-4 py-20 text-[#A4A2C2]">Checking access...</div>;
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-md mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-3xl p-6 sm:p-8 bg-[#100C28] border border-white/12 space-y-6">
          <div className="text-center space-y-2">
            <img
              src="/images/brand/vovelle-emblem.png"
              alt="VOVELLE"
              className="w-12 h-12 rounded-2xl mx-auto border border-[#00E5FF]/35"
            />
            <h1 className="font-display font-bold text-2xl text-white">Sign in to VOVELLE</h1>
            <p className="text-xs text-[#A4A2C2]">
              Enter your authorized account credentials to continue.
            </p>
          </div>

          <form onSubmit={handleAdminLogin} autoComplete="off" className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">Email</label>
              <input
                type="email"
                required
                autoComplete="off"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="you@example.com"
                data-testid="admin-email-input"
                className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">Password</label>
              <input
                type="password"
                required
                autoComplete="new-password"
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                placeholder="Enter your password"
                data-testid="admin-password-input"
                className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
              />
            </div>
            <button
              type="submit"
              disabled={loggingIn}
              data-testid="admin-login-btn"
              className="w-full h-12 rounded-xl vovelle-cta font-semibold text-sm cursor-pointer"
            >
              {loggingIn ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#00E5FF] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" /> Fulfillment &amp; Customer Support Center
          </p>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-white mt-1">
            VOVELLE Operations Dashboard
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadOverview()}
            disabled={loading}
            className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/16 border border-white/12 text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="h-10 px-4 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-semibold text-[#D3D2E8] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      {!data && loading && (
        <div className="rounded-3xl p-10 bg-[#100C28] border border-white/10 text-center text-sm text-[#A4A2C2]">
          Loading dashboard data...
        </div>
      )}
      {data && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
          <div className="p-4 sm:p-5 rounded-2xl bg-[#100C28] border border-white/10">
            <p className="text-xs text-[#A4A2C2] flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-[#00E5FF]" /> Net Revenue
            </p>
            <p className="font-display font-bold text-xl sm:text-2xl text-white mt-2 tabular-nums">
              {formatMoneyExact(data.kpis.totalRevenueCents)}
            </p>
            <p className="text-[11px] text-[#7F7DA3] mt-1 tabular-nums">
              AOV {formatMoneyExact(data.kpis.avgOrderCents)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setTab('orders');
              setStatusFilter('PENDING');
            }}
            className="text-left p-4 sm:p-5 rounded-2xl bg-[#100C28] border border-amber-400/35 hover:bg-[#161036] transition-colors cursor-pointer"
          >
            <p className="text-xs text-amber-300 flex items-center gap-1.5 font-medium">
              <Clock className="w-4 h-4" /> Pending Approval
            </p>
            <p
              data-testid="kpi-pending-orders"
              className="font-display font-bold text-xl sm:text-2xl text-white mt-2 tabular-nums"
            >
              {data.kpis.pendingOrders}
            </p>
            <p className="text-[11px] text-amber-200/75 mt-1">Click to review now</p>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('orders');
              setStatusFilter('PROCESSING');
            }}
            className="text-left p-4 sm:p-5 rounded-2xl bg-[#100C28] border border-white/10 hover:border-[#00E5FF]/40 transition-colors cursor-pointer"
          >
            <p className="text-xs text-[#A4A2C2] flex items-center gap-1.5">
              <PackageCheck className="w-4 h-4 text-[#00E5FF]" /> Ready to Ship
            </p>
            <p className="font-display font-bold text-xl sm:text-2xl text-white mt-2 tabular-nums">
              {data.kpis.processingOrders}
            </p>
            <p className="text-[11px] text-[#7F7DA3] mt-1">Approved / Packed</p>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('orders');
              setStatusFilter('SHIPPED');
            }}
            className="text-left p-4 sm:p-5 rounded-2xl bg-[#100C28] border border-white/10 hover:border-[#FF6B2B]/40 transition-colors cursor-pointer"
          >
            <p className="text-xs text-[#A4A2C2] flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-[#FF6B2B]" /> In Transit
            </p>
            <p className="font-display font-bold text-xl sm:text-2xl text-white mt-2 tabular-nums">
              {data.kpis.shippedOrders}
            </p>
            <p className="text-[11px] text-[#7F7DA3] mt-1">{data.kpis.totalOrders} total orders</p>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('livechat');
              if (!activeChatId && chatSessions[0]) {
                setActiveChatId(chatSessions[0].id);
              }
            }}
            className="col-span-2 lg:col-span-1 text-left p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#14103A] to-[#100C28] border border-[#00E5FF]/40 hover:border-[#00E5FF] transition-colors cursor-pointer"
          >
            <p className="text-xs text-[#00E5FF] flex items-center gap-1.5 font-semibold">
              <MessageCircle className="w-4 h-4" /> Live Support Chat
            </p>
            <div className="flex items-baseline gap-2 mt-2">
              <p className="font-display font-bold text-xl sm:text-2xl text-white tabular-nums">
                {chatUnreadTotal}
              </p>
              <span className="text-xs text-[#A4A2C2]">unread</span>
            </div>
            <p className="text-[11px] text-[#00E5FF]/85 mt-1">
              {chatSessions.filter((c) => c.status === 'OPEN').length} open threads
            </p>
          </button>
        </div>
      )}

      {/* Primary Workspace Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {[
          {
            id: 'orders',
            label: `Orders & Dispatch (${data?.orders.length ?? 0})`,
            icon: Truck,
            badge: data?.kpis.pendingOrders || 0,
            badgeTone: 'amber',
          },
          {
            id: 'livechat',
            label: `Live Chat (${chatSessions.length})`,
            icon: MessageCircle,
            badge: chatUnreadTotal,
            badgeTone: 'cyan',
          },
          {
            id: 'products',
            label: 'Products & Pricing',
            icon: Box,
            badge: 0,
            badgeTone: 'cyan',
          },
          {
            id: 'customizer',
            label: 'Theme & Banners',
            icon: Palette,
            badge: 0,
            badgeTone: 'cyan',
          },
          {
            id: 'payments',
            label: 'Payments & QR',
            icon: QrCode,
            badge: data?.kpis.awaitingPaymentOrders || 0,
            badgeTone: 'amber',
          },
          {
            id: 'coupons',
            label: `Promo Codes (${data?.coupons.length ?? 0})`,
            icon: Tag,
            badge: 0,
            badgeTone: 'cyan',
          },
          {
            id: 'reviews',
            label: `Reviews (${data?.reviews.length ?? 0})`,
            icon: Star,
            badge: 0,
            badgeTone: 'cyan',
          },
          {
            id: 'inbox',
            label: `Contact Inbox (${data?.messages.length ?? 0})`,
            icon: Inbox,
            badge: data?.kpis.pendingMessages || 0,
            badgeTone: 'amber',
          },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              data-testid={`admin-tab-${t.id}`}
              onClick={() => {
                setTab(t.id as typeof tab);
                if (t.id === 'livechat' && !activeChatId && chatSessions[0]) {
                  setActiveChatId(chatSessions[0].id);
                }
              }}
              className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#00E5FF] text-[#070514]'
                  : 'bg-[#100C28] text-[#C6C5DE] hover:bg-white/10 border border-white/10'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
              {t.badge > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                    active
                      ? 'bg-[#070514] text-white'
                      : t.badgeTone === 'amber'
                        ? 'bg-[#FF6B2B] text-white'
                        : 'bg-[#00E5FF] text-[#070514]'
                  }`}
                >
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 1: ORDER APPROVAL & DISPATCH PIPELINE ==================== */}
      {data && tab === 'orders' && (
        <div className="space-y-5">
          {/* Status Pipeline Filters + Search */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'ALL', label: `All (${data.orders.length})` },
                  {
                    id: 'PENDING',
                    label: `Pending (${data.orders.filter((o) => o.status === 'PENDING').length})`,
                  },
                  {
                    id: 'PROCESSING',
                    label: `Approved (${data.orders.filter((o) => o.status === 'PROCESSING').length})`,
                  },
                  {
                    id: 'PACKED',
                    label: `Packed (${data.orders.filter((o) => o.status === 'PACKED').length})`,
                  },
                  {
                    id: 'SHIPPED',
                    label: `Shipped (${data.orders.filter((o) => o.status === 'SHIPPED').length})`,
                  },
                  {
                    id: 'DELIVERED',
                    label: `Delivered (${data.orders.filter((o) => o.status === 'DELIVERED').length})`,
                  },
                  {
                    id: 'CANCELLED',
                    label: `Cancelled (${data.orders.filter((o) => o.status === 'CANCELLED').length})`,
                  },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`h-9 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    statusFilter === f.id
                      ? 'bg-white text-[#070514] border-white'
                      : 'bg-[#100C28] text-[#C6C5DE] border-white/10 hover:border-white/25'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-[#8D8BB0] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search order #, email, phone, tracking..."
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#100C28] border border-white/12 text-xs sm:text-sm text-white placeholder:text-[#7F7DA3] focus:outline-none focus:border-[#00E5FF]"
              />
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-3xl p-10 bg-[#100C28] border border-white/10 text-center text-sm text-[#A4A2C2]">
              No orders match your current filter.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((ord) => {
                const meta = STATUS_META[ord.status];
                const isDispatching = dispatchingOrderId === ord.id;
                const isBusy = busyOrderId === ord.id;
                const showTimeline = expandedTimelineId === ord.id;

                return (
                  <article
                    key={ord.id}
                    data-testid={`admin-order-card-${ord.orderNumber}`}
                    className="rounded-3xl p-5 sm:p-6 bg-[#100C28] border border-white/12 space-y-4"
                  >
                    {/* Top Row: Order Identity, Badges, Total */}
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display font-bold text-lg text-white tabular-nums">
                            {ord.orderNumber}
                          </span>
                          <span
                            data-testid={`order-status-${ord.orderNumber}`}
                            className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                          <span
                            data-testid={`order-payment-status-${ord.orderNumber}`}
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border inline-flex items-center gap-1 ${
                              (PAYMENT_STATUS_META[ord.paymentStatus] || PAYMENT_STATUS_META.AWAITING_PAYMENT)
                                .badgeClass
                            }`}
                          >
                            <CreditCard className="w-3 h-3" />
                            {
                              (PAYMENT_STATUS_META[ord.paymentStatus] || PAYMENT_STATUS_META.AWAITING_PAYMENT)
                                .label
                            }
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-white/8 text-[#D3D2E8] text-[11px] font-medium">
                            {formatPaymentMethodLabel(ord.paymentMethod, ord.paymentLast4)}
                          </span>
                          {ord.priorityProcessingCents > 0 && (
                            <span className="px-2 py-0.5 rounded-md bg-[#FF6B2B]/20 text-[#FF8D57] text-[11px] font-semibold inline-flex items-center gap-1">
                              <Zap className="w-3 h-3" /> Priority
                            </span>
                          )}
                          {ord.shippingProtectionCents > 0 && (
                            <span className="px-2 py-0.5 rounded-md bg-[#00E5FF]/12 text-[#00E5FF] text-[11px] font-semibold inline-flex items-center gap-1">
                              <Shield className="w-3 h-3" /> Insured
                            </span>
                          )}
                          {ord.freeGoodieBag && (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 text-[11px] font-semibold inline-flex items-center gap-1">
                              <Gift className="w-3 h-3" /> + Goodie Bag
                            </span>
                          )}
                        </div>

                        <div className="text-xs sm:text-sm text-[#D3D2E8] flex flex-wrap items-center gap-x-4 gap-y-1">
                          <span className="font-semibold text-white">{ord.customerName}</span>
                          <span>{ord.customerEmail}</span>
                          {ord.customerPhone && (
                            <span className="tabular-nums">{ord.customerPhone}</span>
                          )}
                        </div>

                        <p className="text-xs text-[#A4A2C2] flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#00E5FF] shrink-0 mt-0.5" />
                          <span>
                            {ord.shippingAddress.line1}
                            {ord.shippingAddress.line2 ? `, ${ord.shippingAddress.line2}` : ''},{' '}
                            {ord.shippingAddress.city}
                            {ord.shippingAddress.state ? `, ${ord.shippingAddress.state}` : ''}{' '}
                            {ord.shippingAddress.postalCode}, {ord.shippingAddress.country}
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-2 shrink-0">
                        <div className="lg:text-right">
                          <p className="font-display font-bold text-2xl text-white tabular-nums">
                            {formatMoneyExact(ord.totalCents)}
                          </p>
                          <p className="text-[11px] text-[#A4A2C2] tabular-nums">
                            {ord.carrier} · {ord.trackingCode}
                          </p>
                        </div>
                        <Link
                          href={`/orders/${ord.orderNumber}`}
                          className="text-xs text-[#00E5FF] hover:underline inline-flex items-center gap-1"
                        >
                          View receipt <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>

                    {/* Items List */}
                    <div className="flex flex-wrap gap-2.5 pt-1">
                      {ord.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#0A071A] border border-white/8"
                        >
                          <img
                            src={item.variantImage}
                            alt={item.variantName}
                            className="w-9 h-9 rounded-lg object-cover"
                          />
                          <div className="text-xs">
                            <p className="font-semibold text-white">
                              {item.variantName} × {item.quantity}
                            </p>
                            <p className="text-[11px] text-[#A4A2C2] tabular-nums">
                              {formatMoneyExact(item.unitPriceCents)}/ea
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {(ord.paymentReference || ord.paymentProofUrl) && (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#00E5FF]/8 border border-[#00E5FF]/25 rounded-xl px-3.5 py-2.5">
                        <div className="space-y-0.5 min-w-0">
                          <span className="font-semibold text-[#00E5FF]">
                            Customer Payment Submission:
                          </span>{' '}
                          <span className="text-white font-mono break-all">
                            {ord.paymentReference || 'Receipt image attached'}
                          </span>
                        </div>
                        {ord.paymentProofUrl && (
                          <button
                            type="button"
                            onClick={() => setProofPreviewOrder(ord)}
                            className="h-8 px-3 rounded-lg bg-[#00E5FF]/15 hover:bg-[#00E5FF]/25 text-[#00E5FF] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                          >
                            <ImageIcon className="w-3.5 h-3.5" /> Inspect Proof
                          </button>
                        )}
                      </div>
                    )}

                    {ord.adminNote && (
                      <p className="text-xs text-[#C6C5DE] bg-white/5 border border-white/8 rounded-xl px-3.5 py-2">
                        <strong className="text-[#00E5FF]">Fulfillment note:</strong>{' '}
                        {ord.adminNote}
                      </p>
                    )}

                    {/* Fulfillment Pipeline Action Bar */}
                    <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {ord.status !== 'CANCELLED' && ord.paymentStatus !== 'PAID' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            data-testid={`confirm-payment-${ord.orderNumber}`}
                            onClick={() => void runOrderAction(ord, 'MARK_PAID')}
                            className="h-10 px-4 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-emerald-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" /> Confirm Payment
                          </button>
                        )}

                        {ord.status === 'PENDING' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            data-testid={`approve-order-${ord.orderNumber}`}
                            onClick={() => void runOrderAction(ord, 'APPROVE')}
                            className="h-10 px-4 rounded-xl bg-[#00E5FF] hover:brightness-110 text-[#070514] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Check className="w-4 h-4" /> Approve Order
                          </button>
                        )}

                        {ord.status === 'PROCESSING' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            data-testid={`pack-order-${ord.orderNumber}`}
                            onClick={() => void runOrderAction(ord, 'PACK')}
                            className="h-10 px-4 rounded-xl bg-indigo-500/25 hover:bg-indigo-500/35 border border-indigo-400/40 text-indigo-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <PackageCheck className="w-4 h-4" /> Mark Packed
                          </button>
                        )}

                        {(ord.status === 'PROCESSING' ||
                          ord.status === 'PACKED' ||
                          ord.status === 'PENDING') && (
                          <button
                            type="button"
                            disabled={isBusy}
                            data-testid={`open-dispatch-${ord.orderNumber}`}
                            onClick={() =>
                              isDispatching ? setDispatchingOrderId(null) : openDispatchPanel(ord)
                            }
                            className="h-10 px-4 rounded-xl vovelle-cta text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Truck className="w-4 h-4" /> Dispatch / Ship
                          </button>
                        )}

                        {ord.status === 'SHIPPED' && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              data-testid={`deliver-order-${ord.orderNumber}`}
                              onClick={() => void runOrderAction(ord, 'DELIVER')}
                              className="h-10 px-4 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" /> Mark Delivered
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                isDispatching ? setDispatchingOrderId(null) : openDispatchPanel(ord)
                              }
                              className="h-10 px-3.5 rounded-xl bg-white/8 hover:bg-white/14 text-xs font-semibold text-white cursor-pointer"
                            >
                              Edit Tracking
                            </button>
                          </>
                        )}

                        {ord.status !== 'DELIVERED' && ord.status !== 'CANCELLED' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void runOrderAction(ord, 'CANCEL')}
                            className="h-10 px-3.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" /> Cancel &amp; Restock
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setExpandedTimelineId(showTimeline ? null : ord.id)}
                          className="h-10 px-3.5 rounded-xl bg-white/8 hover:bg-white/14 text-xs font-semibold text-[#D3D2E8] cursor-pointer"
                        >
                          {showTimeline ? 'Hide Timeline' : 'Order Timeline'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleChatFromOrder(ord)}
                          data-testid={`chat-order-${ord.orderNumber}`}
                          className="h-10 px-3.5 rounded-xl bg-[#00E5FF]/15 hover:bg-[#00E5FF]/25 border border-[#00E5FF]/35 text-xs font-semibold text-[#00E5FF] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <MessageCircle className="w-4 h-4" /> Message Customer
                        </button>
                      </div>
                    </div>

                    {/* Inline Dispatch Form (Carrier + Tracking Code + Dispatch Note) */}
                    {isDispatching && (
                      <div className="p-4 rounded-2xl bg-[#0A071A] border border-[#FF6B2B]/40 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] text-[#A4A2C2] mb-1">Carrier</label>
                          <select
                            value={dispatchCarrier}
                            onChange={(e) => setDispatchCarrier(e.target.value)}
                            className="w-full h-10 px-3 rounded-xl bg-[#130E30] border border-white/15 text-xs text-white focus:outline-none focus:border-[#00E5FF]"
                          >
                            {CARRIERS.map((c) => (
                              <option key={c} value={c} className="bg-[#130E30]">
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] text-[#A4A2C2] mb-1">
                            Tracking Number
                          </label>
                          <input
                            type="text"
                            value={dispatchTracking}
                            onChange={(e) => setDispatchTracking(e.target.value)}
                            data-testid={`dispatch-tracking-input-${ord.orderNumber}`}
                            className="w-full h-10 px-3 rounded-xl bg-[#130E30] border border-white/15 text-xs text-white uppercase tabular-nums focus:outline-none focus:border-[#00E5FF]"
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <label className="block text-[11px] text-[#A4A2C2] mb-1">
                            Dispatch Note (shown to customer)
                          </label>
                          <input
                            type="text"
                            value={dispatchNote}
                            onChange={(e) => setDispatchNote(e.target.value)}
                            placeholder="e.g. Departed fulfillment hub, ETA 3 days"
                            className="w-full h-10 px-3 rounded-xl bg-[#130E30] border border-white/15 text-xs text-white focus:outline-none focus:border-[#00E5FF]"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            data-testid={`confirm-dispatch-${ord.orderNumber}`}
                            onClick={() =>
                              void runOrderAction(ord, 'SHIP', {
                                carrier: dispatchCarrier,
                                trackingCode: dispatchTracking,
                                dispatchNote,
                              })
                            }
                            className="w-full h-10 rounded-xl vovelle-cta text-xs font-bold cursor-pointer"
                          >
                            Confirm Dispatch
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Expandable Timeline */}
                    {showTimeline && (
                      <div className="p-4 rounded-2xl bg-[#0A071A] border border-white/8 space-y-2.5">
                        {ord.timeline.map((step, i) => (
                          <div key={i} className="flex items-start gap-3 text-xs">
                            <span
                              className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${
                                step.completed ? 'bg-[#00E5FF]' : 'bg-white/20'
                              }`}
                            />
                            <div>
                              <p className="font-semibold text-white">
                                {step.label}{' '}
                                <span className="font-normal text-[#8D8BB0] tabular-nums">
                                  · {step.timestamp}
                                </span>
                              </p>
                              <p className="text-[#A4A2C2]">{step.note}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: LIVE CHAT CUSTOMER SUPPORT INBOX ==================== */}
      {tab === 'livechat' && (
        <div className="rounded-3xl bg-[#100C28] border border-white/12 overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[600px]">
          {/* Left Pane: Conversations List */}
          <aside
            className={`lg:col-span-4 border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col ${
              activeChatId ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <div className="p-4 border-b border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-white">Live Conversations</h2>
                <span className="text-[11px] text-[#00E5FF] font-semibold">Live sync · 2.5s</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 bg-[#070514] p-1 rounded-xl border border-white/10">
                {(
                  [
                    { id: 'ALL', label: 'All' },
                    { id: 'OPEN', label: 'Open' },
                    { id: 'RESOLVED', label: 'Resolved' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setChatFilter(f.id)}
                    className={`h-8 rounded-lg text-xs font-semibold cursor-pointer ${
                      chatFilter === f.id
                        ? 'bg-white/15 text-white'
                        : 'text-[#A4A2C2] hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-white/8 max-h-[520px]">
              {filteredChats.length === 0 ? (
                <p className="p-6 text-center text-xs text-[#A4A2C2]">
                  No conversations in this filter.
                </p>
              ) : (
                filteredChats.map((cs) => {
                  const selected = cs.id === activeChatId;
                  return (
                    <button
                      key={cs.id}
                      type="button"
                      data-testid={`chat-thread-${cs.id}`}
                      onClick={() => {
                        setActiveChatId(cs.id);
                        void loadLiveChat(cs.id);
                      }}
                      className={`w-full text-left p-4 transition-colors cursor-pointer ${
                        selected ? 'bg-[#19143B]' : 'hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-white truncate">
                            {cs.customerName}
                          </p>
                          {cs.orderNumber && (
                            <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-[#00E5FF]/12 text-[#00E5FF] text-[10px] font-bold tabular-nums">
                              {cs.orderNumber}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className="text-[10px] text-[#7F7DA3] tabular-nums">
                            {cs.lastMessageAt.slice(5, 16)}
                          </span>
                          {cs.unreadAdmin > 0 && (
                            <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#FF6B2B] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                              {cs.unreadAdmin}
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-[#A4A2C2] truncate mt-1.5">
                        {cs.lastMessagePreview || 'Conversation started'}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right Pane: Active Live Chat Window */}
          <div
            className={`lg:col-span-8 flex flex-col min-h-[600px] ${
              !activeChatId ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {!activeChatSession ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-[#A4A2C2] space-y-2">
                <MessageCircle className="w-10 h-10 text-[#00E5FF]/60" />
                <p className="text-sm font-semibold text-white">Select a conversation</p>
                <p className="text-xs max-w-xs">
                  Customer messages sent from the Live Support widget appear here in real time.
                </p>
              </div>
            ) : (
              <>
                {/* Conversation Header */}
                <div className="px-4 sm:px-5 py-3.5 bg-[#151038] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => setActiveChatId('')}
                      className="lg:hidden p-1.5 rounded-lg bg-white/8 text-white cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div className="min-w-0">
                      <p className="font-display font-bold text-base text-white truncate">
                        {activeChatSession.customerName}
                      </p>
                      <p className="text-xs text-[#A4A2C2] truncate">
                        {activeChatSession.customerEmail || 'Guest visitor'}
                        {activeChatSession.orderNumber && (
                          <>
                            {' · '}
                            <Link
                              href={`/orders/${activeChatSession.orderNumber}`}
                              className="text-[#00E5FF] hover:underline font-semibold"
                            >
                              Order {activeChatSession.orderNumber}
                            </Link>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleToggleChatStatus(activeChatSession)}
                    className={`h-9 px-3.5 rounded-xl text-xs font-semibold cursor-pointer ${
                      activeChatSession.status === 'OPEN'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'
                        : 'bg-white/10 text-white'
                    }`}
                  >
                    {activeChatSession.status === 'OPEN' ? 'Mark Resolved' : 'Reopen Thread'}
                  </button>
                </div>

                {/* Message Stream */}
                <div
                  ref={chatScrollRef}
                  className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 max-h-[380px]"
                >
                  {chatMessages.map((msg) => {
                    if (msg.senderRole === 'system') {
                      return (
                        <div key={msg.id} className="flex justify-center">
                          <span className="px-3 py-1.5 rounded-xl bg-[#00E5FF]/10 border border-[#00E5FF]/25 text-[11px] text-[#C8F8FF] text-center max-w-[85%]">
                            {msg.body}
                          </span>
                        </div>
                      );
                    }
                    const isAdmin = msg.senderRole === 'admin';
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                      >
                        <span className="text-[10px] text-[#8D8BB0] mb-1 px-1">
                          {msg.senderName} · {msg.createdAt.slice(5, 16)}
                        </span>
                        <div
                          className={`max-w-[82%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                            isAdmin
                              ? 'bg-gradient-to-br from-[#00C4DF] to-[#0086FF] text-[#050312] font-medium rounded-br-sm'
                              : 'bg-[#19143B] border border-white/12 text-white rounded-bl-sm'
                          }`}
                        >
                          {msg.body}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Quick Reply Templates */}
                <div className="px-4 py-2.5 bg-[#0D0924] border-t border-white/8 flex items-center gap-1.5 overflow-x-auto">
                  {QUICK_REPLIES.map((qr) => (
                    <button
                      key={qr}
                      type="button"
                      onClick={() => setReplyDraft(qr)}
                      className="shrink-0 text-[11px] px-2.5 py-1.5 rounded-lg bg-white/6 hover:bg-[#00E5FF]/15 border border-white/10 text-[#D3D2E8] hover:text-white cursor-pointer"
                    >
                      {qr.slice(0, 44)}...
                    </button>
                  ))}
                </div>

                {/* Admin Reply Composer */}
                <form
                  onSubmit={(e) => void handleSendAdminReply(e)}
                  className="p-3.5 bg-[#090619] border-t border-white/10 flex items-center gap-2.5"
                >
                  <input
                    type="text"
                    value={replyDraft}
                    onChange={(e) => setReplyDraft(e.target.value)}
                    placeholder="Type a reply to send directly to the customer..."
                    data-testid="admin-chat-reply-input"
                    className="flex-1 h-11 px-4 rounded-xl bg-[#130E30] border border-white/15 text-sm text-white placeholder:text-[#7F7DA3] focus:outline-none focus:border-[#00E5FF]"
                  />
                  <button
                    type="submit"
                    disabled={sendingReply || !replyDraft.trim()}
                    data-testid="admin-chat-reply-send"
                    className="h-11 px-5 rounded-xl vovelle-cta font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Send className="w-4 h-4" /> Send
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: PRODUCTS, VARIANTS & PRICING STUDIO ==================== */}
      {data && tab === 'products' && (
        <AdminProductStudio
          product={data.product}
          storefront={data.storefront || storefront}
          showToast={showToast}
          onSaved={async (nextCfg) => {
            if (nextCfg) setStorefrontConfig(nextCfg);
            await loadOverview();
          }}
        />
      )}

      {/* ==================== TAB 4: STOREFRONT THEME, BANNERS & CMS ==================== */}
      {data && tab === 'customizer' && (
        <AdminStorefrontCustomizer
          storefront={data.storefront || storefront}
          onLivePreview={(nextCfg) => setStorefrontConfig(nextCfg)}
          showToast={showToast}
          onSaved={async (nextCfg) => {
            setStorefrontConfig(nextCfg);
            await loadOverview();
          }}
        />
      )}

      {/* ==================== TAB 5: PAYMENTS & QR ACCOUNTS ==================== */}
      {data && tab === 'payments' && (
        <AdminPaymentSettings
          settings={data.paymentSettings || DEFAULT_PAYMENT_SETTINGS}
          showToast={showToast}
          onSaved={async () => {
            await loadOverview();
          }}
        />
      )}

      {/* Payment Proof Receipt Lightbox */}
      {proofPreviewOrder && proofPreviewOrder.paymentProofUrl && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setProofPreviewOrder(null)}
        >
          <div
            className="max-w-lg w-full rounded-3xl bg-[#100C28] border border-white/15 p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-display font-bold text-base text-white">
                  Payment Proof · {proofPreviewOrder.orderNumber}
                </p>
                {proofPreviewOrder.paymentReference && (
                  <p className="text-xs text-[#00E5FF] font-mono mt-0.5">
                    Ref: {proofPreviewOrder.paymentReference}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setProofPreviewOrder(null)}
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/16 text-white inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-2xl overflow-hidden bg-black border border-white/10 max-h-[65vh] flex items-center justify-center">
              <img
                src={proofPreviewOrder.paymentProofUrl}
                alt={`Payment receipt for ${proofPreviewOrder.orderNumber}`}
                className="max-h-[65vh] w-auto object-contain"
              />
            </div>
            {proofPreviewOrder.paymentStatus !== 'PAID' && (
              <button
                type="button"
                onClick={async () => {
                  const target = proofPreviewOrder;
                  setProofPreviewOrder(null);
                  await runOrderAction(target, 'MARK_PAID');
                }}
                className="w-full h-11 rounded-xl bg-emerald-500 hover:brightness-110 text-[#050312] text-sm font-bold cursor-pointer"
              >
                Confirm Payment Received
              </button>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 4: COUPONS ==================== */}
      {data && tab === 'coupons' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateCoupon}
            className="rounded-2xl p-5 bg-[#100C28] border border-white/10 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="block text-xs text-[#A4A2C2] mb-1">Code</label>
              <input
                type="text"
                required
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="NIGHT20"
                className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/15 text-sm text-white uppercase"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A4A2C2] mb-1">Type</label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as 'percent' | 'fixed')}
                className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/15 text-sm text-white"
              >
                <option value="percent" className="bg-[#070514]">
                  Percent (%)
                </option>
                <option value="fixed" className="bg-[#070514]">
                  Fixed ($)
                </option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#A4A2C2] mb-1">Value</label>
              <input
                type="number"
                required
                min={1}
                value={newVal}
                onChange={(e) => setNewVal(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/15 text-sm text-white tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A4A2C2] mb-1">Min Order ($)</label>
              <input
                type="number"
                min={0}
                value={newMin}
                onChange={(e) => setNewMin(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/15 text-sm text-white tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="h-10 rounded-xl vovelle-cta text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Code
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data.coupons.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl p-5 bg-[#100C28] border border-white/10 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="font-display font-bold text-lg text-white">{c.code}</p>
                  <p className="text-xs text-[#00E5FF] tabular-nums">
                    {c.type === 'percent' ? `${c.value}% off` : `${formatMoneyExact(c.value)} off`}
                    {c.minOrderCents > 0 ? ` · Min ${formatMoneyExact(c.minOrderCents)}` : ''}
                  </p>
                  <p className="text-[11px] text-[#7F7DA3] mt-1">Used {c.usageCount} times</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleToggleCoupon(c.id, !c.active)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      c.active
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-white/10 text-[#A4A2C2]'
                    }`}
                  >
                    {c.active ? 'Active' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${c.code}`}
                    onClick={() => void handleDeleteCoupon(c.id)}
                    className="p-2 rounded-lg text-[#A4A2C2] hover:text-rose-400 hover:bg-white/8 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB 5: REVIEWS ==================== */}
      {data && tab === 'reviews' && (
        <div className="space-y-3">
          {data.reviews.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl p-5 bg-[#100C28] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <p className="font-semibold text-sm text-white">
                  {r.title}{' '}
                  <span className="text-xs font-normal text-[#A4A2C2]">
                    — {r.authorName} ({r.variantName}, {r.rating}★)
                  </span>
                </p>
                <p className="text-xs text-[#B7B5D4]">{r.body}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleToggleReview(r.id, !r.approved)}
                  className={`h-9 px-3.5 rounded-xl text-xs font-semibold cursor-pointer ${
                    r.approved
                      ? 'bg-[#00E5FF]/15 text-[#00E5FF]'
                      : 'bg-white/10 text-[#A4A2C2]'
                  }`}
                >
                  {r.approved ? 'Published' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteReview(r.id)}
                  className="h-9 px-3 rounded-xl bg-rose-500/15 text-rose-300 text-xs font-semibold cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ==================== TAB 6: CONTACT INBOX & NEWSLETTER ==================== */}
      {data && tab === 'inbox' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-3">
            <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[#FF6B2B]" /> Contact Submissions
            </h2>
            {data.messages.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl p-5 bg-[#100C28] border border-white/10 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-white">
                    {m.name} <span className="text-[#A4A2C2] font-normal">({m.email})</span>
                  </p>
                  <select
                    value={m.status}
                    onChange={(e) =>
                      void handleMessageStatus(
                        m.id,
                        e.target.value as 'NEW' | 'REPLIED' | 'ARCHIVED'
                      )
                    }
                    className="h-8 px-2.5 rounded-lg bg-[#070514] border border-white/15 text-xs text-white"
                  >
                    <option value="NEW" className="bg-[#070514]">
                      NEW
                    </option>
                    <option value="REPLIED" className="bg-[#070514]">
                      REPLIED
                    </option>
                    <option value="ARCHIVED" className="bg-[#070514]">
                      ARCHIVED
                    </option>
                  </select>
                </div>
                <p className="text-sm text-[#C6C5DE]">{m.comment}</p>
                <p className="text-[11px] text-[#7F7DA3]">{m.createdAt}</p>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4 space-y-3">
            <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
              <Package className="w-5 h-5 text-[#00E5FF]" /> Newsletter ({data.subscribers.length})
            </h2>
            <div className="rounded-2xl p-4 bg-[#100C28] border border-white/10 divide-y divide-white/8">
              {data.subscribers.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between text-xs">
                  <span className="text-white truncate">{s.email}</span>
                  <span className="text-[#7F7DA3] shrink-0 ml-2">
                    {s.subscribedAt.slice(0, 10)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
