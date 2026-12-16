import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const { id } = await context.params;
  const body = (await req.json()) as { status?: string };
  const status =
    body.status === 'REPLIED' || body.status === 'ARCHIVED' ? body.status : 'NEW';
  const db = await getDb();
  await db.run('UPDATE contact_messages SET status = ? WHERE id = ?', [status, Number(id)]);
  return NextResponse.json({ ok: true });
}
