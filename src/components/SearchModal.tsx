'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, FileText, HelpCircle, Search, Sparkles, X } from 'lucide-react';
import type { ProductVariant } from '@/lib/types';
import { useStore } from './StoreProvider';

interface SearchResults {
  variants: ProductVariant[];
  faqs: { q: string; a: string }[];
  pages: { title: string; href: string; kind: string }[];
}

export function SearchModal() {
  const { searchOpen, setSearchOpen } = useStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResults | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!searchOpen) return;
    setTimeout(() => inputRef.current?.focus(), 40);
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, {
          signal: ctrl.signal,
        });
        if (res.ok) {
          setResults((await res.json()) as SearchResults);
        }
      } catch {
        // aborted
      }
    }, 140);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query, searchOpen]);

  if (!searchOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search store"
      className="fixed inset-0 z-[85] flex items-start justify-center pt-16 sm:pt-24 px-4"
    >
      <div
        onClick={() => setSearchOpen(false)}
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
      />
      <div className="relative z-10 w-full max-w-2xl rounded-2xl bg-[#0F0B28] border border-white/15 shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 sm:px-5 h-14 border-b border-white/10">
          <Search className="w-5 h-5 text-[#00E5FF] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search wing designs (Red Devil, Blue Angel...), sizing, shipping..."
            className="flex-1 bg-transparent text-sm sm:text-base text-white placeholder:text-[#7F7DA3] focus:outline-none"
          />
          <button
            type="button"
            aria-label="Close search"
            onClick={() => setSearchOpen(false)}
            className="p-1.5 rounded-lg text-[#A4A2C2] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto p-4 sm:p-5 space-y-5">
          {results && results.variants.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-[#A4A2C2] mb-2.5 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#00E5FF]" /> Wing Designs
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {results.variants.map((v) => (
                  <Link
                    key={v.id}
                    href={`/products/vovelle-projector-kit?design=${encodeURIComponent(v.name)}`}
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/8 transition-colors"
                  >
                    <img
                      src={v.imageUrl}
                      alt={v.name}
                      className="w-12 h-12 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: v.accentHex }}
                        />
                        {v.name}
                      </p>
                      <p className="text-xs text-[#A4A2C2] truncate">{v.tagline}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {results && results.faqs.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-[#A4A2C2] mb-2 flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-[#FF6B2B]" /> Quick Answers
              </p>
              <div className="space-y-2">
                {results.faqs.map((f) => (
                  <Link
                    key={f.q}
                    href="/products/vovelle-projector-kit#faq"
                    onClick={() => setSearchOpen(false)}
                    className="block p-3 rounded-xl bg-white/4 hover:bg-white/8 border border-white/6"
                  >
                    <p className="text-sm font-semibold text-white">{f.q}</p>
                    <p className="text-xs text-[#A4A2C2] mt-1 line-clamp-2">{f.a}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {results && results.pages.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-[#A4A2C2] mb-2 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#A4A2C2]" /> Pages & Policies
              </p>
              <div className="space-y-1">
                {results.pages.map((p) => (
                  <Link
                    key={p.href}
                    href={p.href}
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-white/8 text-sm text-white/90"
                  >
                    <span>{p.title}</span>
                    <span className="inline-flex items-center gap-1 text-xs text-[#A4A2C2]">
                      {p.kind} <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {results &&
            results.variants.length === 0 &&
            results.faqs.length === 0 &&
            results.pages.length === 0 && (
              <p className="text-sm text-[#A4A2C2] text-center py-6">
                No matches for &ldquo;{query}&rdquo;. Try searching Red Devil, waterproof, leash, or
                shipping.
              </p>
            )}
        </div>
      </div>
    </div>
  );
}
