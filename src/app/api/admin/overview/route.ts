import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import {
  getAllReviews,
  getDb,
  getFlagshipProduct,
  getPaymentSettings,
  getStorefrontConfig,
  mapChatSession,
  mapContactMessage,
  mapCouponRow,
  mapOrderRow,
} from '@/lib/db';

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const db = await getDb();
  const [product, storefront, paymentSettings] = await Promise.all([
    getFlagshipProduct(),
    getStorefrontConfig(),
    getPaymentSettings(),
  ]);
  const orderRows = await db.all('SELECT * FROM orders ORDER BY id DESC');
  const orders = await Promise.all(orderRows.map((r) => mapOrderRow(r, db)));

  const nonCancelled = orders.filter((o) => o.status !== 'CANCELLED');
  const totalRevenueCents = nonCancelled.reduce((sum, o) => sum + o.totalCents, 0);
  const avgOrderCents =
    nonCancelled.length > 0 ? Math.round(totalRevenueCents / nonCancelled.length) : 0;

  const reviews = await getAllReviews();
  const couponRows = await db.all('SELECT * FROM coupons ORDER BY id DESC');
  const coupons = couponRows.map(mapCouponRow);

  const messageRows = await db.all('SELECT * FROM contact_messages ORDER BY id DESC');
  const messages = messageRows.map(mapContactMessage);

  const subscriberRows = await db.all('SELECT * FROM newsletter_subscribers ORDER BY id DESC');
  const subscribers = subscriberRows.map((s) => ({
    id: Number(s.id),
    email: String(s.email),
    subscribedAt: String(s.subscribed_at),
  }));

  const chatRows = await db.all('SELECT * FROM chat_sessions ORDER BY last_message_at DESC');
  const chatSessions = chatRows.map(mapChatSession);
  const unreadChats = chatSessions.reduce((sum, c) => sum + c.unreadAdmin, 0);

  return NextResponse.json({
    kpis: {
      totalRevenueCents,
      totalOrders: orders.length,
      pendingOrders: orders.filter((o) => o.status === 'PENDING').length,
      processingOrders: orders.filter((o) => o.status === 'PROCESSING' || o.status === 'PACKED')
        .length,
      shippedOrders: orders.filter((o) => o.status === 'SHIPPED').length,
      avgOrderCents,
      pendingMessages: messages.filter((m) => m.status === 'NEW').length,
      subscribersCount: subscribers.length,
      lowStockCount: product.variants.filter((v) => v.stockQty < 30).length,
      unreadChats,
      openChats: chatSessions.filter((c) => c.status === 'OPEN').length,
      awaitingPaymentOrders: orders.filter(
        (o) =>
          o.status !== 'CANCELLED' &&
          (o.paymentStatus === 'AWAITING_PAYMENT' || o.paymentStatus === 'PROOF_SUBMITTED')
      ).length,
    },
    product,
    storefront,
    paymentSettings,
    orders,
    reviews,
    coupons,
    messages,
    subscribers,
    chatSessions,
  });
}
