import { NextRequest, NextResponse } from 'next/server';
import { createSession, SESSION_COOKIE } from '@/lib/auth';
import { getDb, mapUserPublic, verifyPassword } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const db = await getDb();
    const userRow = await db.get('SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1', [email]);

    if (!userRow || !verifyPassword(password, String(userRow.password_hash))) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const { token, expiresAt } = await createSession(Number(userRow.id));
    const res = NextResponse.json({ user: mapUserPublic(userRow) });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      expires: expiresAt,
    });
    return res;
  } catch (err) {
    console.error('POST /api/auth/login error:', err);
    return NextResponse.json({ error: 'Login failed.' }, { status: 500 });
  }
}
