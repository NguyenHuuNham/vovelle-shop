import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, readReceiptOrderNumbers } from '@/lib/auth';
import { getDb, mapOrderRow, sanitizePublicOrder } from '@/lib/db';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await context.params;
  const db = await getDb();
  const row = await db.get('SELECT * FROM orders WHERE UPPER(order_number) = UPPER(?) LIMIT 1', [
    orderNumber,
  ]);

  if (!row) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  }

  const order = await mapOrderRow(row, db);
  const [user, receiptOrders] = await Promise.all([getCurrentUser(), readReceiptOrderNumbers()]);
  const isPrivileged =
    user?.role === 'admin' ||
    Boolean(user && order.userId === user.id) ||
    receiptOrders.includes(order.orderNumber.toUpperCase());

  return NextResponse.json(
    { order: isPrivileged ? order : sanitizePublicOrder(order) },
    { headers: { 'Cache-Control': 'no-store, private' } }
  );
}
