import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, readReceiptOrderNumbers } from '@/lib/auth';
import { getDb, mapOrderRow, nowUtc } from '@/lib/db';
import { sanitizeImageUrl } from '@/lib/storefront-config';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await context.params;
  const body = (await req.json()) as {
    paymentReference?: string;
    paymentProofUrl?: string;
    customerEmail?: string;
  };

  const db = await getDb();
  const row = await db.get('SELECT * FROM orders WHERE UPPER(order_number) = UPPER(?) LIMIT 1', [
    orderNumber,
  ]);
  if (!row) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  }

  // Authorization check: must hold HttpOnly receipt cookie, own user account, be admin, or verify exact customer email
  const [user, receiptOrders] = await Promise.all([getCurrentUser(), readReceiptOrderNumbers()]);
  const orderNumUpper = String(row.order_number).toUpperCase();
  const isOwnerCookie = receiptOrders.includes(orderNumUpper);
  const isOwnerUser = Boolean(user && row.user_id && Number(row.user_id) === user.id);
  const isAdmin = user?.role === 'admin';
  const emailMatch =
    typeof body.customerEmail === 'string' &&
    body.customerEmail.trim().toLowerCase() === String(row.customer_email).toLowerCase();

  if (!isOwnerCookie && !isOwnerUser && !isAdmin && !emailMatch) {
    return NextResponse.json(
      { error: 'Please verify your order email to submit payment confirmation.' },
      { status: 403 }
    );
  }

  const currentPayStatus = String(row.payment_status || 'AWAITING_PAYMENT');
  if (currentPayStatus === 'PAID') {
    return NextResponse.json(
      { error: 'Payment for this order has already been verified.' },
      { status: 409 }
    );
  }

  const paymentReference = String(body.paymentReference || '').trim().slice(0, 140);
  const paymentProofUrl = sanitizeImageUrl(body.paymentProofUrl, '', true);

  if (!paymentReference && !paymentProofUrl) {
    return NextResponse.json(
      { error: 'Please provide a transaction reference or upload a payment receipt screenshot.' },
      { status: 400 }
    );
  }

  const now = nowUtc();
  await db.run(
    `UPDATE orders
     SET payment_status = 'PROOF_SUBMITTED',
         payment_reference = COALESCE(NULLIF(?, ''), payment_reference),
         payment_proof_url = COALESCE(NULLIF(?, ''), payment_proof_url),
         updated_at = ?
     WHERE id = ?`,
    [paymentReference, paymentProofUrl, now, Number(row.id)]
  );

  // Notify linked live chat if one exists
  const linkedChat = await db.get(
    'SELECT id FROM chat_sessions WHERE UPPER(order_number) = UPPER(?) ORDER BY last_message_at DESC LIMIT 1',
    [orderNumUpper]
  );
  if (linkedChat) {
    const notice = `Customer submitted payment confirmation for ${orderNumUpper}${
      paymentReference ? ` (Ref: ${paymentReference})` : ''
    }.`;
    await db.run(
      'INSERT INTO chat_messages (session_id, sender_role, sender_name, body, created_at) VALUES (?, ?, ?, ?, ?)',
      [String(linkedChat.id), 'system', 'VOVELLE Payments', notice, now]
    );
    await db.run(
      'UPDATE chat_sessions SET unread_admin = unread_admin + 1, last_message_preview = ?, last_message_at = ? WHERE id = ?',
      [notice.slice(0, 140), now, String(linkedChat.id)]
    );
  }

  const updated = (await db.get('SELECT * FROM orders WHERE id = ?', [Number(row.id)])) as Record<
    string,
    unknown
  >;
  return NextResponse.json({ ok: true, order: await mapOrderRow(updated, db) });
}
