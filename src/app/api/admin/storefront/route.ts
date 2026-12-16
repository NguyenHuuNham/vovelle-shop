import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb, getFlagshipProduct, getStorefrontConfig, saveStorefrontConfig } from '@/lib/db';
import { DEFAULT_STOREFRONT_CONFIG } from '@/lib/storefront-config';

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }
  const config = await getStorefrontConfig();
  return NextResponse.json({ config });
}

export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const body = (await req.json()) as { config?: unknown; reset?: boolean };
  const target = body.reset ? DEFAULT_STOREFRONT_CONFIG : body.config;
  if (!target || typeof target !== 'object') {
    return NextResponse.json({ error: 'Invalid storefront configuration payload.' }, { status: 400 });
  }

  const saved = await saveStorefrontConfig(target);

  // Keep flagship product base_price_cents & compare_at_cents aligned with pricing config
  try {
    const db = await getDb();
    const product = await getFlagshipProduct();
    await db.run(
      'UPDATE products SET base_price_cents = ?, compare_at_cents = ? WHERE id = ?',
      [saved.pricing.singleUnitCents, saved.pricing.compareUnitCents, product.id]
    );
  } catch {
    // non-fatal sync
  }

  return NextResponse.json({ ok: true, config: saved });
}
