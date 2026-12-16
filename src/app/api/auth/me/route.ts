import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb, mapOrderRow, mapUserPublic } from '@/lib/db';
import type { ShippingAddress } from '@/lib/types';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null, orders: [] });
  }

  const db = await getDb();
  const rows = await db.all(
    'SELECT * FROM orders WHERE user_id = ? OR LOWER(customer_email) = LOWER(?) ORDER BY id DESC',
    [user.id, user.email]
  );

  const orders = await Promise.all(rows.map((r) => mapOrderRow(r, db)));
  return NextResponse.json({ user, orders });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });
  }

  const body = (await req.json()) as {
    fullName?: string;
    phone?: string;
    defaultAddress?: ShippingAddress | null;
  };

  const db = await getDb();
  const fullName = (body.fullName || user.fullName).trim();
  const phone = (body.phone ?? user.phone).trim();
  const addressJson =
    body.defaultAddress !== undefined
      ? body.defaultAddress
        ? JSON.stringify(body.defaultAddress)
        : null
      : user.defaultAddress
        ? JSON.stringify(user.defaultAddress)
        : null;

  await db.run('UPDATE users SET full_name = ?, phone = ?, default_address_json = ? WHERE id = ?', [
    fullName,
    phone,
    addressJson,
    user.id,
  ]);

  const updated = (await db.get('SELECT * FROM users WHERE id = ?', [user.id])) as Record<
    string,
    unknown
  >;
  return NextResponse.json({ user: mapUserPublic(updated) });
}
