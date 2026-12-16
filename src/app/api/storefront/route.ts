import { NextResponse } from 'next/server';
import { getFlagshipProduct, getStorefrontConfig } from '@/lib/db';
import { buildBundleTiers } from '@/lib/pricing';

export const dynamic = 'force-dynamic';

export async function GET() {
  const [config, product] = await Promise.all([getStorefrontConfig(), getFlagshipProduct()]);
  return NextResponse.json(
    {
      config,
      product,
      bundles: buildBundleTiers(config.pricing),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
