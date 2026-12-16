import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import {
  buildTimelineForStatus,
  getDb,
  mapOrderRow,
  nowUtc,
  withTransaction,
} from '@/lib/db';
import type { OrderStatus, OrderTimelineStep, PaymentStatus } from '@/lib/types';

const VALID_STATUSES: OrderStatus[] = [
  'PENDING',
  'PROCESSING',
  'PACKED',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
];

const VALID_PAYMENT_STATUSES: PaymentStatus[] = [
  'AWAITING_PAYMENT',
  'PROOF_SUBMITTED',
  'PAID',
  'REFUNDED',
];

type FulfillmentAction =
  | 'APPROVE'
  | 'PACK'
  | 'SHIP'
  | 'DELIVER'
  | 'CANCEL'
  | 'MARK_PAID'
  | 'MARK_REFUNDED'
  | 'UPDATE';

const ACTION_TO_STATUS: Partial<Record<FulfillmentAction, OrderStatus>> = {
  APPROVE: 'PROCESSING',
  PACK: 'PACKED',
  SHIP: 'SHIPPED',
  DELIVER: 'DELIVERED',
  CANCEL: 'CANCELLED',
};

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const { id } = await context.params;
  const orderId = Number(id);
  const body = (await req.json()) as {
    action?: FulfillmentAction;
    status?: OrderStatus;
    paymentStatus?: PaymentStatus;
    trackingCode?: string;
    carrier?: string;
    adminNote?: string;
    dispatchNote?: string;
  };

  const db = await getDb();
  const existing = await db.get('SELECT * FROM orders WHERE id = ?', [orderId]);
  if (!existing) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  }

  const prevStatus = String(existing.status) as OrderStatus;
  let nextStatus: OrderStatus = prevStatus;
  if (body.action && ACTION_TO_STATUS[body.action]) {
    nextStatus = ACTION_TO_STATUS[body.action]!;
  } else if (body.status && VALID_STATUSES.includes(body.status)) {
    nextStatus = body.status;
  }

  const prevPaymentStatus = String(existing.payment_status || 'AWAITING_PAYMENT') as PaymentStatus;
  let nextPaymentStatus: PaymentStatus = prevPaymentStatus;
  if (body.action === 'MARK_PAID') {
    nextPaymentStatus = 'PAID';
  } else if (body.action === 'MARK_REFUNDED') {
    nextPaymentStatus = 'REFUNDED';
  } else if (body.paymentStatus && VALID_PAYMENT_STATUSES.includes(body.paymentStatus)) {
    nextPaymentStatus = body.paymentStatus;
  }

  const nextTracking =
    body.trackingCode !== undefined
      ? String(body.trackingCode).trim().toUpperCase() || String(existing.tracking_code)
      : String(existing.tracking_code);
  const nextCarrier =
    body.carrier !== undefined
      ? String(body.carrier).trim() || String(existing.carrier || 'USPS Priority')
      : String(existing.carrier || 'USPS Priority');
  const nextAdminNote =
    body.adminNote !== undefined
      ? String(body.adminNote).trim()
      : body.dispatchNote !== undefined
        ? String(body.dispatchNote).trim()
        : String(existing.admin_note || '');

  const now = nowUtc();
  const approvedAt =
    existing.approved_at
      ? String(existing.approved_at)
      : nextStatus === 'PROCESSING' ||
          nextStatus === 'PACKED' ||
          nextStatus === 'SHIPPED' ||
          nextStatus === 'DELIVERED'
        ? now
        : null;
  const shippedAt =
    existing.shipped_at
      ? String(existing.shipped_at)
      : nextStatus === 'SHIPPED' || nextStatus === 'DELIVERED'
        ? now
        : null;

  // Build updated timeline preserving prior completed timestamps & adding carrier/note context
  const oldTimeline: OrderTimelineStep[] = (() => {
    try {
      return JSON.parse(String(existing.timeline_json)) as OrderTimelineStep[];
    } catch {
      return [];
    }
  })();

  const freshTimeline = buildTimelineForStatus(
    nextStatus,
    Number(existing.priority_processing_cents) > 0,
    Boolean(existing.free_goodie_bag),
    String(existing.created_at)
  );

  const prevByStatus = new Map(oldTimeline.map((s) => [s.status, s]));
  const mergedTimeline = freshTimeline.map((step) => {
    const prev = prevByStatus.get(step.status);
    let note = step.note;
    if (step.status === 'SHIPPED' && step.completed) {
      note = `Dispatched via ${nextCarrier} · Tracking ${nextTracking}${
        body.dispatchNote ? ` — ${body.dispatchNote.trim()}` : ''
      }`;
    } else if (step.status === 'PROCESSING' && step.completed && body.action === 'APPROVE') {
      note = `Approved by VOVELLE Operations${
        nextAdminNote ? ` — ${nextAdminNote}` : ' · Optical QC & collar check in progress.'
      }`;
    } else if (step.status === 'PACKED' && step.completed && body.action === 'PACK') {
      note = `Packed & sealed at VOVELLE Hub${nextAdminNote ? ` — ${nextAdminNote}` : '.'}`;
    } else if (step.status === 'CANCELLED' && nextAdminNote) {
      note = `Order cancelled — ${nextAdminNote}`;
    } else if (prev && prev.completed && prev.status !== nextStatus) {
      return prev;
    }

    return {
      ...step,
      note,
      timestamp:
        prev && prev.completed && prev.timestamp !== 'Pending' && prev.status !== nextStatus
          ? prev.timestamp
          : step.timestamp,
    };
  });

  const paidAt =
    existing.paid_at
      ? String(existing.paid_at)
      : nextPaymentStatus === 'PAID'
        ? now
        : null;

  await withTransaction(async (tx) => {
    await tx.run(
      `UPDATE orders
       SET status = ?, payment_status = ?, paid_at = ?, tracking_code = ?, carrier = ?, admin_note = ?,
           approved_at = ?, shipped_at = ?, timeline_json = ?, updated_at = ?
       WHERE id = ?`,
      [
        nextStatus,
        nextPaymentStatus,
        paidAt,
        nextTracking,
        nextCarrier,
        nextAdminNote,
        approvedAt,
        shippedAt,
        JSON.stringify(mergedTimeline),
        now,
        orderId,
      ]
    );

    // Restore variant inventory if cancelling an active order
    if (nextStatus === 'CANCELLED' && prevStatus !== 'CANCELLED') {
      const items = await tx.all('SELECT variant_id, quantity FROM order_items WHERE order_id = ?', [
        orderId,
      ]);
      for (const item of items) {
        await tx.run('UPDATE product_variants SET stock_qty = stock_qty + ? WHERE id = ?', [
          Number(item.quantity),
          Number(item.variant_id),
        ]);
      }
    }

    // Notify any linked live chat thread automatically when order status or payment status advances
    if (nextStatus !== prevStatus || nextPaymentStatus !== prevPaymentStatus) {
      const orderNum = String(existing.order_number);
      const linkedChat = await tx.get(
        'SELECT id FROM chat_sessions WHERE UPPER(order_number) = UPPER(?) ORDER BY last_message_at DESC LIMIT 1',
        [orderNum]
      );
      if (linkedChat) {
        let msgText = '';
        if (nextPaymentStatus !== prevPaymentStatus && nextStatus === prevStatus) {
          msgText =
            nextPaymentStatus === 'PAID'
              ? `Payment verified for order ${orderNum}! Thank you — your order is now queued for fulfillment.`
              : nextPaymentStatus === 'REFUNDED'
                ? `Payment for order ${orderNum} has been marked as refunded.`
                : `Payment status updated for order ${orderNum}.`;
        } else {
          const statusSummaryMap: Record<OrderStatus, string> = {
            PENDING: `Order ${orderNum} is awaiting approval.`,
            PROCESSING: `Order ${orderNum} has been approved! VOVELLE is calibrating the LED projectors and preparing your kit.`,
            PACKED: `Order ${orderNum} is packed and sealed at the VOVELLE hub, ready for carrier pickup.`,
            SHIPPED: `Order ${orderNum} has shipped via ${nextCarrier}! Tracking number: ${nextTracking}.`,
            DELIVERED: `Order ${orderNum} has been delivered! Enjoy turning heads on every night walk.`,
            CANCELLED: `Order ${orderNum} has been cancelled and a full refund has been initiated.`,
          };
          msgText = statusSummaryMap[nextStatus];
        }
        await tx.run(
          'INSERT INTO chat_messages (session_id, sender_role, sender_name, body, created_at) VALUES (?, ?, ?, ?, ?)',
          [String(linkedChat.id), 'system', 'VOVELLE Orders', msgText, now]
        );
        await tx.run(
          `UPDATE chat_sessions
           SET unread_customer = unread_customer + 1,
               last_message_preview = ?,
               last_message_at = ?
           WHERE id = ?`,
          [msgText.slice(0, 140), now, String(linkedChat.id)]
        );
      }
    }
  });

  const updated = (await db.get('SELECT * FROM orders WHERE id = ?', [orderId])) as Record<
    string,
    unknown
  >;
  return NextResponse.json({ order: await mapOrderRow(updated, db) });
}
