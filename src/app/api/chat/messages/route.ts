import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { getDb, mapChatMessage, mapChatSession, nowUtc } from '@/lib/db';

const CHAT_COOKIE = 'vovelle_chat_sid';

export async function GET(req: NextRequest) {
  const cookieStore = await cookies();
  const sessionId =
    req.nextUrl.searchParams.get('sessionId') || cookieStore.get(CHAT_COOKIE)?.value || '';
  const markRead = req.nextUrl.searchParams.get('markRead') !== 'false';

  if (!sessionId) {
    return NextResponse.json({ session: null, messages: [] });
  }

  const db = await getDb();
  const sessionRow = await db.get('SELECT * FROM chat_sessions WHERE id = ? LIMIT 1', [sessionId]);
  if (!sessionRow) {
    return NextResponse.json({ session: null, messages: [] });
  }

  if (markRead && Number(sessionRow.unread_customer) > 0) {
    await db.run('UPDATE chat_sessions SET unread_customer = 0 WHERE id = ?', [sessionId]);
    sessionRow.unread_customer = 0;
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
    const cookieStore = await cookies();
    const body = (await req.json()) as {
      sessionId?: string;
      message?: string;
    };

    const sessionId = body.sessionId || cookieStore.get(CHAT_COOKIE)?.value || '';
    const text = (body.message || '').trim();

    if (!sessionId) {
      return NextResponse.json({ error: 'Chat session missing.' }, { status: 400 });
    }
    if (!text) {
      return NextResponse.json({ error: 'Message cannot be empty.' }, { status: 400 });
    }

    const db = await getDb();
    const sessionRow = await db.get('SELECT * FROM chat_sessions WHERE id = ? LIMIT 1', [sessionId]);
    if (!sessionRow) {
      return NextResponse.json({ error: 'Chat session not found.' }, { status: 404 });
    }

    const now = nowUtc();
    const senderName = String(sessionRow.customer_name || 'Customer');

    const msgId = await db.insertId(
      'INSERT INTO chat_messages (session_id, sender_role, sender_name, body, created_at) VALUES (?, ?, ?, ?, ?)',
      [sessionId, 'customer', senderName, text, now]
    );

    await db.run(
      `UPDATE chat_sessions
       SET status = 'OPEN',
           unread_admin = unread_admin + 1,
           unread_customer = 0,
           last_message_preview = ?,
           last_message_at = ?
       WHERE id = ?`,
      [text.slice(0, 140), now, sessionId]
    );

    const created = (await db.get('SELECT * FROM chat_messages WHERE id = ?', [msgId])) as Record<
      string,
      unknown
    >;
    const updatedSession = (await db.get('SELECT * FROM chat_sessions WHERE id = ?', [
      sessionId,
    ])) as Record<string, unknown>;

    return NextResponse.json(
      {
        session: mapChatSession(updatedSession),
        message: mapChatMessage(created),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/chat/messages error:', err);
    return NextResponse.json({ error: 'Failed to send message.' }, { status: 500 });
  }
}
