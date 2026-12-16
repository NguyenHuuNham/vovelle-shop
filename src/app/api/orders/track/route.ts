import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, readReceiptOrderNumbers } from '@/lib/auth';
import { getDb, mapOrderRow, sanitizePublicOrder } from '@/lib/db';

export async function GET(req: NextRequest) {
  const orderNumber = (req.nextUrl.searchParams.get('orderNumber') || '').trim().toUpperCase();
  const email = (req.nextUrl.searchParams.get('email') || '').trim().toLowerCase();
  const trackingCode = (req.nextUrl.searchParams.get('trackingCode') || '').trim().toUpperCase();

  if (!orderNumber && !trackingCode) {
    return NextResponse.json(
      { error: 'Enter your Order Number (e.g. VVL-2026-88421) or Tracking Code.' },
      { status: 400 }
    );
  }

  const db = await getDb();
  let row: Record<string, unknown> | undefined;

  if (trackingCode) {
    row = await db.get('SELECT * FROM orders WHERE UPPER(tracking_code) = ? LIMIT 1', [
      trackingCode,
    ]);
  } else if (email) {
    row = await db.get(
      'SELECT * FROM orders WHERE UPPER(order_number) = ? AND LOWER(customer_email) = ? LIMIT 1',
      [orderNumber, email]
    );
  } else {
    row = await db.get('SELECT * FROM orders WHERE UPPER(order_number) = ? LIMIT 1', [orderNumber]);
  }

  if (!row) {
    return NextResponse.json(
      { error: 'No matching order found. Check your order number and email and try again.' },
      { status: 404 }
    );
  }

  const order = await mapOrderRow(row, db);
  const [user, receiptOrders] = await Promise.all([getCurrentUser(), readReceiptOrderNumbers()]);
  const isOwner =
    user?.role === 'admin' ||
    Boolean(user && order.userId === user.id) ||
    receiptOrders.includes(order.orderNumber.toUpperCase()) ||
    Boolean(email && email === order.customerEmail.toLowerCase());

  return NextResponse.json(
    { order: isOwner ? order : sanitizePublicOrder(order) },
    { headers: { 'Cache-Control': 'no-store, private' } }
  );
}
