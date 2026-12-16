import { NextRequest, NextResponse } from 'next/server';
import { CART_COOKIE, generateCartId, getCurrentUser, readCartCookie } from '@/lib/auth';
import { ensureCart, getCartView, getDb, nowUtc } from '@/lib/db';

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      shippingProtection?: boolean;
      priorityProcessing?: boolean;
      couponCode?: string | null;
      shippingMethod?: 'standard' | 'express';
    };

    const existingCartId = await readCartCookie();
    const cartId = existingCartId || generateCartId();
    const user = await getCurrentUser();
    const db = await getDb();
    await ensureCart(cartId, user?.id ?? null);

    if (typeof body.shippingProtection === 'boolean') {
      await db.run('UPDATE carts SET shipping_protection = ?, updated_at = ? WHERE id = ?', [
        body.shippingProtection ? 1 : 0,
        nowUtc(),
        cartId,
      ]);
    }
    if (typeof body.priorityProcessing === 'boolean') {
      await db.run('UPDATE carts SET priority_processing = ?, updated_at = ? WHERE id = ?', [
        body.priorityProcessing ? 1 : 0,
        nowUtc(),
        cartId,
      ]);
    }
    if (body.couponCode !== undefined) {
      const normalized = body.couponCode ? body.couponCode.trim().toUpperCase() : null;
      await db.run('UPDATE carts SET coupon_code = ?, updated_at = ? WHERE id = ?', [
        normalized || null,
        nowUtc(),
        cartId,
      ]);
    }

    const shippingMethod = body.shippingMethod === 'express' ? 'express' : 'standard';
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
    console.error('PATCH /api/cart/options error:', err);
    return NextResponse.json({ error: 'Unable to update cart options.' }, { status: 500 });
  }
}
