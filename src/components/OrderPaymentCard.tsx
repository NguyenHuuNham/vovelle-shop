'use client';

import React, { useState } from 'react';
import { CheckCircle2, Clock, Send } from 'lucide-react';
import type { OrderRecord, PaymentMethodId, PublicCheckoutPaymentConfig } from '@/lib/types';
import { PAYMENT_STATUS_META } from '@/lib/payment-settings';
import { PaymentInstructionPanel } from './PaymentInstructionPanel';
import { useStore } from './StoreProvider';

interface OrderPaymentCardProps {
  order: OrderRecord;
  paymentConfig: PublicCheckoutPaymentConfig;
}

export function OrderPaymentCard({ order, paymentConfig }: OrderPaymentCardProps) {
  const { showToast } = useStore();
  const [status, setStatus] = useState(order.paymentStatus);
  const [reference, setReference] = useState(order.paymentReference || '');
  const [proofUrl, setProofUrl] = useState(order.paymentProofUrl || '');
  const [submitting, setSubmitting] = useState(false);

  const methodId: Exclude<PaymentMethodId, 'card'> =
    order.paymentMethod === 'bank_transfer'
      ? 'bank_transfer'
      : order.paymentMethod === 'custom_qr'
        ? 'custom_qr'
        : 'paypal_qr';

  if (order.paymentMethod === 'card' || order.status === 'CANCELLED') {
    return null;
  }

  const meta = PAYMENT_STATUS_META[status] || PAYMENT_STATUS_META.AWAITING_PAYMENT;

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reference.trim() && !proofUrl) {
      showToast('Please enter a Transaction ID or attach a receipt screenshot.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(order.orderNumber)}/payment-proof`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            paymentReference: reference,
            paymentProofUrl: proofUrl,
          }),
        }
      );
      const json = (await res.json()) as { order?: OrderRecord; error?: string };
      if (!res.ok) {
        showToast(json.error || 'Could not submit payment confirmation.', 'error');
        return;
      }
      setStatus('PROOF_SUBMITTED');
      showToast('Payment confirmation sent! Our team will verify it shortly.', 'success');
    } finally {
      setSubmitting(false);
    }
  };

  if (status === 'PAID') {
    return (
      <section className="rounded-3xl p-6 bg-emerald-500/10 border border-emerald-400/35 flex items-center gap-3.5">
        <CheckCircle2 className="w-6 h-6 text-emerald-300 shrink-0" />
        <div>
          <p className="font-display font-bold text-base text-white">Payment Verified</p>
          <p className="text-xs sm:text-sm text-emerald-100/85">
            Your payment has been confirmed by our operations team.
            {order.paidAt ? ` Verified at ${order.paidAt} UTC.` : ''}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      data-testid="order-receipt-payment-card"
      className="rounded-3xl p-6 sm:p-8 bg-[#100C28] border border-[#00E5FF]/30 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-xl text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#00E5FF]" /> Complete &amp; Verify Your Payment
          </h2>
          <p className="text-xs sm:text-sm text-[#A4A2C2] mt-1">
            {status === 'PROOF_SUBMITTED'
              ? 'We have received your payment confirmation and our team is verifying it now. You can update your reference below if needed.'
              : 'Use the QR code or account details below and include your Order Number so we can approve and dispatch your order immediately.'}
          </p>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-bold border ${meta.badgeClass}`}>
          {meta.label}
        </span>
      </div>

      <form onSubmit={handleSubmitProof} className="space-y-4">
        <PaymentInstructionPanel
          methodId={methodId}
          paymentConfig={paymentConfig}
          amountCents={order.totalCents}
          orderNumber={order.orderNumber}
          paymentReference={reference}
          onChangeReference={setReference}
          paymentProofUrl={proofUrl}
          onChangeProofUrl={setProofUrl}
          showToast={showToast}
        />

        <button
          type="submit"
          disabled={submitting}
          data-testid="receipt-submit-proof-btn"
          className="h-11 px-6 rounded-xl vovelle-cta text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          {submitting
            ? 'Submitting...'
            : status === 'PROOF_SUBMITTED'
              ? 'Update Payment Confirmation'
              : 'Submit Payment Confirmation'}
        </button>
      </form>
    </section>
  );
}
