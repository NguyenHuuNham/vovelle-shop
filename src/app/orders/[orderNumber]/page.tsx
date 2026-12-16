import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CheckCircle2, CreditCard, Gift, MapPin, Package, Truck } from 'lucide-react';
import { getCurrentUser, readReceiptOrderNumbers } from '@/lib/auth';
import { getDb, getPaymentSettings, mapOrderRow, sanitizePublicOrder } from '@/lib/db';
import { formatMoneyExact } from '@/lib/pricing';
import {
  formatPaymentMethodLabel,
  PAYMENT_STATUS_META,
  toPublicCheckoutPaymentConfig,
} from '@/lib/payment-settings';
import { OrderPaymentCard } from '@/components/OrderPaymentCard';

export const dynamic = 'force-dynamic';

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  const db = await getDb();
  const row = await db.get('SELECT * FROM orders WHERE UPPER(order_number) = UPPER(?) LIMIT 1', [
    orderNumber,
  ]);

  if (!row) {
    notFound();
  }

  const rawOrder = await mapOrderRow(row, db);
  const [user, receiptOrders] = await Promise.all([getCurrentUser(), readReceiptOrderNumbers()]);
  const isPrivileged =
    user?.role === 'admin' ||
    Boolean(user && rawOrder.userId === user.id) ||
    receiptOrders.includes(rawOrder.orderNumber.toUpperCase());

  const order = isPrivileged ? rawOrder : sanitizePublicOrder(rawOrder);
  const paymentConfig = isPrivileged
    ? toPublicCheckoutPaymentConfig(await getPaymentSettings())
    : null;
  const payMeta =
    PAYMENT_STATUS_META[order.paymentStatus] || PAYMENT_STATUS_META.AWAITING_PAYMENT;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-8">
      {/* Hero Confirmation Card */}
      <div className="rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-[#15103B] via-[#100C28] to-[#0B0820] border border-[#00E5FF]/35 shadow-[0_20px_70px_-20px_rgba(0,229,255,0.28)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#00E5FF]/15 border border-[#00E5FF]/35 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6 text-[#00E5FF]" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#00E5FF]">Order Confirmed</p>
              <h1
                data-testid="order-confirm-number"
                className="font-display font-bold text-2xl sm:text-3xl text-white mt-0.5 tabular-nums"
              >
                {order.orderNumber}
              </h1>
              <p className="text-sm text-[#C6C5DE] mt-1">
                Thank you, {order.customerName}! Confirmation sent to{' '}
                <strong className="text-white">{order.customerEmail}</strong>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
            <span className="px-3.5 py-1.5 rounded-full bg-[#FF6B2B]/20 border border-[#FF6B2B]/40 text-xs font-bold text-[#FF8D57]">
              {order.status}
            </span>
            <span className={`px-3 py-1.5 rounded-full border text-xs font-bold ${payMeta.badgeClass}`}>
              {payMeta.label}
            </span>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-4 gap-4 text-sm">
          <div>
            <p className="text-xs text-[#A4A2C2]">Tracking Code</p>
            <p className="font-semibold text-white mt-0.5 tabular-nums">{order.trackingCode}</p>
          </div>
          <div>
            <p className="text-xs text-[#A4A2C2]">Payment Method</p>
            <p className="font-semibold text-white mt-0.5 inline-flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-[#00E5FF]" />
              {formatPaymentMethodLabel(order.paymentMethod, order.paymentLast4)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#A4A2C2]">Shipping Method</p>
            <p className="font-semibold text-white mt-0.5">
              {order.shippingMethod === 'express'
                ? 'Express Insured Air'
                : 'Standard Tracked (FREE)'}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#A4A2C2]">Order Total</p>
            <p className="font-display font-bold text-lg text-[#00E5FF] mt-0.5 tabular-nums">
              {formatMoneyExact(order.totalCents)}
            </p>
          </div>
        </div>
      </div>

      {/* Private Scoped QR / Transfer Payment Instructions & Proof Uploader (only shown to verified order owner / admin) */}
      {isPrivileged && paymentConfig && (
        <OrderPaymentCard order={order} paymentConfig={paymentConfig} />
      )}

      {/* Live Shipment Timeline */}
      <section className="rounded-3xl p-6 sm:p-8 bg-[#100C28] border border-white/10">
        <h2 className="font-display font-bold text-xl text-white flex items-center gap-2 mb-6">
          <Truck className="w-5 h-5 text-[#00E5FF]" /> Fulfillment &amp; Tracking Timeline
        </h2>
        <div className="space-y-5">
          {order.timeline.map((step, idx) => (
            <div key={idx} className="flex gap-4">
              <div className="flex flex-col items-center">
                <span
                  className={`w-4 h-4 rounded-full mt-1 ${
                    step.completed
                      ? 'bg-[#00E5FF] shadow-[0_0_12px_rgba(0,229,255,0.7)]'
                      : 'bg-white/15 border border-white/25'
                  }`}
                />
                {idx < order.timeline.length - 1 && (
                  <span
                    className={`w-0.5 flex-1 my-1 ${
                      step.completed ? 'bg-[#00E5FF]/50' : 'bg-white/10'
                    }`}
                  />
                )}
              </div>
              <div className="pb-2">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-sm text-white">{step.label}</p>
                  <span className="text-xs text-[#8D8BB0] tabular-nums">{step.timestamp}</span>
                </div>
                <p className="text-xs sm:text-sm text-[#A4A2C2] mt-0.5">{step.note}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Items + Shipping Details */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <section className="md:col-span-7 rounded-3xl p-6 bg-[#100C28] border border-white/10 space-y-4">
          <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
            <Package className="w-5 h-5 text-[#FF6B2B]" /> Items in your kit
          </h2>
          <div className="space-y-3">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3.5 p-3 rounded-2xl bg-[#0B0820] border border-white/8"
              >
                <img
                  src={item.variantImage}
                  alt={item.variantName}
                  className="w-16 h-16 rounded-xl object-cover"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white">{item.productTitle}</p>
                  <p className="text-xs text-[#A4A2C2]">
                    {item.variantName} × {item.quantity}
                  </p>
                </div>
                <span className="text-sm font-bold text-white tabular-nums">
                  {formatMoneyExact(item.unitPriceCents * item.quantity)}
                </span>
              </div>
            ))}

            {order.freeGoodieBag && (
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#00E5FF]/10 border border-[#00E5FF]/25">
                <Gift className="w-5 h-5 text-[#00E5FF]" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-white">VOVELLE Night-Walk Goodie Bag</p>
                  <p className="text-xs text-[#A4A2C2]">Complimentary multi-collar bonus</p>
                </div>
                <span className="text-xs font-bold text-[#00E5FF]">FREE</span>
              </div>
            )}
          </div>
        </section>

        <section className="md:col-span-5 rounded-3xl p-6 bg-[#100C28] border border-white/10 space-y-4">
          <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#00E5FF]" /> Delivery address
          </h2>
          <div className="text-sm text-[#C6C5DE] space-y-1">
            <p className="font-semibold text-white">{order.customerName}</p>
            <p>{order.shippingAddress.line1}</p>
            {order.shippingAddress.line2 && <p>{order.shippingAddress.line2}</p>}
            <p>
              {order.shippingAddress.city}
              {order.shippingAddress.state ? `, ${order.shippingAddress.state}` : ''}{' '}
              {order.shippingAddress.postalCode}
            </p>
            <p>{order.shippingAddress.country}</p>
            {order.customerPhone && <p className="pt-1 text-[#A4A2C2]">{order.customerPhone}</p>}
          </div>

          <div className="pt-4 border-t border-white/10 space-y-1.5 text-xs">
            <div className="flex justify-between text-[#A4A2C2]">
              <span>Subtotal</span>
              <span className="text-white tabular-nums">
                {formatMoneyExact(order.subtotalCents)}
              </span>
            </div>
            {order.couponDiscountCents > 0 && (
              <div className="flex justify-between text-[#00E5FF]">
                <span>Coupon ({order.couponCode})</span>
                <span className="tabular-nums">-{formatMoneyExact(order.couponDiscountCents)}</span>
              </div>
            )}
            {order.shippingProtectionCents > 0 && (
              <div className="flex justify-between text-[#A4A2C2]">
                <span>Shipping Protection</span>
                <span className="text-white tabular-nums">
                  {formatMoneyExact(order.shippingProtectionCents)}
                </span>
              </div>
            )}
            {order.priorityProcessingCents > 0 && (
              <div className="flex justify-between text-[#A4A2C2]">
                <span>Priority Processing</span>
                <span className="text-white tabular-nums">
                  {formatMoneyExact(order.priorityProcessingCents)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-[#A4A2C2]">
              <span>Shipping</span>
              <span className="text-emerald-400 font-semibold">
                {order.shippingCents === 0 ? 'FREE' : formatMoneyExact(order.shippingCents)}
              </span>
            </div>
            <div className="pt-2 border-t border-white/10 flex justify-between text-sm font-bold text-white">
              <span>Total</span>
              <span className="tabular-nums">{formatMoneyExact(order.totalCents)}</span>
            </div>
          </div>
        </section>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          href={`/track-order?order=${encodeURIComponent(order.orderNumber)}`}
          className="h-11 px-6 rounded-xl vovelle-cta font-semibold text-sm inline-flex items-center justify-center"
        >
          Live track this package
        </Link>
        <Link
          href="/"
          className="h-11 px-6 rounded-xl bg-white/10 hover:bg-white/16 border border-white/12 font-semibold text-sm text-white inline-flex items-center justify-center"
        >
          Continue shopping
        </Link>
      </div>
    </div>
  );
}
