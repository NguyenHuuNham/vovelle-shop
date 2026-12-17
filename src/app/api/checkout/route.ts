import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  getCurrentUser,
  readCartCookie,
  readReceiptOrderNumbers,
  RECEIPT_COOKIE,
} from '@/lib/auth';
import { createCjOrder } from '@/lib/cj';
import {
  buildTimelineForStatus,
  getCartView,
  getDb,
  getPaymentSettings,
  mapOrderRow,
  nowUtc,
  withTransaction,
} from '@/lib/db';
import { sanitizeImageUrl } from '@/lib/storefront-config';
import type { PaymentMethodId, PaymentStatus, ShippingAddress } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const cartId = await readCartCookie();
    if (!cartId) {
      return NextResponse.json({ error: 'Your cart is empty.' }, { status: 400 });
    }

    const body = (await req.json()) as {
      customerEmail?: string;
      customerName?: string;
      customerPhone?: string;
      shippingAddress?: Partial<ShippingAddress>;
      shippingMethod?: 'standard' | 'express';
      paymentMethod?: string;
      cardNumber?: string;
      paymentReference?: string;
      paymentProofUrl?: string;
    };

    const email = (body.customerEmail || '').trim().toLowerCase();
    const name = (body.customerName || '').trim();
    const phone = (body.customerPhone || '').trim();
    const addr = body.shippingAddress || {};
    const shippingMethod = body.shippingMethod === 'express' ? 'express' : 'standard';

    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (!name || name.length < 2) {
      return NextResponse.json({ error: 'Please enter your full name.' }, { status: 400 });
    }
    if (!addr.line1 || !addr.city || !addr.postalCode || !addr.country) {
      return NextResponse.json(
        { error: 'Please complete your shipping street, city, postal code, and country.' },
        { status: 400 }
      );
    }

    const [cart, paymentSettings] = await Promise.all([
      getCartView(cartId, shippingMethod),
      getPaymentSettings(),
    ]);

    if (cart.items.length === 0) {
      return NextResponse.json({ error: 'Your cart has no items to check out.' }, { status: 400 });
    }

    // Normalize and validate requested payment method against Admin's enabled payment methods
    const rawMethod = (body.paymentMethod || paymentSettings.defaultMethodId).trim().toLowerCase();
    const normalizedMethod: PaymentMethodId =
      rawMethod === 'paypal'
        ? 'paypal_qr'
        : rawMethod === 'paypal_qr' ||
            rawMethod === 'bank_transfer' ||
            rawMethod === 'custom_qr' ||
            rawMethod === 'card'
          ? rawMethod
          : paymentSettings.defaultMethodId;

    const methodEnabled =
      (normalizedMethod === 'paypal_qr' && paymentSettings.paypal.enabled) ||
      (normalizedMethod === 'bank_transfer' && paymentSettings.bankTransfer.enabled) ||
      (normalizedMethod === 'custom_qr' && paymentSettings.customQr.enabled) ||
      (normalizedMethod === 'card' && paymentSettings.card.enabled);

    if (!methodEnabled) {
      return NextResponse.json(
        { error: 'The selected payment method is currently unavailable.' },
        { status: 400 }
      );
    }

    const paymentReference = String(body.paymentReference || '').trim().slice(0, 140);
    const paymentProofUrl = sanitizeImageUrl(body.paymentProofUrl, '', true);
    const isManualTransfer = normalizedMethod !== 'card';

    if (
      isManualTransfer &&
      paymentSettings.requirePaymentProof &&
      !paymentReference &&
      !paymentProofUrl
    ) {
      return NextResponse.json(
        {
          error:
            'Please enter your Transaction Reference or upload a payment receipt screenshot before completing your order.',
        },
        { status: 400 }
      );
    }

    // Never persist full card numbers or security codes — only last 4 digits if paying by card
    const digits = normalizedMethod === 'card' ? (body.cardNumber || '').replace(/\D/g, '') : '';
    const last4 = normalizedMethod === 'card' ? (digits.length >= 4 ? digits.slice(-4) : '4242') : '';

    const paymentStatus: PaymentStatus =
      normalizedMethod === 'card'
        ? 'PAID'
        : paymentReference || paymentProofUrl
          ? 'PROOF_SUBMITTED'
          : 'AWAITING_PAYMENT';

    const user = await getCurrentUser();
    const db = await getDb();

    for (const item of cart.items) {
      const stockRow = await db.get('SELECT stock_qty FROM product_variants WHERE id = ?', [
        item.variantId,
      ]);
      if (!stockRow || Number(stockRow.stock_qty) < item.quantity) {
        return NextResponse.json(
          { error: `Insufficient stock for ${item.variantName}.` },
          { status: 409 }
        );
      }
    }

    const suffix = crypto.randomInt(10000, 99999);
    const orderNumber = `VVL-2026-${suffix}`;
    const trackingCode = `VVLTRK${crypto.randomInt(1000000, 9999999)}US`;
    const initialStatus = 'PENDING';
    const defaultCarrier = shippingMethod === 'express' ? 'DHL Express' : 'USPS Priority';
    const nowIso = nowUtc();
    const paidAt = paymentStatus === 'PAID' ? nowIso : null;
    const timeline = buildTimelineForStatus(
      initialStatus,
      cart.priorityProcessing,
      cart.pricing.freeGoodieBag,
      nowIso
    );

    const shippingAddress: ShippingAddress = {
      line1: String(addr.line1).trim(),
      line2: addr.line2 ? String(addr.line2).trim() : '',
      city: String(addr.city).trim(),
      state: String(addr.state || '').trim(),
      postalCode: String(addr.postalCode).trim(),
      country: String(addr.country).trim(),
    };

    const orderId = await withTransaction(async (tx) => {
      const createdOrderId = await tx.insertId(
        `INSERT INTO orders (
          order_number, tracking_code, carrier, user_id, customer_email, customer_name, customer_phone,
          shipping_address_json, shipping_method, payment_method, payment_last4,
          payment_status, payment_reference, payment_proof_url, paid_at, status,
          subtotal_cents, bundle_discount_cents, coupon_code, coupon_discount_cents,
          shipping_protection_cents, priority_processing_cents, shipping_cents, total_cents,
          free_goodie_bag, timeline_json, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderNumber,
          trackingCode,
          defaultCarrier,
          user?.id ?? null,
          email,
          name,
          phone,
          JSON.stringify(shippingAddress),
          shippingMethod,
          normalizedMethod,
          last4,
          paymentStatus,
          paymentReference,
          paymentProofUrl,
          paidAt,
          initialStatus,
          cart.pricing.bundleSubtotalCents,
          cart.pricing.bundleDiscountCents,
          cart.pricing.couponCode,
          cart.pricing.couponDiscountCents,
          cart.pricing.shippingProtectionCents,
          cart.pricing.priorityProcessingCents,
          cart.pricing.shippingCents,
          cart.pricing.totalCents,
          cart.pricing.freeGoodieBag ? 1 : 0,
          JSON.stringify(timeline),
          nowIso,
          nowIso,
        ]
      );

      for (const item of cart.items) {
        await tx.run(
          `INSERT INTO order_items (
            order_id, product_id, variant_id, product_title, variant_name, variant_image, unit_price_cents, quantity
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            createdOrderId,
            item.productId,
            item.variantId,
            item.productTitle,
            item.variantName,
            item.variantImage,
            cart.pricing.unitPriceCents,
            item.quantity,
          ]
        );
        await tx.run(
          'UPDATE product_variants SET stock_qty = CASE WHEN stock_qty > ? THEN stock_qty - ? ELSE 0 END WHERE id = ?',
          [item.quantity, item.quantity, item.variantId]
        );
      }

      if (cart.pricing.couponCode) {
        await tx.run(
          'UPDATE coupons SET usage_count = usage_count + 1 WHERE UPPER(code) = UPPER(?)',
          [cart.pricing.couponCode]
        );
      }

      await tx.run('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);
      await tx.run('UPDATE carts SET coupon_code = NULL, updated_at = ? WHERE id = ?', [
        nowIso,
        cartId,
      ]);

      if (user) {
        await tx.run(
          "UPDATE users SET default_address_json = ?, phone = COALESCE(NULLIF(?, ''), phone) WHERE id = ?",
          [JSON.stringify(shippingAddress), phone, user.id]
        );
      }

      return createdOrderId;
    });

    const orderRow = (await db.get('SELECT * FROM orders WHERE id = ?', [orderId])) as Record<
      string,
      unknown
    >;
    const order = await mapOrderRow(orderRow, db);

    // Gửi đơn sang CJ Dropshipping
    if (process.env.CJ_API_KEY) {
      try {
        const cjResult = await createCjOrder({
          orderNumber,
          shippingCountryCode: shippingAddress.country,
          shippingProvince: shippingAddress.state || shippingAddress.city,
          shippingCity: shippingAddress.city,
          shippingAddress: `${shippingAddress.line1} ${shippingAddress.line2 || ''}`.trim(),
          shippingCustomerName: name,
          shippingZip: shippingAddress.postalCode,
          shippingPhone: phone || '0000000000',
          products: cart.items.map((item) => ({
            vid: String(item.variantId),
            quantity: item.quantity,
          })),
        });
        console.log('CJ Order Result:', cjResult);
      } catch (cjErr) {
        console.error('CJ Dropshipping sync failed:', cjErr);
      }
    }

    const prevReceipts = await readReceiptOrderNumbers();
    const nextReceipts = [orderNumber, ...prevReceipts.filter((n) => n !== orderNumber)].slice(
      0,
      10
    );

    const res = NextResponse.json({ order }, { status: 201 });
    res.cookies.set(RECEIPT_COOKIE, nextReceipts.join(','), {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });
    return res;
  } catch (err) {
    console.error('POST /api/checkout error:', err);
    return NextResponse.json({ error: 'Checkout failed. Please try again.' }, { status: 500 });
  }
}
