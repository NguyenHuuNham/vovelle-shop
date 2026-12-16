import { NextRequest, NextResponse } from 'next/server';
import { readCartCookie } from '@/lib/auth';
import { getCartView, getDb } from '@/lib/db';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const cartId = await readCartCookie();
    if (!cartId) {
      return NextResponse.json({ error: 'Cart session not found.' }, { status: 404 });
    }
    const { id } = await context.params;
    const itemId = Number(id);
    const body = (await req.json()) as { quantity?: number };
    const qty = Math.floor(Number(body.quantity ?? 0));

    const db = await getDb();
    const row = await db.get(
      `SELECT ci.id, pv.stock_qty FROM cart_items ci
       JOIN product_variants pv ON pv.id = ci.variant_id
       WHERE ci.id = ? AND ci.cart_id = ?`,
      [itemId, cartId]
    );

    if (!row) {
      return NextResponse.json({ error: 'Cart item not found.' }, { status: 404 });
    }

    if (qty <= 0) {
      await db.run('DELETE FROM cart_items WHERE id = ? AND cart_id = ?', [itemId, cartId]);
    } else {
      const clamped = Math.min(Number(row.stock_qty), Math.min(20, qty));
      await db.run('UPDATE cart_items SET quantity = ? WHERE id = ? AND cart_id = ?', [
        clamped,
        itemId,
        cartId,
      ]);
    }

    const cart = await getCartView(cartId);
    return NextResponse.json({ cart });
  } catch (err) {
    console.error('PATCH /api/cart/items/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update item.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const cartId = await readCartCookie();
    if (!cartId) {
      return NextResponse.json({ error: 'Cart session not found.' }, { status: 404 });
    }
    const { id } = await context.params;
    const db = await getDb();
    await db.run('DELETE FROM cart_items WHERE id = ? AND cart_id = ?', [Number(id), cartId]);
    const cart = await getCartView(cartId);
    return NextResponse.json({ cart });
  } catch (err) {
    console.error('DELETE /api/cart/items/[id] error:', err);
    return NextResponse.json({ error: 'Failed to remove item.' }, { status: 500 });
  }
}
