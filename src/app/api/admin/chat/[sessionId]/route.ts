import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb, mapChatSession } from '@/lib/db';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ sessionId: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const { sessionId } = await context.params;
  const body = (await req.json()) as { status?: 'OPEN' | 'RESOLVED'; orderNumber?: string };

  const db = await getDb();
  const existing = await db.get('SELECT * FROM chat_sessions WHERE id = ? LIMIT 1', [sessionId]);
  if (!existing) {
    return NextResponse.json({ error: 'Chat session not found.' }, { status: 404 });
  }

  const nextStatus =
    body.status === 'RESOLVED' || body.status === 'OPEN'
      ? body.status
      : (String(existing.status) as 'OPEN' | 'RESOLVED');
  const nextOrder =
    body.orderNumber !== undefined
      ? String(body.orderNumber).trim().toUpperCase()
      : String(existing.order_number || '');

  await db.run(
    'UPDATE chat_sessions SET status = ?, order_number = ?, unread_admin = 0 WHERE id = ?',
    [nextStatus, nextOrder, sessionId]
  );

  const updated = (await db.get('SELECT * FROM chat_sessions WHERE id = ?', [
    sessionId,
  ])) as Record<string, unknown>;
  return NextResponse.json({ session: mapChatSession(updated) });
}
