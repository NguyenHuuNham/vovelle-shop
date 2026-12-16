import React from 'react';
import { notFound } from 'next/navigation';
import { getApprovedReviews, getFlagshipProduct } from '@/lib/db';
import { ProductClient } from '@/components/ProductClient';

export const dynamic = 'force-dynamic';

const ALLOWED_SLUGS = new Set(['vovelle-projector-kit', 'pawsgotwings-projector-kit']);

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ design?: string }>;
}) {
  const { slug } = await params;
  if (!ALLOWED_SLUGS.has(slug)) {
    notFound();
  }

  const { design } = await searchParams;
  const product = await getFlagshipProduct();
  const reviews = await getApprovedReviews(product.id);

  return <ProductClient product={product} reviews={reviews} initialDesign={design} />;
}
