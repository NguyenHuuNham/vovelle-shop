'use client';

import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useStore } from '@/components/StoreProvider';

export default function ContactPage() {
  const { showToast } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, comment }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast(data.error || 'Could not send message.', 'error');
        return;
      }
      setSentMessage(data.message || 'Message received!');
      setName('');
      setEmail('');
      setPhone('');
      setComment('');
      showToast('Message delivered to VOVELLE Support.', 'success');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="max-w-2xl mb-10">
        <h1 className="font-display font-bold text-3xl sm:text-5xl text-white">Contact</h1>
        <p className="text-[#A4A2C2] mt-3 text-base sm:text-lg">
          Sizing help, multi-collar bundle questions, or return requests — drop us a note and our
          team will reply within 24 hours.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 rounded-3xl p-6 sm:p-8 bg-[#100C28] border border-white/12">
          {sentMessage ? (
            <div className="py-10 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#00E5FF]/15 border border-[#00E5FF]/35 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7 text-[#00E5FF]" />
              </div>
              <h2 className="font-display font-bold text-2xl text-white">Message sent!</h2>
              <p className="text-sm text-[#C6C5DE] max-w-md mx-auto">{sentMessage}</p>
              <button
                type="button"
                onClick={() => setSentMessage(null)}
                className="h-10 px-5 rounded-xl bg-white/10 hover:bg-white/16 text-xs font-semibold text-white cursor-pointer"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                    Email *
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
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Phone number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Comment *
                </label>
                <textarea
                  required
                  rows={5}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Order number, dog breed, or question..."
                  className="w-full p-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white focus:outline-none focus:border-[#00E5FF]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="h-12 px-8 rounded-xl vovelle-cta font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Sending...' : 'Send'}
              </button>
            </form>
          )}
        </div>

        <aside className="lg:col-span-5 rounded-3xl p-6 sm:p-8 bg-[#100C28] border border-white/12 space-y-5">
          <h2 className="font-display font-bold text-xl text-white">Direct channels</h2>
          <div className="space-y-4 text-sm text-[#C6C5DE]">
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#00E5FF] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">Email Support</p>
                <p className="text-[#A4A2C2]">support@vovelle.shop</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-[#FF6B2B] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">Toll-Free Support</p>
                <p className="text-[#A4A2C2]">+1 (800) 706-1852 · Mon–Fri 9am–6pm PST</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#00E5FF] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">Returns & Fulfillment Hub</p>
                <p className="text-[#A4A2C2]">
                  1175 Avocado Ave, Ste 101 #A11
                  <br />
                  El Cajon, CA 92020, USA
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
