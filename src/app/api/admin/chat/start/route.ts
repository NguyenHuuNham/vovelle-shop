import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb, mapChatSession, nowUtc } from '@/lib/db';

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const body = (await req.json()) as {
    customerName?: string;
    customerEmail?: string;
    orderNumber?: string;
  };

  const customerName = (body.customerName || 'Customer').trim();
  const customerEmail = (body.customerEmail || '').trim().toLowerCase();
  const orderNumber = (body.orderNumber || '').trim().toUpperCase();

  const db = await getDb();

  // Reuse existing conversation linked to this order or email if present
  let existing: Record<string, unknown> | undefined;
  if (orderNumber) {
    existing = await db.get(
      'SELECT * FROM chat_sessions WHERE UPPER(order_number) = UPPER(?) ORDER BY last_message_at DESC LIMIT 1',
      [orderNumber]
    );
  }
  if (!existing && customerEmail) {
    existing = await db.get(
      'SELECT * FROM chat_sessions WHERE LOWER(customer_email) = LOWER(?) ORDER BY last_message_at DESC LIMIT 1',
      [customerEmail]
    );
  }

  if (existing) {
    if (orderNumber && !existing.order_number) {
      await db.run('UPDATE chat_sessions SET order_number = ?, status = \'OPEN\' WHERE id = ?', [
        orderNumber,
        String(existing.id),
      ]);
      existing.order_number = orderNumber;
      existing.status = 'OPEN';
    }
    return NextResponse.json({ session: mapChatSession(existing) });
  }

  const sessionId = `chat_${crypto.randomBytes(10).toString('hex')}`;
  const now = nowUtc();
  const greeting = orderNumber
    ? `Hi ${customerName}, VOVELLE Order Fulfillment has opened a direct support chat for order ${orderNumber}.`
    : `Hi ${customerName}, VOVELLE Support is here and ready to help!`;

  await db.run(
    `INSERT INTO chat_sessions (
      id, customer_name, customer_email, order_number, status,
      unread_admin, unread_customer, last_message_preview, last_message_at, created_at
    ) VALUES (?, ?, ?, ?, 'OPEN', 0, 1, ?, ?, ?)`,
    [sessionId, customerName, customerEmail, orderNumber, greeting.slice(0, 140), now, now]
  );

  await db.run(
    'INSERT INTO chat_messages (session_id, sender_role, sender_name, body, created_at) VALUES (?, ?, ?, ?, ?)',
    [sessionId, 'admin', user.fullName || 'VOVELLE Support', greeting, now]
  );

  const created = (await db.get('SELECT * FROM chat_sessions WHERE id = ?', [
    sessionId,
  ])) as Record<string, unknown>;
  return NextResponse.json({ session: mapChatSession(created) }, { status: 201 });
}
