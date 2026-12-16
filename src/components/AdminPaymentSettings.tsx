'use client';

import React, { useEffect, useState } from 'react';
import {
  Building2,
  CreditCard,
  Lock,
  QrCode,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  Wallet,
} from 'lucide-react';
import type { PaymentMethodId, PaymentSettingsConfig } from '@/lib/types';
import { fileToOptimizedDataUrl } from '@/lib/image-upload';

interface AdminPaymentSettingsProps {
  settings: PaymentSettingsConfig;
  onSaved: (next: PaymentSettingsConfig) => Promise<void>;
  showToast: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

export function AdminPaymentSettings({
  settings,
  onSaved,
  showToast,
}: AdminPaymentSettingsProps) {
  const [draft, setDraft] = useState<PaymentSettingsConfig>(settings);
  const [subTab, setSubTab] = useState<'paypal' | 'bank' | 'custom' | 'card'>('paypal');
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSave = async () => {
    // Client-side pre-check on PayPal URL so Admin gets immediate feedback
    const link = draft.paypal.paypalLink.trim();
    if (link) {
      try {
        const u = new URL(link);
        const host = u.hostname.toLowerCase();
        if (
          u.protocol !== 'https:' ||
          !['paypal.me', 'www.paypal.me', 'paypal.com', 'www.paypal.com'].includes(host)
        ) {
          showToast(
            'PayPal link must be a valid https://paypal.me/... or https://www.paypal.com/... URL.',
            'error'
          );
          return;
        }
      } catch {
        showToast('Invalid PayPal link URL format.', 'error');
        return;
      }
    }

    setSaving(true);
    try {
      const res = await fetch('/api/admin/payment-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings: draft }),
      });
      const json = (await res.json()) as { settings?: PaymentSettingsConfig; error?: string };
      if (!res.ok || !json.settings) {
        showToast(json.error || 'Could not save payment settings.', 'error');
        return;
      }
      setDraft(json.settings);
      showToast('Payment methods & QR receiving accounts saved securely!', 'success');
      await onSaved(json.settings);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      const res = await fetch('/api/admin/payment-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reset: true }),
      });
      const json = (await res.json()) as { settings?: PaymentSettingsConfig; error?: string };
      if (!res.ok || !json.settings) {
        showToast(json.error || 'Could not reset payment settings.', 'error');
        return;
      }
      setDraft(json.settings);
      showToast('Payment settings cleared to safe defaults.', 'info');
      await onSaved(json.settings);
    } finally {
      setResetting(false);
    }
  };

  const handleQrUpload = async (
    file: File | undefined,
    apply: (dataUrl: string) => void
  ) => {
    if (!file) return;
    try {
      const dataUrl = await fileToOptimizedDataUrl(file, 720);
      apply(dataUrl);
      showToast('QR image loaded into draft — click Save Payment Settings to publish.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to process QR image.', 'error');
    }
  };

  const methodTabs = [
    {
      id: 'paypal',
      label: 'PayPal & PayPal QR',
      enabled: draft.paypal.enabled,
      icon: QrCode,
    },
    {
      id: 'bank',
      label: 'Bank Transfer & QR',
      enabled: draft.bankTransfer.enabled,
      icon: Building2,
    },
    {
      id: 'custom',
      label: 'Wallet / Custom QR',
      enabled: draft.customQr.enabled,
      icon: Wallet,
    },
    {
      id: 'card',
      label: 'Credit / Debit Card',
      enabled: draft.card.enabled,
      icon: CreditCard,
    },
  ] as const;

  return (
    <div className="space-y-6" data-testid="admin-payment-settings">
      {/* Top Action Bar */}
      <div className="rounded-3xl p-4 sm:p-5 bg-[#100C28] border border-[#00E5FF]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-lg sm:text-xl text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#00E5FF]" /> Payment Accounts &amp; QR Checkout
            Settings
          </h2>
          <p className="text-xs text-[#A4A2C2] mt-0.5">
            Configure PayPal QR, Bank Transfer QR, Custom Wallet QR, and Card checkout options.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={resetting}
            onClick={() => void handleReset()}
            className="h-10 px-4 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-semibold text-[#D3D2E8] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {resetting ? 'Clearing...' : 'Reset Defaults'}
          </button>
          <button
            type="button"
            disabled={saving}
            data-testid="save-payment-settings-btn"
            onClick={() => void handleSave()}
            className="h-10 px-5 rounded-xl vovelle-cta text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Payment Settings'}
          </button>
        </div>
      </div>

      {/* Security Architecture Assurance Banner */}
      <div className="rounded-2xl p-4 bg-emerald-500/8 border border-emerald-400/25 flex items-start gap-3">
        <Lock className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
        <div className="text-xs text-emerald-100/90 space-y-1">
          <p className="font-semibold text-emerald-300">Private &amp; Scoped Payment Storage</p>
          <p className="text-[#C6C5DE] leading-relaxed">
            Receiving accounts and QR codes are stored exclusively in the private database, never
            embedded in source code or public page HTML, and delivered only to active checkout
            sessions with <code className="text-emerald-200">no-store, private</code> headers.
            Disabled methods and internal admin notes are stripped automatically before reaching any
            shopper.
          </p>
        </div>
      </div>

      {/* Global Checkout Rules */}
      <div className="rounded-3xl p-5 bg-[#100C28] border border-white/10 grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
            Default Checkout Method
          </label>
          <select
            value={draft.defaultMethodId}
            onChange={(e) =>
              setDraft((p) => ({ ...p, defaultMethodId: e.target.value as PaymentMethodId }))
            }
            className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
          >
            <option value="paypal_qr" className="bg-[#070514]">
              PayPal / PayPal QR
            </option>
            <option value="bank_transfer" className="bg-[#070514]">
              Bank Transfer / QR
            </option>
            <option value="custom_qr" className="bg-[#070514]">
              Instant Wallet / Custom QR
            </option>
            <option value="card" className="bg-[#070514]">
              Credit / Debit Card
            </option>
          </select>
        </div>

        <div className="lg:col-span-2 flex flex-col justify-between gap-2">
          <label className="block text-xs font-medium text-[#A4A2C2]">
            Checkout Payment Notice (visible to shoppers)
          </label>
          <input
            type="text"
            value={draft.checkoutNotice}
            onChange={(e) => setDraft((p) => ({ ...p, checkoutNotice: e.target.value }))}
            className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
          />
        </div>

        <label className="lg:col-span-3 flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#0A071E] border border-white/10 cursor-pointer">
          <div>
            <p className="text-xs font-semibold text-white">
              Require Transaction Reference or Payment Receipt at Checkout
            </p>
            <p className="text-[11px] text-[#A4A2C2]">
              When OFF, shoppers can either attach proof at checkout or submit it on the Order
              Confirmation page right after placing their order.
            </p>
          </div>
          <input
            type="checkbox"
            checked={draft.requirePaymentProof}
            onChange={(e) => setDraft((p) => ({ ...p, requirePaymentProof: e.target.checked }))}
            className="w-4 h-4 accent-[#00E5FF] cursor-pointer shrink-0"
          />
        </label>
      </div>

      {/* Method Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        {methodTabs.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              data-testid={`payment-subtab-${t.id}`}
              onClick={() => setSubTab(t.id)}
              className={`h-10 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                active
                  ? 'bg-white text-[#070514]'
                  : 'bg-[#100C28] border border-white/10 text-[#C6C5DE] hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
              <span
                className={`w-2 h-2 rounded-full ${
                  t.enabled ? 'bg-emerald-400' : 'bg-white/25'
                }`}
                title={t.enabled ? 'Enabled' : 'Disabled'}
              />
            </button>
          );
        })}
      </div>

      {/* 1. PAYPAL & PAYPAL QR */}
      {subTab === 'paypal' && (
        <div className="rounded-3xl p-5 sm:p-6 bg-[#100C28] border border-white/10 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <h3 className="font-display font-bold text-lg text-white">
                PayPal &amp; PayPal QR Configuration
              </h3>
              <p className="text-xs text-[#A4A2C2]">
                Upload your PayPal QR code and add your PayPal handle or official PayPal.me link.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0A071E] border border-white/12 cursor-pointer">
              <input
                type="checkbox"
                data-testid="paypal-enabled-toggle"
                checked={draft.paypal.enabled}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, paypal: { ...p.paypal, enabled: e.target.checked } }))
                }
                className="w-4 h-4 accent-[#00E5FF]"
              />
              <span className="text-xs font-semibold text-white">
                {draft.paypal.enabled ? 'Enabled at Checkout' : 'Disabled'}
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Display Label
                </label>
                <input
                  type="text"
                  value={draft.paypal.label}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, paypal: { ...p.paypal, label: e.target.value } }))
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Account Holder / Business Name
                </label>
                <input
                  type="text"
                  data-testid="paypal-account-name-input"
                  value={draft.paypal.accountName}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      paypal: { ...p.paypal, accountName: e.target.value },
                    }))
                  }
                  placeholder="e.g. VOVELLE LLC"
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  PayPal Receiving Email
                </label>
                <input
                  type="email"
                  data-testid="paypal-email-input"
                  autoComplete="off"
                  value={draft.paypal.paypalEmail}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      paypal: { ...p.paypal, paypalEmail: e.target.value },
                    }))
                  }
                  placeholder="payments@yourdomain.com"
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  PayPal @Handle (optional)
                </label>
                <input
                  type="text"
                  data-testid="paypal-handle-input"
                  value={draft.paypal.paypalHandle}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      paypal: { ...p.paypal, paypalHandle: e.target.value },
                    }))
                  }
                  placeholder="@vovelleshop"
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Official PayPal.me / PayPal Payment Link (optional · https://paypal.me/...)
                </label>
                <input
                  type="url"
                  data-testid="paypal-link-input"
                  value={draft.paypal.paypalLink}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      paypal: { ...p.paypal, paypalLink: e.target.value },
                    }))
                  }
                  placeholder="https://paypal.me/yourhandle"
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Customer Instructions
                </label>
                <textarea
                  rows={3}
                  value={draft.paypal.instructions}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      paypal: { ...p.paypal, instructions: e.target.value },
                    }))
                  }
                  className="w-full p-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-white"
                />
              </div>
            </div>

            {/* PayPal QR Uploader + Scannable Preview */}
            <div className="lg:col-span-5 rounded-2xl p-4 bg-[#0A071E] border border-white/10 flex flex-col items-center justify-between gap-4">
              <div className="w-full flex items-center justify-between">
                <span className="text-xs font-semibold text-white">PayPal QR Code Image</span>
                {draft.paypal.qrImageUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({ ...p, paypal: { ...p.paypal, qrImageUrl: '' } }))
                    }
                    className="text-[11px] text-rose-300 hover:text-rose-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Remove
                  </button>
                )}
              </div>

              {draft.paypal.qrImageUrl ? (
                <div className="p-3 rounded-2xl bg-white shadow-xl">
                  <img
                    src={draft.paypal.qrImageUrl}
                    alt="PayPal QR preview"
                    className="w-48 h-48 object-contain"
                  />
                </div>
              ) : (
                <div className="w-48 h-48 rounded-2xl border-2 border-dashed border-white/15 flex flex-col items-center justify-center text-center p-4 text-[#7F7DA3]">
                  <QrCode className="w-10 h-10 mb-2 opacity-60" />
                  <p className="text-xs">No PayPal QR uploaded yet</p>
                </div>
              )}

              <div className="w-full space-y-2">
                <label className="w-full h-10 rounded-xl bg-white/10 hover:bg-white/16 border border-white/12 text-xs font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer">
                  <Upload className="w-4 h-4 text-[#00E5FF]" /> Upload PayPal QR from Device
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      void handleQrUpload(e.target.files?.[0], (url) =>
                        setDraft((p) => ({ ...p, paypal: { ...p.paypal, qrImageUrl: url } }))
                      )
                    }
                  />
                </label>
                <input
                  type="text"
                  value={draft.paypal.qrImageUrl}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, paypal: { ...p.paypal, qrImageUrl: e.target.value } }))
                  }
                  placeholder="Or paste HTTPS QR image URL..."
                  className="w-full h-9 px-3 rounded-xl bg-[#070514] border border-white/10 text-[11px] text-[#C6C5DE]"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. BANK TRANSFER & QR */}
      {subTab === 'bank' && (
        <div className="rounded-3xl p-5 sm:p-6 bg-[#100C28] border border-white/10 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <h3 className="font-display font-bold text-lg text-white">
                Bank Transfer &amp; Bank QR Configuration
              </h3>
              <p className="text-xs text-[#A4A2C2]">
                Configure bank details and upload your instant bank transfer QR code.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0A071E] border border-white/12 cursor-pointer">
              <input
                type="checkbox"
                data-testid="bank-enabled-toggle"
                checked={draft.bankTransfer.enabled}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    bankTransfer: { ...p.bankTransfer, enabled: e.target.checked },
                  }))
                }
                className="w-4 h-4 accent-[#00E5FF]"
              />
              <span className="text-xs font-semibold text-white">
                {draft.bankTransfer.enabled ? 'Enabled at Checkout' : 'Disabled'}
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Display Label
                </label>
                <input
                  type="text"
                  value={draft.bankTransfer.label}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      bankTransfer: { ...p.bankTransfer, label: e.target.value },
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Bank Name
                </label>
                <input
                  type="text"
                  data-testid="bank-name-input"
                  value={draft.bankTransfer.bankName}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      bankTransfer: { ...p.bankTransfer, bankName: e.target.value },
                    }))
                  }
                  placeholder="e.g. Chase Bank / Vietcombank / Wise"
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Account Holder Name
                </label>
                <input
                  type="text"
                  data-testid="bank-holder-input"
                  value={draft.bankTransfer.accountHolder}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      bankTransfer: { ...p.bankTransfer, accountHolder: e.target.value },
                    }))
                  }
                  placeholder="Full legal or business name"
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Account Number / IBAN
                </label>
                <input
                  type="text"
                  data-testid="bank-account-input"
                  autoComplete="off"
                  value={draft.bankTransfer.accountNumber}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      bankTransfer: { ...p.bankTransfer, accountNumber: e.target.value },
                    }))
                  }
                  placeholder="Account number or IBAN"
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Routing / SWIFT / BIC (optional)
                </label>
                <input
                  type="text"
                  value={draft.bankTransfer.routingOrSwift}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      bankTransfer: { ...p.bankTransfer, routingOrSwift: e.target.value },
                    }))
                  }
                  placeholder="SWIFT / Routing code"
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Transfer Memo Template
                </label>
                <input
                  type="text"
                  value={draft.bankTransfer.transferMemoTemplate}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      bankTransfer: { ...p.bankTransfer, transferMemoTemplate: e.target.value },
                    }))
                  }
                  placeholder="VOVELLE {ORDER_NUMBER}"
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Customer Transfer Instructions
                </label>
                <textarea
                  rows={3}
                  value={draft.bankTransfer.instructions}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      bankTransfer: { ...p.bankTransfer, instructions: e.target.value },
                    }))
                  }
                  className="w-full p-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-white"
                />
              </div>
            </div>

            {/* Bank QR Uploader */}
            <div className="lg:col-span-5 rounded-2xl p-4 bg-[#0A071E] border border-white/10 flex flex-col items-center justify-between gap-4">
              <div className="w-full flex items-center justify-between">
                <span className="text-xs font-semibold text-white">Bank Transfer QR Code</span>
                {draft.bankTransfer.qrImageUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        bankTransfer: { ...p.bankTransfer, qrImageUrl: '' },
                      }))
                    }
                    className="text-[11px] text-rose-300 hover:text-rose-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Remove
                  </button>
                )}
              </div>

              {draft.bankTransfer.qrImageUrl ? (
                <div className="p-3 rounded-2xl bg-white shadow-xl">
                  <img
                    src={draft.bankTransfer.qrImageUrl}
                    alt="Bank Transfer QR preview"
                    className="w-48 h-48 object-contain"
                  />
                </div>
              ) : (
                <div className="w-48 h-48 rounded-2xl border-2 border-dashed border-white/15 flex flex-col items-center justify-center text-center p-4 text-[#7F7DA3]">
                  <QrCode className="w-10 h-10 mb-2 opacity-60" />
                  <p className="text-xs">No Bank QR uploaded yet</p>
                </div>
              )}

              <div className="w-full space-y-2">
                <label className="w-full h-10 rounded-xl bg-white/10 hover:bg-white/16 border border-white/12 text-xs font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer">
                  <Upload className="w-4 h-4 text-[#00E5FF]" /> Upload Bank QR from Device
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      void handleQrUpload(e.target.files?.[0], (url) =>
                        setDraft((p) => ({
                          ...p,
                          bankTransfer: { ...p.bankTransfer, qrImageUrl: url },
                        }))
                      )
                    }
                  />
                </label>
                <input
                  type="text"
                  value={draft.bankTransfer.qrImageUrl}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      bankTransfer: { ...p.bankTransfer, qrImageUrl: e.target.value },
                    }))
                  }
                  placeholder="Or paste HTTPS QR image URL..."
                  className="w-full h-9 px-3 rounded-xl bg-[#070514] border border-white/10 text-[11px] text-[#C6C5DE]"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. CUSTOM WALLET / QR (Zelle, Venmo, Wise, Crypto, etc.) */}
      {subTab === 'custom' && (
        <div className="rounded-3xl p-5 sm:p-6 bg-[#100C28] border border-white/10 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <h3 className="font-display font-bold text-lg text-white">
                Instant Wallet / Custom QR Method
              </h3>
              <p className="text-xs text-[#A4A2C2]">
                Optional extra transfer option for Zelle, Venmo, Cash App, Wise, or USDT/Crypto QR.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0A071E] border border-white/12 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.customQr.enabled}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    customQr: { ...p.customQr, enabled: e.target.checked },
                  }))
                }
                className="w-4 h-4 accent-[#00E5FF]"
              />
              <span className="text-xs font-semibold text-white">
                {draft.customQr.enabled ? 'Enabled at Checkout' : 'Disabled'}
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Display Label
                </label>
                <input
                  type="text"
                  value={draft.customQr.label}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, customQr: { ...p.customQr, label: e.target.value } }))
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Provider Name (e.g. Zelle, Venmo, Wise, USDT)
                </label>
                <input
                  type="text"
                  value={draft.customQr.providerName}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      customQr: { ...p.customQr, providerName: e.target.value },
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Account Holder
                </label>
                <input
                  type="text"
                  value={draft.customQr.accountHolder}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      customQr: { ...p.customQr, accountHolder: e.target.value },
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Account Handle / Email / Wallet Address
                </label>
                <input
                  type="text"
                  autoComplete="off"
                  value={draft.customQr.accountIdentifier}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      customQr: { ...p.customQr, accountIdentifier: e.target.value },
                    }))
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                  Customer Instructions
                </label>
                <textarea
                  rows={3}
                  value={draft.customQr.instructions}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      customQr: { ...p.customQr, instructions: e.target.value },
                    }))
                  }
                  className="w-full p-3 rounded-xl bg-[#070514] border border-white/12 text-xs text-white"
                />
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl p-4 bg-[#0A071E] border border-white/10 flex flex-col items-center justify-between gap-4">
              <div className="w-full flex items-center justify-between">
                <span className="text-xs font-semibold text-white">Wallet QR Code</span>
                {draft.customQr.qrImageUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({ ...p, customQr: { ...p.customQr, qrImageUrl: '' } }))
                    }
                    className="text-[11px] text-rose-300 hover:text-rose-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Remove
                  </button>
                )}
              </div>

              {draft.customQr.qrImageUrl ? (
                <div className="p-3 rounded-2xl bg-white shadow-xl">
                  <img
                    src={draft.customQr.qrImageUrl}
                    alt="Custom wallet QR preview"
                    className="w-48 h-48 object-contain"
                  />
                </div>
              ) : (
                <div className="w-48 h-48 rounded-2xl border-2 border-dashed border-white/15 flex flex-col items-center justify-center text-center p-4 text-[#7F7DA3]">
                  <QrCode className="w-10 h-10 mb-2 opacity-60" />
                  <p className="text-xs">No Wallet QR uploaded yet</p>
                </div>
              )}

              <div className="w-full space-y-2">
                <label className="w-full h-10 rounded-xl bg-white/10 hover:bg-white/16 border border-white/12 text-xs font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer">
                  <Upload className="w-4 h-4 text-[#00E5FF]" /> Upload Wallet QR
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      void handleQrUpload(e.target.files?.[0], (url) =>
                        setDraft((p) => ({ ...p, customQr: { ...p.customQr, qrImageUrl: url } }))
                      )
                    }
                  />
                </label>
                <input
                  type="text"
                  value={draft.customQr.qrImageUrl}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      customQr: { ...p.customQr, qrImageUrl: e.target.value },
                    }))
                  }
                  placeholder="Or paste HTTPS QR image URL..."
                  className="w-full h-9 px-3 rounded-xl bg-[#070514] border border-white/10 text-[11px] text-[#C6C5DE]"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. CREDIT / DEBIT CARD TOGGLE */}
      {subTab === 'card' && (
        <div className="rounded-3xl p-5 sm:p-6 bg-[#100C28] border border-white/10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <h3 className="font-display font-bold text-lg text-white">
                Credit / Debit Card Option
              </h3>
              <p className="text-xs text-[#A4A2C2]">
                Disable this option if you want shoppers to pay exclusively via PayPal QR and Bank
                Transfer.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0A071E] border border-white/12 cursor-pointer">
              <input
                type="checkbox"
                data-testid="card-enabled-toggle"
                checked={draft.card.enabled}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, card: { ...p.card, enabled: e.target.checked } }))
                }
                className="w-4 h-4 accent-[#00E5FF]"
              />
              <span className="text-xs font-semibold text-white">
                {draft.card.enabled ? 'Enabled at Checkout' : 'Disabled'}
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                Display Label
              </label>
              <input
                type="text"
                value={draft.card.label}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, card: { ...p.card, label: e.target.value } }))
                }
                className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">Subtitle</label>
              <input
                type="text"
                value={draft.card.subtitle}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, card: { ...p.card, subtitle: e.target.value } }))
                }
                className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#A4A2C2] mb-1.5">
                Security Notice shown under Card inputs
              </label>
              <input
                type="text"
                value={draft.card.note}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, card: { ...p.card, note: e.target.value } }))
                }
                className="w-full h-10 px-3 rounded-xl bg-[#070514] border border-white/12 text-sm text-white"
              />
            </div>
          </div>
        </div>
      )}

      {/* Private Internal Admin Note (NEVER exposed to shoppers) */}
      <div className="rounded-3xl p-5 bg-[#100C28] border border-white/10 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-semibold text-white">
            Private Operations Note (Admin Only)
          </label>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/8 text-[#A4A2C2]">
            Never sent to storefront
          </span>
        </div>
        <textarea
          rows={2}
          value={draft.internalAdminNote}
          onChange={(e) => setDraft((p) => ({ ...p, internalAdminNote: e.target.value }))}
          placeholder="Internal reconciliation notes, bank account rotation reminders, etc."
          className="w-full p-3 rounded-xl bg-[#070514] border border-white/10 text-xs text-[#C6C5DE]"
        />
      </div>
    </div>
  );
}
