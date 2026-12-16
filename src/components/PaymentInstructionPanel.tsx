'use client';

import React, { useState } from 'react';
import {
  Building2,
  Check,
  Copy,
  ExternalLink,
  QrCode,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import type { PaymentMethodId, PublicCheckoutPaymentConfig } from '@/lib/types';
import { formatMoneyExact } from '@/lib/pricing';
import { fileToOptimizedDataUrl } from '@/lib/image-upload';

interface PaymentInstructionPanelProps {
  methodId: Exclude<PaymentMethodId, 'card'>;
  paymentConfig: PublicCheckoutPaymentConfig;
  amountCents: number;
  orderNumber?: string;
  paymentReference: string;
  onChangeReference: (val: string) => void;
  paymentProofUrl: string;
  onChangeProofUrl: (val: string) => void;
  requireProof?: boolean;
  showToast: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

export function PaymentInstructionPanel({
  methodId,
  paymentConfig,
  amountCents,
  orderNumber,
  paymentReference,
  onChangeReference,
  paymentProofUrl,
  onChangeProofUrl,
  requireProof = false,
  showToast,
}: PaymentInstructionPanelProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      showToast('Copied to clipboard!', 'info');
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      showToast('Copy failed — please select and copy manually.', 'error');
    }
  };

  const handleProofUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      const url = await fileToOptimizedDataUrl(file, 900);
      onChangeProofUrl(url);
      showToast('Payment receipt screenshot attached.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    }
  };

  const renderCopyRow = (key: string, label: string, value: string, mono = false) => {
    if (!value) return null;
    return (
      <div className="flex items-center justify-between gap-3 py-2 border-b border-white/8 last:border-b-0">
        <div className="min-w-0">
          <p className="text-[11px] text-[#A4A2C2]">{label}</p>
          <p className={`text-sm font-semibold text-white break-all ${mono ? 'font-mono' : ''}`}>
            {value}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleCopy(key, value)}
          className="h-8 px-2.5 rounded-lg bg-white/8 hover:bg-white/15 border border-white/10 text-[11px] font-semibold text-[#D3D2E8] inline-flex items-center gap-1 shrink-0 cursor-pointer"
        >
          {copiedKey === key ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" /> Copy
            </>
          )}
        </button>
      </div>
    );
  };

  const memoText = (() => {
    const tpl = paymentConfig.bankTransfer?.transferMemoTemplate || 'VOVELLE {ORDER_NUMBER}';
    return orderNumber ? tpl.replace('{ORDER_NUMBER}', orderNumber) : tpl.replace('{ORDER_NUMBER}', 'YOUR-EMAIL');
  })();

  let qrUrl = '';
  let instructions = '';
  let headerTitle = '';
  let hasDetails = false;

  if (methodId === 'paypal_qr' && paymentConfig.paypal) {
    qrUrl = paymentConfig.paypal.qrImageUrl;
    instructions = paymentConfig.paypal.instructions;
    headerTitle = paymentConfig.paypal.label;
    hasDetails = Boolean(
      paymentConfig.paypal.qrImageUrl ||
        paymentConfig.paypal.paypalEmail ||
        paymentConfig.paypal.paypalHandle ||
        paymentConfig.paypal.paypalLink ||
        paymentConfig.paypal.accountName
    );
  } else if (methodId === 'bank_transfer' && paymentConfig.bankTransfer) {
    qrUrl = paymentConfig.bankTransfer.qrImageUrl;
    instructions = paymentConfig.bankTransfer.instructions;
    headerTitle = paymentConfig.bankTransfer.label;
    hasDetails = Boolean(
      paymentConfig.bankTransfer.qrImageUrl ||
        paymentConfig.bankTransfer.bankName ||
        paymentConfig.bankTransfer.accountNumber ||
        paymentConfig.bankTransfer.accountHolder
    );
  } else if (methodId === 'custom_qr' && paymentConfig.customQr) {
    qrUrl = paymentConfig.customQr.qrImageUrl;
    instructions = paymentConfig.customQr.instructions;
    headerTitle = paymentConfig.customQr.label;
    hasDetails = Boolean(
      paymentConfig.customQr.qrImageUrl ||
        paymentConfig.customQr.accountIdentifier ||
        paymentConfig.customQr.providerName
    );
  }

  return (
    <div
      data-testid={`payment-panel-${methodId}`}
      className="rounded-2xl p-4 sm:p-5 bg-[#0A071E] border border-[#00E5FF]/25 space-y-5"
    >
      {/* Header + Exact Amount */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          {methodId === 'paypal_qr' && <QrCode className="w-4 h-4 text-[#00E5FF]" />}
          {methodId === 'bank_transfer' && <Building2 className="w-4 h-4 text-[#00E5FF]" />}
          {methodId === 'custom_qr' && <Wallet className="w-4 h-4 text-[#00E5FF]" />}
          <span className="font-display font-bold text-sm sm:text-base text-white">
            {headerTitle}
          </span>
        </div>
        <div className="text-right tabular-nums">
          <span className="text-[11px] text-[#A4A2C2] mr-1.5">Exact amount:</span>
          <span className="font-display font-bold text-base text-[#00E5FF]">
            {formatMoneyExact(amountCents)}
          </span>
        </div>
      </div>

      {!hasDetails ? (
        <div className="rounded-xl p-4 bg-white/5 border border-white/10 text-xs text-[#C6C5DE] leading-relaxed">
          Place your order now to reserve your items. Our fulfillment team will share direct{' '}
          {headerTitle} details via your Order Confirmation page and Live Support chat.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {/* Scannable White-Framed QR Code */}
          {qrUrl && (
            <div className="md:col-span-5 flex flex-col items-center gap-2">
              <div className="p-3 rounded-2xl bg-white shadow-[0_12px_36px_rgba(0,229,255,0.2)]">
                <img
                  src={qrUrl}
                  alt={`${headerTitle} QR code`}
                  data-testid={`checkout-qr-img-${methodId}`}
                  className="w-44 h-44 sm:w-48 sm:h-48 object-contain"
                />
              </div>
              <p className="text-[11px] text-[#A4A2C2] text-center">
                Scan with your phone camera or banking/PayPal app
              </p>
            </div>
          )}

          {/* Account Info Rows */}
          <div className={`${qrUrl ? 'md:col-span-7' : 'md:col-span-12'} space-y-1`}>
            {methodId === 'paypal_qr' && paymentConfig.paypal && (
              <>
                {renderCopyRow('pp-name', 'Recipient Name', paymentConfig.paypal.accountName)}
                {renderCopyRow('pp-email', 'PayPal Email', paymentConfig.paypal.paypalEmail, true)}
                {renderCopyRow('pp-handle', 'PayPal Handle', paymentConfig.paypal.paypalHandle, true)}
                {orderNumber && renderCopyRow('pp-memo', 'Payment Note / Memo', orderNumber, true)}
                {paymentConfig.paypal.paypalLink && (
                  <div className="pt-3">
                    <a
                      href={paymentConfig.paypal.paypalLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="checkout-paypal-link"
                      className="w-full h-10 px-4 rounded-xl bg-[#0070BA] hover:brightness-110 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-all"
                    >
                      Open PayPal Payment Link <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </>
            )}

            {methodId === 'bank_transfer' && paymentConfig.bankTransfer && (
              <>
                {renderCopyRow('bk-name', 'Bank Name', paymentConfig.bankTransfer.bankName)}
                {renderCopyRow('bk-holder', 'Account Holder', paymentConfig.bankTransfer.accountHolder)}
                {renderCopyRow(
                  'bk-acc',
                  'Account Number / IBAN',
                  paymentConfig.bankTransfer.accountNumber,
                  true
                )}
                {renderCopyRow(
                  'bk-swift',
                  'Routing / SWIFT / BIC',
                  paymentConfig.bankTransfer.routingOrSwift,
                  true
                )}
                {renderCopyRow('bk-branch', 'Branch', paymentConfig.bankTransfer.branchName)}
                {renderCopyRow('bk-memo', 'Transfer Reference / Memo', memoText, true)}
              </>
            )}

            {methodId === 'custom_qr' && paymentConfig.customQr && (
              <>
                {renderCopyRow('cu-prov', 'Provider', paymentConfig.customQr.providerName)}
                {renderCopyRow('cu-holder', 'Account Holder', paymentConfig.customQr.accountHolder)}
                {renderCopyRow(
                  'cu-id',
                  'Account ID / Tag / Wallet',
                  paymentConfig.customQr.accountIdentifier,
                  true
                )}
                {orderNumber && renderCopyRow('cu-memo', 'Payment Note', orderNumber, true)}
              </>
            )}
          </div>
        </div>
      )}

      {instructions && (
        <p className="text-xs text-[#C6C5DE] leading-relaxed bg-white/5 border border-white/8 rounded-xl px-3.5 py-2.5">
          {instructions}
        </p>
      )}

      {/* Customer Payment Confirmation Reference + Optional Receipt Screenshot */}
      <div className="pt-3 border-t border-white/10 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-semibold text-white">
            Transaction ID / Payer Reference {requireProof ? '*' : '(Optional — or submit after checkout)'}
          </label>
        </div>

        <input
          type="text"
          data-testid="checkout-payment-ref-input"
          autoComplete="off"
          value={paymentReference}
          onChange={(e) => onChangeReference(e.target.value)}
          placeholder="e.g. PayPal Transaction ID or Bank Transfer Reference"
          className="w-full h-11 px-3.5 rounded-xl bg-[#070514] border border-white/12 text-sm text-white placeholder:text-[#7F7DA3] focus:outline-none focus:border-[#00E5FF]"
        />

        <div className="flex flex-wrap items-center gap-3">
          <label className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/16 border border-white/12 text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-[#00E5FF]" />
            {paymentProofUrl ? 'Replace Receipt Screenshot' : 'Attach Payment Receipt (Optional)'}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleProofUpload(e.target.files?.[0])}
            />
          </label>

          {paymentProofUrl && (
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-emerald-500/12 border border-emerald-400/30 text-xs text-emerald-200">
              <img
                src={paymentProofUrl}
                alt="Attached receipt"
                className="w-7 h-7 rounded object-cover"
              />
              <span>Receipt attached</span>
              <button
                type="button"
                onClick={() => onChangeProofUrl('')}
                className="p-0.5 hover:text-white cursor-pointer"
                aria-label="Remove receipt"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
