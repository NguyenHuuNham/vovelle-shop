import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb, getFlagshipProduct } from '@/lib/db';
import { sanitizeHex, sanitizeImageUrl } from '@/lib/storefront-config';

function hexToGlowRgba(hex: string): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return 'rgba(0, 229, 255, 0.40)';
  return `rgba(${r}, ${g}, ${b}, 0.42)`;
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const { id } = await context.params;
  const variantId = Number(id);
  const db = await getDb();
  const existing = await db.get('SELECT * FROM product_variants WHERE id = ?', [variantId]);
  if (!existing) {
    return NextResponse.json({ error: 'Variant not found.' }, { status: 404 });
  }

  const body = (await req.json()) as {
    name?: string;
    sku?: string;
    tagline?: string;
    accentHex?: string;
    glowRgba?: string;
    imageUrl?: string;
    swatchUrl?: string;
    galleryUrl?: string;
    stockQty?: number;
    sortOrder?: number;
  };

  const name = (body.name ?? String(existing.name)).trim().slice(0, 60) || String(existing.name);
  const sku = (body.sku ?? String(existing.sku)).trim().slice(0, 40) || String(existing.sku);
  const tagline = (body.tagline ?? String(existing.tagline)).trim().slice(0, 180);
  const accentHex = sanitizeHex(body.accentHex ?? existing.accent_hex, String(existing.accent_hex));
  const glowRgba =
    body.glowRgba?.trim().slice(0, 60) ||
    (body.accentHex ? hexToGlowRgba(accentHex) : String(existing.glow_rgba));
  const imageUrl = sanitizeImageUrl(body.imageUrl ?? existing.image_url, String(existing.image_url));
  const swatchUrl = sanitizeImageUrl(
    body.swatchUrl ?? existing.swatch_url,
    String(existing.swatch_url)
  );
  const galleryUrl = sanitizeImageUrl(
    body.galleryUrl ?? existing.gallery_url,
    String(existing.gallery_url)
  );
  const stockQty = Math.max(
    0,
    Math.min(99999, Math.floor(Number(body.stockQty ?? existing.stock_qty)))
  );
  const sortOrder = Math.max(
    0,
    Math.min(999, Math.floor(Number(body.sortOrder ?? existing.sort_order)))
  );

  try {
    await db.run(
      `UPDATE product_variants
       SET sku = ?, name = ?, tagline = ?, accent_hex = ?, glow_rgba = ?,
           image_url = ?, swatch_url = ?, gallery_url = ?, stock_qty = ?, sort_order = ?
       WHERE id = ?`,
      [
        sku,
        name,
        tagline,
        accentHex,
        glowRgba,
        imageUrl,
        swatchUrl,
        galleryUrl,
        stockQty,
        sortOrder,
        variantId,
      ]
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to update variant.';
    if (/unique|constraint/i.test(msg)) {
      return NextResponse.json({ error: 'SKU must be unique.' }, { status: 409 });
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  const product = await getFlagshipProduct();
  return NextResponse.json({ ok: true, id: variantId, stockQty, product });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const { id } = await context.params;
  const variantId = Number(id);
  const product = await getFlagshipProduct();
  if (product.variants.length <= 1) {
    return NextResponse.json(
      { error: 'Storefront must keep at least one active variant.' },
      { status: 400 }
    );
  }

  const db = await getDb();
  const res = await db.run('DELETE FROM product_variants WHERE id = ?', [variantId]);
  if (res.changes === 0) {
    return NextResponse.json({ error: 'Variant not found.' }, { status: 404 });
  }

  const updated = await getFlagshipProduct();
  return NextResponse.json({ ok: true, product: updated });
}
