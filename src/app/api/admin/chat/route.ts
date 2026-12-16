import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb, mapChatMessage, mapChatSession } from '@/lib/db';

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const db = await getDb();
  const activeSessionId = (req.nextUrl.searchParams.get('sessionId') || '').trim();

  let messages: ReturnType<typeof mapChatMessage>[] = [];
  if (activeSessionId) {
    await db.run('UPDATE chat_sessions SET unread_admin = 0 WHERE id = ?', [activeSessionId]);
    const rows = await db.all(
      'SELECT * FROM chat_messages WHERE session_id = ? ORDER BY id ASC',
      [activeSessionId]
    );
    messages = rows.map(mapChatMessage);
  }

  const sessionRows = await db.all(
    'SELECT * FROM chat_sessions ORDER BY CASE WHEN status = \'OPEN\' THEN 0 ELSE 1 END, last_message_at DESC'
  );
  const sessions = sessionRows.map(mapChatSession);
  const totalUnread = sessions.reduce((sum, s) => sum + s.unreadAdmin, 0);

  return NextResponse.json({ sessions, totalUnread, messages });
}
