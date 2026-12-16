import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { POLICIES, POLICY_LIST } from '@/lib/policies';

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = POLICIES[slug];
  if (!doc) {
    notFound();
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Sidebar Nav */}
      <aside className="lg:col-span-3 rounded-2xl p-4 bg-[#100C28] border border-white/10 space-y-1">
        <p className="px-3 py-2 text-xs font-semibold text-[#A4A2C2]">VOVELLE Policies</p>
        {POLICY_LIST.map((p) => {
          const active = p.slug === doc.slug;
          return (
            <Link
              key={p.slug}
              href={`/policies/${p.slug}`}
              className={`block px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                active
                  ? 'bg-white/12 text-[#00E5FF]'
                  : 'text-[#C6C5DE] hover:bg-white/6 hover:text-white'
              }`}
            >
              {p.title}
            </Link>
          );
        })}
      </aside>

      {/* Document Body */}
      <article className="lg:col-span-9 rounded-3xl p-6 sm:p-10 bg-[#100C28] border border-white/12 space-y-8">
        <header className="pb-6 border-b border-white/10">
          <p className="text-xs text-[#00E5FF] font-semibold">Last updated: {doc.updatedAt}</p>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-white mt-2">
            {doc.title}
          </h1>
          <p className="text-sm sm:text-base text-[#A4A2C2] mt-2.5">{doc.summary}</p>
        </header>

        <div className="space-y-7">
          {doc.sections.map((sec) => (
            <section key={sec.heading} className="space-y-2.5">
              <h2 className="font-display font-bold text-xl text-white">{sec.heading}</h2>
              {sec.paragraphs.map((p, idx) => (
                <p key={idx} className="text-sm sm:text-base text-[#C6C5DE] leading-relaxed">
                  {p}
                </p>
              ))}
            </section>
          ))}
        </div>
      </article>
    </div>
  );
}
