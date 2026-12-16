import { NextRequest, NextResponse } from 'next/server';
import { CART_COOKIE, generateCartId, getCurrentUser, readCartCookie } from '@/lib/auth';
import { ensureCart, getCartView } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const shippingMethod =
      req.nextUrl.searchParams.get('shipping') === 'express' ? 'express' : 'standard';
    const existingCartId = await readCartCookie();
    const cartId = existingCartId || generateCartId();
    const user = await getCurrentUser();
    await ensureCart(cartId, user?.id ?? null);
    const cart = await getCartView(cartId, shippingMethod);

    const res = NextResponse.json({ cart });
    if (!existingCartId) {
      res.cookies.set(CART_COOKIE, cartId, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      });
    }
    return res;
  } catch (err) {
    console.error('GET /api/cart error:', err);
    return NextResponse.json({ error: 'Unable to load cart' }, { status: 500 });
  }
}
