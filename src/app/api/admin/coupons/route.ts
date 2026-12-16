import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb, mapCouponRow } from '@/lib/db';

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const body = (await req.json()) as {
    code?: string;
    type?: 'percent' | 'fixed';
    value?: number;
    minOrderCents?: number;
  };

  const code = (body.code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const type = body.type === 'fixed' ? 'fixed' : 'percent';
  const value = Math.max(1, Math.floor(Number(body.value || 10)));
  const minOrderCents = Math.max(0, Math.floor(Number(body.minOrderCents || 0)));

  if (code.length < 3) {
    return NextResponse.json(
      { error: 'Coupon code must be at least 3 characters.' },
      { status: 400 }
    );
  }

  const db = await getDb();
  const exists = await db.get('SELECT id FROM coupons WHERE UPPER(code) = ?', [code]);
  if (exists) {
    return NextResponse.json({ error: 'Coupon code already exists.' }, { status: 409 });
  }

  const id = await db.insertId(
    'INSERT INTO coupons (code, type, value, min_order_cents, active) VALUES (?, ?, ?, ?, 1)',
    [code, type, type === 'percent' ? Math.min(80, value) : value, minOrderCents]
  );

  const created = (await db.get('SELECT * FROM coupons WHERE id = ?', [id])) as Record<
    string,
    unknown
  >;

  return NextResponse.json({ coupon: mapCouponRow(created) }, { status: 201 });
}
