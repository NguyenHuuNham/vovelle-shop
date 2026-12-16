import { NextResponse } from 'next/server';
import { getApprovedReviews, getFlagshipProduct, getStorefrontConfig } from '@/lib/db';
import { buildBundleTiers } from '@/lib/pricing';

export async function GET() {
  try {
    const [product, storefront] = await Promise.all([getFlagshipProduct(), getStorefrontConfig()]);
    const reviews = await getApprovedReviews(product.id);
    return NextResponse.json({
      product,
      bundles: buildBundleTiers(storefront.pricing),
      reviews,
      storefront,
    });
  } catch (err) {
    console.error('GET /api/products error:', err);
    return NextResponse.json({ error: 'Failed to load catalog' }, { status: 500 });
  }
}
