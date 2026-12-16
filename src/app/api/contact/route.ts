import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      phone?: string;
      comment?: string;
    };

    const name = (body.name || '').trim();
    const email = (body.email || '').trim().toLowerCase();
    const phone = (body.phone || '').trim();
    const comment = (body.comment || '').trim();

    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (comment.length < 5) {
      return NextResponse.json({ error: 'Please tell us how we can help.' }, { status: 400 });
    }

    const db = await getDb();
    const id = await db.insertId(
      `INSERT INTO contact_messages (name, email, phone, comment, status) VALUES (?, ?, ?, ?, 'NEW')`,
      [name || 'Guest', email, phone, comment]
    );

    return NextResponse.json(
      {
        ok: true,
        id,
        message: 'Message received! Our VOVELLE care team will reply within 24 hours.',
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/contact error:', err);
    return NextResponse.json({ error: 'Failed to submit message.' }, { status: 500 });
  }
}
