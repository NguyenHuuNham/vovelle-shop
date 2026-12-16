import { NextRequest, NextResponse } from 'next/server';
import { createSession, SESSION_COOKIE } from '@/lib/auth';
import { getDb, hashPassword, mapUserPublic } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      email?: string;
      password?: string;
      fullName?: string;
      phone?: string;
    };

    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';
    const fullName = (body.fullName || '').trim();
    const phone = (body.phone || '').trim();

    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters.' },
        { status: 400 }
      );
    }
    if (fullName.length < 2) {
      return NextResponse.json({ error: 'Enter your full name.' }, { status: 400 });
    }

    const db = await getDb();
    const exists = await db.get('SELECT id FROM users WHERE LOWER(email) = ?', [email]);
    if (exists) {
      return NextResponse.json(
        { error: 'An account with this email already exists. Please log in.' },
        { status: 409 }
      );
    }

    const userId = await db.insertId(
      `INSERT INTO users (email, password_hash, full_name, phone, role) VALUES (?, ?, ?, ?, 'customer')`,
      [email, hashPassword(password), fullName, phone]
    );

    await db.run('UPDATE orders SET user_id = ? WHERE LOWER(customer_email) = ? AND user_id IS NULL', [
      userId,
      email,
    ]);

    const { token, expiresAt } = await createSession(userId);
    const userRow = (await db.get('SELECT * FROM users WHERE id = ?', [userId])) as Record<
      string,
      unknown
    >;

    const res = NextResponse.json({ user: mapUserPublic(userRow) }, { status: 201 });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      expires: expiresAt,
    });
    return res;
  } catch (err) {
    console.error('POST /api/auth/register error:', err);
    return NextResponse.json({ error: 'Registration failed.' }, { status: 500 });
  }
}
