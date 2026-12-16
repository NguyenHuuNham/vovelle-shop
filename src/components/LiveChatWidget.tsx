'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  CheckCircle2,
  MessageCircle,
  Minimize2,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import type { ChatMessageRecord, ChatSessionRecord } from '@/lib/types';
import { useStore } from './StoreProvider';

const STORAGE_KEY = 'vovelle_live_chat_sid';

const QUICK_TOPICS = [
  'Check my order approval & shipping status',
  'Will the collar fit my dog breed?',
  'Questions about 2–3 collar bundles + Free Goodie Bag',
  'Change my wing design before dispatch',
];

export function LiveChatWidget() {
  const pathname = usePathname();
  const { user, showToast, storefront } = useStore();

  const [open, setOpen] = useState(false);
  const [session, setSession] = useState<ChatSessionRecord | null>(null);
  const [messages, setMessages] = useState<ChatMessageRecord[]>([]);
  const [loadingInit, setLoadingInit] = useState(false);

  // Start chat form
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [initialMessage, setInitialMessage] = useState('');

  // Active chat composer
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const endRef = useRef<HTMLDivElement>(null);

  // Prefill from logged-in customer (skip admin accounts)
  useEffect(() => {
    if (!user || user.role === 'admin') return;
    setCustomerName((prev) => prev || user.fullName);
    setCustomerEmail((prev) => prev || user.email);
  }, [user]);

  const fetchThread = useCallback(async (sid: string, markRead: boolean) => {
    if (!sid) return;
    try {
      const res = await fetch(
        `/api/chat/messages?sessionId=${encodeURIComponent(sid)}&markRead=${markRead ? 'true' : 'false'}`,
        { cache: 'no-store' }
      );
      if (!res.ok) return;
      const data = (await res.json()) as {
        session: ChatSessionRecord | null;
        messages: ChatMessageRecord[];
      };
      if (data.session) {
        setSession(data.session);
        setMessages(data.messages || []);
      } else {
        localStorage.removeItem(STORAGE_KEY);
        setSession(null);
        setMessages([]);
      }
    } catch {
      // ignore transient network hiccup
    }
  }, []);

  // Load existing chat session on mount
  useEffect(() => {
    if (pathname.startsWith('/admin')) return;
    const savedSid = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) || '' : '';
    if (savedSid) {
      void fetchThread(savedSid, false);
    } else {
      void (async () => {
        try {
          const res = await fetch('/api/chat/session', { cache: 'no-store' });
          if (res.ok) {
            const data = (await res.json()) as {
              session: ChatSessionRecord | null;
              messages: ChatMessageRecord[];
            };
            if (data.session) {
              localStorage.setItem(STORAGE_KEY, data.session.id);
              setSession(data.session);
              setMessages(data.messages || []);
            }
          }
        } catch {
          // silent
        }
      })();
    }
  }, [pathname, fetchThread]);

  // Poll live updates: every 2.5s while open, every 10s when minimized
  useEffect(() => {
    if (pathname.startsWith('/admin') || !session?.id) return;
    if (open) {
      void fetchThread(session.id, true);
    }
    const interval = setInterval(
      () => {
        void fetchThread(session.id, open);
      },
      open ? 2500 : 10000
    );
    return () => clearInterval(interval);
  }, [pathname, session?.id, open, fetchThread]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, open]);

  if (pathname.startsWith('/admin')) return null;

  const unreadCount = session?.unreadCustomer ?? 0;

  const handleStartChat = async (e: React.FormEvent, customMessage?: string) => {
    e.preventDefault();
    const msg = (customMessage ?? initialMessage).trim();
    if (!msg) return;
    setLoadingInit(true);
    try {
      const res = await fetch('/api/chat/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim() || 'VOVELLE Guest',
          customerEmail: customerEmail.trim(),
          orderNumber: orderNumber.trim(),
          initialMessage: msg,
        }),
      });
      const data = (await res.json()) as {
        session?: ChatSessionRecord;
        messages?: ChatMessageRecord[];
        error?: string;
      };
      if (!res.ok || !data.session) {
        showToast(data.error || 'Could not start live chat.', 'error');
        return;
      }
      localStorage.setItem(STORAGE_KEY, data.session.id);
      setSession(data.session);
      setMessages(data.messages || []);
      setInitialMessage('');
    } finally {
      setLoadingInit(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !draft.trim() || sending) return;
    const text = draft.trim();
    setDraft('');
    setSending(true);
    try {
      const res = await fetch('/api/chat/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: session.id, message: text }),
      });
      const data = (await res.json()) as {
        session?: ChatSessionRecord;
        message?: ChatMessageRecord;
        error?: string;
      };
      if (!res.ok || !data.message) {
        setDraft(text);
        showToast(data.error || 'Failed to send message.', 'error');
        return;
      }
      if (data.session) setSession(data.session);
      setMessages((prev) => [...prev, data.message!]);
    } finally {
      setSending(false);
    }
  };

  const handleResetSession = () => {
    localStorage.removeItem(STORAGE_KEY);
    setSession(null);
    setMessages([]);
    setDraft('');
  };

  if (pathname?.startsWith('/admin') || !storefront.visibility.showLiveChat) {
    return null;
  }

  return (
    <div className="fixed bottom-[86px] right-4 sm:bottom-[74px] sm:right-6 z-[70]">
      {/* Floating Chat Trigger Bubble */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          data-testid="live-chat-trigger"
          aria-label="Open VOVELLE Live Support Chat"
          className="group relative h-14 px-4 sm:px-5 rounded-full bg-gradient-to-r from-[#130D36] via-[#1B134D] to-[#130D36] border border-[#00E5FF]/45 shadow-[0_12px_35px_rgba(0,229,255,0.28)] hover:shadow-[0_14px_40px_rgba(0,229,255,0.45)] flex items-center gap-2.5 text-white transition-all hover:-translate-y-0.5 cursor-pointer"
        >
          <span className="relative flex h-3 w-3 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00E5FF] opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-[#00E5FF]" />
          </span>
          <MessageCircle className="w-5 h-5 text-[#00E5FF]" />
          <span className="font-display font-bold text-sm hidden sm:inline">Live Support</span>
          {unreadCount > 0 && (
            <span
              data-testid="live-chat-unread-badge"
              className="absolute -top-1.5 -right-1.5 min-w-[22px] h-[22px] px-1.5 rounded-full bg-gradient-to-r from-[#FF6B2B] to-[#FF3B4E] text-[11px] font-bold text-white flex items-center justify-center shadow-lg tabular-nums"
            >
              {unreadCount}
            </span>
          )}
        </button>
      )}

      {/* Expanded Live Chat Window */}
      {open && (
        <section
          role="dialog"
          aria-label="VOVELLE Live Chat Support"
          data-testid="live-chat-window"
          className="w-[calc(100vw-2rem)] sm:w-[390px] h-[min(560px,calc(100vh-8rem))] rounded-3xl bg-[#0C0920]/98 backdrop-blur-2xl border border-[#00E5FF]/35 shadow-[0_24px_80px_rgba(0,0,0,0.75)] flex flex-col overflow-hidden"
        >
          {/* Header */}
          <header className="px-4 py-3.5 bg-gradient-to-r from-[#17113E] via-[#1E154D] to-[#130D36] border-b border-white/12 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative shrink-0">
                <img
                  src={storefront.brand.emblemUrl}
                  alt={`${storefront.brand.name} Support`}
                  className="w-9 h-9 rounded-xl object-cover border border-[#00E5FF]/40"
                />
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-[#17113E]" />
              </div>
              <div className="min-w-0">
                <p className="font-display font-bold text-sm text-white truncate">
                  {storefront.brand.name} Live Support
                </p>
                <p className="text-[11px] text-[#00E5FF] truncate">
                  Online · Replies directly from our team
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {session && (
                <button
                  type="button"
                  title="Start a new conversation"
                  onClick={handleResetSession}
                  className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#A4A2C2] hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                aria-label="Close chat"
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#A4A2C2] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <Minimize2 className="w-4 h-4 sm:hidden" />
                <X className="w-4 h-4 hidden sm:block" />
              </button>
            </div>
          </header>

          {/* Body: New Conversation Form OR Active Message Stream */}
          {!session ? (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="p-3.5 rounded-2xl bg-[#151038] border border-white/10 text-xs text-[#D3D2E8] leading-relaxed">
                <p className="font-semibold text-white flex items-center gap-1.5 mb-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#00E5FF]" /> Need help with sizing or an
                  order?
                </p>
                Start a live conversation below to chat directly with VOVELLE customer care.
              </div>

              {/* Quick Topic Pills */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-[#A4A2C2]">Quick topics:</p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_TOPICS.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => setInitialMessage(topic)}
                      className="text-left text-[11px] px-2.5 py-1.5 rounded-xl bg-white/6 hover:bg-[#00E5FF]/15 border border-white/10 hover:border-[#00E5FF]/40 text-[#E5E4F5] transition-colors cursor-pointer"
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={(e) => void handleStartChat(e)} className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-[#A4A2C2] mb-1">Your name *</label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Jordan"
                      data-testid="chat-start-name"
                      className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-white focus:outline-none focus:border-[#00E5FF]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#A4A2C2] mb-1">
                      Order # (optional)
                    </label>
                    <input
                      type="text"
                      value={orderNumber}
                      onChange={(e) => setOrderNumber(e.target.value)}
                      placeholder="VVL-2026-..."
                      data-testid="chat-start-order"
                      className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-white uppercase focus:outline-none focus:border-[#00E5FF]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-[#A4A2C2] mb-1">Email (optional)</label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-white focus:outline-none focus:border-[#00E5FF]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-[#A4A2C2] mb-1">Message *</label>
                  <textarea
                    required
                    rows={3}
                    value={initialMessage}
                    onChange={(e) => setInitialMessage(e.target.value)}
                    placeholder="How can we help you today?"
                    data-testid="chat-start-message"
                    className="w-full p-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-white focus:outline-none focus:border-[#00E5FF]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loadingInit}
                  data-testid="chat-start-submit"
                  className="w-full h-11 rounded-xl vovelle-cta font-semibold text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {loadingInit ? 'Connecting...' : 'Start live chat'}
                </button>
              </form>
            </div>
          ) : (
            <>
              {/* Active Thread Meta Strip */}
              <div className="px-4 py-2 bg-[#130E30] border-b border-white/8 flex items-center justify-between text-[11px] text-[#A4A2C2]">
                <span className="truncate">
                  <strong className="text-white">{session.customerName}</strong>
                  {session.orderNumber ? ` · Order ${session.orderNumber}` : ''}
                </span>
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${
                    session.status === 'RESOLVED' ? 'text-emerald-400' : 'text-[#00E5FF]'
                  }`}
                >
                  {session.status === 'RESOLVED' && <CheckCircle2 className="w-3 h-3" />}
                  {session.status === 'RESOLVED' ? 'Resolved' : 'Open'}
                </span>
              </div>

              {/* Message Feed */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map((msg) => {
                  if (msg.senderRole === 'system') {
                    return (
                      <div key={msg.id} className="flex justify-center">
                        <div className="px-3 py-1.5 rounded-xl bg-[#00E5FF]/10 border border-[#00E5FF]/25 text-[11px] text-[#C8F8FF] text-center max-w-[90%] leading-relaxed">
                          {msg.body}
                        </div>
                      </div>
                    );
                  }

                  const isCustomer = msg.senderRole === 'customer';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isCustomer ? 'items-end' : 'items-start'}`}
                    >
                      <span className="text-[10px] text-[#8D8BB0] mb-1 px-1">
                        {isCustomer ? 'You' : msg.senderName} · {msg.createdAt.slice(11, 16)}
                      </span>
                      <div
                        className={`max-w-[84%] px-3.5 py-2.5 rounded-2xl text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap break-words ${
                          isCustomer
                            ? 'bg-gradient-to-br from-[#FF6B2B] to-[#FF3B4E] text-white rounded-br-sm'
                            : 'bg-[#19143B] border border-white/12 text-white rounded-bl-sm'
                        }`}
                      >
                        {msg.body}
                      </div>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>

              {/* Live Composer */}
              <form
                onSubmit={handleSendMessage}
                className="p-3 bg-[#090619] border-t border-white/10 flex items-center gap-2 shrink-0"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message..."
                  data-testid="chat-composer-input"
                  className="flex-1 h-10 px-3.5 rounded-xl bg-[#130E30] border border-white/12 text-xs sm:text-sm text-white placeholder:text-[#7F7DA3] focus:outline-none focus:border-[#00E5FF]"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  data-testid="chat-composer-send"
                  aria-label="Send message"
                  className="w-10 h-10 rounded-xl vovelle-cta inline-flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </section>
      )}
    </div>
  );
}
