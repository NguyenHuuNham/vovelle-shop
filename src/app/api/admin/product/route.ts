import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb, getFlagshipProduct, getStorefrontConfig, saveStorefrontConfig } from '@/lib/db';

export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const body = (await req.json()) as {
    title?: string;
    subtitle?: string;
    description?: string;
    basePriceCents?: number;
    compareAtCents?: number;
    ratingAvg?: number;
    happyOwnersCount?: number;
  };

  const product = await getFlagshipProduct();
  const title = (body.title ?? product.title).trim().slice(0, 140);
  const subtitle = (body.subtitle ?? product.subtitle).trim().slice(0, 400);
  const description = (body.description ?? product.description).trim().slice(0, 2000);
  const basePriceCents = Math.max(
    100,
    Math.min(500_000, Math.round(Number(body.basePriceCents ?? product.basePriceCents)))
  );
  const compareAtCents = Math.max(
    basePriceCents,
    Math.min(500_000, Math.round(Number(body.compareAtCents ?? product.compareAtCents)))
  );
  const ratingAvg = Math.max(
    1,
    Math.min(5, Math.round(Number(body.ratingAvg ?? product.ratingAvg) * 10) / 10)
  );
  const happyOwnersCount = Math.max(
    0,
    Math.min(9_999_999, Math.round(Number(body.happyOwnersCount ?? product.happyOwnersCount)))
  );

  if (!title) {
    return NextResponse.json({ error: 'Product title cannot be empty.' }, { status: 400 });
  }

  const db = await getDb();
  await db.run(
    `UPDATE products
     SET title = ?, subtitle = ?, description = ?, base_price_cents = ?, compare_at_cents = ?, rating_avg = ?, happy_owners_count = ?
     WHERE id = ?`,
    [title, subtitle, description, basePriceCents, compareAtCents, ratingAvg, happyOwnersCount, product.id]
  );

  // Sync single & compare-at unit pricing into storefront pricing config
  const cfg = await getStorefrontConfig();
  if (
    cfg.pricing.singleUnitCents !== basePriceCents ||
    cfg.pricing.compareUnitCents !== compareAtCents
  ) {
    await saveStorefrontConfig({
      ...cfg,
      pricing: {
        ...cfg.pricing,
        singleUnitCents: basePriceCents,
        compareUnitCents: compareAtCents,
      },
    });
  }

  const updated = await getFlagshipProduct();
  return NextResponse.json({ ok: true, product: updated });
}
