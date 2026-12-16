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

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const body = (await req.json()) as {
    name?: string;
    sku?: string;
    tagline?: string;
    accentHex?: string;
    imageUrl?: string;
    swatchUrl?: string;
    galleryUrl?: string;
    stockQty?: number;
  };

  const name = (body.name || '').trim().slice(0, 60);
  if (!name) {
    return NextResponse.json({ error: 'Variant name is required.' }, { status: 400 });
  }

  const product = await getFlagshipProduct();
  const sku = (
    body.sku?.trim() ||
    `VVL-GW-${name.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)}-${Date.now().toString().slice(-3)}`
  ).slice(0, 40);
  const tagline = (body.tagline || 'Signature luminous wing projection edition.').trim().slice(0, 180);
  const accentHex = sanitizeHex(body.accentHex, '#00E5FF');
  const glowRgba = hexToGlowRgba(accentHex);
  const imageUrl = sanitizeImageUrl(body.imageUrl, '/images/products/blue-angel.jpg');
  const swatchUrl = sanitizeImageUrl(body.swatchUrl || imageUrl, imageUrl);
  const galleryUrl = sanitizeImageUrl(body.galleryUrl || imageUrl, imageUrl);
  const stockQty = Math.max(0, Math.min(99999, Math.floor(Number(body.stockQty ?? 50))));
  const sortOrder = product.variants.length + 1;

  const db = await getDb();
  try {
    const id = await db.insertId(
      `INSERT INTO product_variants
       (product_id, sku, name, tagline, accent_hex, glow_rgba, image_url, swatch_url, gallery_url, stock_qty, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        product.id,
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
      ]
    );
    const updated = await getFlagshipProduct();
    return NextResponse.json({ ok: true, id, product: updated }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Could not create variant.';
    if (/unique|constraint/i.test(msg)) {
      return NextResponse.json({ error: 'SKU already exists. Choose a unique SKU.' }, { status: 409 });
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
