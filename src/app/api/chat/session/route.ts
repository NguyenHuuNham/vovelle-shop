import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { getDb, mapChatMessage, mapChatSession, nowUtc } from '@/lib/db';

const CHAT_COOKIE = 'vovelle_chat_sid';

export async function GET(req: NextRequest) {
  const cookieStore = await cookies();
  const sessionId =
    req.nextUrl.searchParams.get('sessionId') || cookieStore.get(CHAT_COOKIE)?.value || '';
  if (!sessionId) {
    return NextResponse.json({ session: null, messages: [] });
  }

  const db = await getDb();
  const sessionRow = await db.get('SELECT * FROM chat_sessions WHERE id = ? LIMIT 1', [sessionId]);
  if (!sessionRow) {
    return NextResponse.json({ session: null, messages: [] });
  }

  const msgRows = await db.all(
    'SELECT * FROM chat_messages WHERE session_id = ? ORDER BY id ASC',
    [sessionId]
  );

  return NextResponse.json({
    session: mapChatSession(sessionRow),
    messages: msgRows.map(mapChatMessage),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      customerName?: string;
      customerEmail?: string;
      orderNumber?: string;
      initialMessage?: string;
    };

    const customerName = (body.customerName || '').trim() || 'Guest Shopper';
    const customerEmail = (body.customerEmail || '').trim().toLowerCase();
    const orderNumber = (body.orderNumber || '').trim().toUpperCase();
    const initialMessage = (body.initialMessage || '').trim();

    if (initialMessage.length < 1) {
      return NextResponse.json({ error: 'Please type a message to start chatting.' }, { status: 400 });
    }

    const db = await getDb();
    const now = nowUtc();
    const sessionId = `chat_${crypto.randomBytes(10).toString('hex')}`;

    await db.run(
      `INSERT INTO chat_sessions (
        id, customer_name, customer_email, order_number, status,
        unread_admin, unread_customer, last_message_preview, last_message_at, created_at
      ) VALUES (?, ?, ?, ?, 'OPEN', 1, 0, ?, ?, ?)`,
      [sessionId, customerName, customerEmail, orderNumber, initialMessage.slice(0, 140), now, now]
    );

    // Friendly instant system greeting + customer's first message
    await db.run(
      'INSERT INTO chat_messages (session_id, sender_role, sender_name, body, created_at) VALUES (?, ?, ?, ?, ?)',
      [
        sessionId,
        'system',
        'VOVELLE Concierge',
        'Welcome to VOVELLE Live Support! Our team has received your message and will reply right here shortly.',
        now,
      ]
    );

    await db.run(
      'INSERT INTO chat_messages (session_id, sender_role, sender_name, body, created_at) VALUES (?, ?, ?, ?, ?)',
      [sessionId, 'customer', customerName, initialMessage, now]
    );

    const sessionRow = (await db.get('SELECT * FROM chat_sessions WHERE id = ?', [
      sessionId,
    ])) as Record<string, unknown>;
    const msgRows = await db.all(
      'SELECT * FROM chat_messages WHERE session_id = ? ORDER BY id ASC',
      [sessionId]
    );

    const res = NextResponse.json(
      {
        session: mapChatSession(sessionRow),
        messages: msgRows.map(mapChatMessage),
      },
      { status: 201 }
    );
    res.cookies.set(CHAT_COOKIE, sessionId, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (err) {
    console.error('POST /api/chat/session error:', err);
    return NextResponse.json({ error: 'Unable to start live chat.' }, { status: 500 });
  }
}
