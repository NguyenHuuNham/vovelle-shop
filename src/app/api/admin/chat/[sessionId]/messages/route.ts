import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb, mapChatMessage, mapChatSession, nowUtc } from '@/lib/db';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ sessionId: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const { sessionId } = await context.params;
  const body = (await req.json()) as { message?: string };
  const text = (body.message || '').trim();
  if (!text) {
    return NextResponse.json({ error: 'Reply cannot be empty.' }, { status: 400 });
  }

  const db = await getDb();
  const session = await db.get('SELECT * FROM chat_sessions WHERE id = ? LIMIT 1', [sessionId]);
  if (!session) {
    return NextResponse.json({ error: 'Chat session not found.' }, { status: 404 });
  }

  const now = nowUtc();
  const senderName = user.fullName || 'VOVELLE Support';
  const msgId = await db.insertId(
    'INSERT INTO chat_messages (session_id, sender_role, sender_name, body, created_at) VALUES (?, ?, ?, ?, ?)',
    [sessionId, 'admin', senderName, text, now]
  );

  await db.run(
    `UPDATE chat_sessions
     SET status = 'OPEN',
         unread_admin = 0,
         unread_customer = unread_customer + 1,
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
}
