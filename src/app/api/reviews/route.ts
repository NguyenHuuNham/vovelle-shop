import { NextRequest, NextResponse } from 'next/server';
import { getApprovedReviews, getDb, getFlagshipProduct } from '@/lib/db';

export async function GET() {
  const product = await getFlagshipProduct();
  const reviews = await getApprovedReviews(product.id);
  return NextResponse.json({ reviews, totalCount: product.happyOwnersCount + reviews.length });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      authorName?: string;
      dogBreed?: string;
      variantName?: string;
      rating?: number;
      title?: string;
      body?: string;
    };

    const authorName = (body.authorName || '').trim();
    const dogBreed = (body.dogBreed || 'Dog Parent').trim();
    const variantName = (body.variantName || 'Red Devil').trim();
    const rating = Math.max(1, Math.min(5, Math.round(Number(body.rating || 5))));
    const title = (body.title || '').trim();
    const reviewBody = (body.body || '').trim();

    if (authorName.length < 2 || title.length < 3 || reviewBody.length < 10) {
      return NextResponse.json(
        { error: 'Please provide your name, a headline, and at least 10 characters for your review.' },
        { status: 400 }
      );
    }

    const db = await getDb();
    const product = await getFlagshipProduct();
    const newId = await db.insertId(
      `INSERT INTO reviews (product_id, author_name, dog_breed, variant_name, rating, title, body, verified_purchase, approved)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1)`,
      [product.id, authorName, dogBreed, variantName, rating, title, reviewBody]
    );

    const created = (await db.get('SELECT * FROM reviews WHERE id = ?', [newId])) as Record<
      string,
      unknown
    >;

    return NextResponse.json(
      {
        review: {
          id: Number(created.id),
          productId: Number(created.product_id),
          authorName: String(created.author_name),
          dogBreed: String(created.dog_breed),
          variantName: String(created.variant_name),
          rating: Number(created.rating),
          title: String(created.title),
          body: String(created.body),
          verifiedPurchase: Boolean(created.verified_purchase),
          approved: Boolean(created.approved),
          createdAt: String(created.created_at),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/reviews error:', err);
    return NextResponse.json({ error: 'Unable to publish review.' }, { status: 500 });
  }
}
