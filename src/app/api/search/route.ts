import { NextRequest, NextResponse } from 'next/server';
import { getFlagshipProduct, getStorefrontConfig } from '@/lib/db';
import { POLICY_LIST } from '@/lib/policies';

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get('q') || '').trim().toLowerCase();
  const [product, storefront] = await Promise.all([getFlagshipProduct(), getStorefrontConfig()]);
  const productFaqs = storefront.productFaqs;

  if (!q) {
    return NextResponse.json({
      variants: product.variants,
      faqs: productFaqs.slice(0, 3),
      pages: [
        { title: product.title, href: '/products/vovelle-projector-kit', kind: 'Product' },
        { title: 'Track Your Order', href: '/track-order', kind: 'Tool' },
        { title: 'Contact Support', href: '/pages/contact', kind: 'Page' },
      ],
    });
  }

  const variants = product.variants.filter(
    (v) =>
      v.name.toLowerCase().includes(q) ||
      v.tagline.toLowerCase().includes(q) ||
      product.title.toLowerCase().includes(q) ||
      'collar wings projector leash dog'.includes(q)
  );

  const faqs = productFaqs
    .filter((f) => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q))
    .slice(0, 5);

  const staticPages = [
    { title: product.title, href: '/products/vovelle-projector-kit', kind: 'Product' },
    { title: 'Track Your Order', href: '/track-order', kind: 'Tool' },
    { title: 'Contact Support', href: '/pages/contact', kind: 'Page' },
    { title: 'My Account & Orders', href: '/account', kind: 'Account' },
    ...POLICY_LIST.map((p) => ({
      title: p.title,
      href: `/policies/${p.slug}`,
      kind: 'Policy',
    })),
  ];

  const pages = staticPages.filter((p) => p.title.toLowerCase().includes(q)).slice(0, 5);
  return NextResponse.json({ variants, faqs, pages });
}
