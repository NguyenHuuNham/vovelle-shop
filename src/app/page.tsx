import React from 'react';
import { getApprovedReviews, getFlagshipProduct } from '@/lib/db';
import { HomeClient } from '@/components/HomeClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const product = await getFlagshipProduct();
  const reviews = await getApprovedReviews(product.id);
  return <HomeClient product={product} reviews={reviews} />;
}
