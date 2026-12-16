import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string };
    const email = (body.email || '').trim().toLowerCase();

    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
    }

    const db = await getDb();
    const exists = await db.get('SELECT id FROM newsletter_subscribers WHERE LOWER(email) = ?', [
      email,
    ]);

    if (exists) {
      return NextResponse.json({
        ok: true,
        alreadySubscribed: true,
        message: "You're already on the early-access list for new VOVELLE wing drops!",
      });
    }

    await db.run('INSERT INTO newsletter_subscribers (email) VALUES (?)', [email]);
    return NextResponse.json(
      {
        ok: true,
        alreadySubscribed: false,
        message: 'Welcome to VOVELLE! New wing drops & code VOVELLE10 (10% off) unlocked.',
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/newsletter error:', err);
    return NextResponse.json({ error: 'Subscription failed.' }, { status: 500 });
  }
}
