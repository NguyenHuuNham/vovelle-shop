import { NextRequest, NextResponse } from 'next/server';
import { CART_COOKIE, generateCartId, getCurrentUser, readCartCookie } from '@/lib/auth';
import { ensureCart, getCartView, getDb, nowUtc } from '@/lib/db';

interface AddItemInput {
  variantId?: number;
  variantName?: string;
  quantity: number;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      items?: AddItemInput[];
      variantId?: number;
      variantName?: string;
      quantity?: number;
      shippingProtection?: boolean;
      priorityProcessing?: boolean;
      replaceCart?: boolean;
    };

    const incoming: AddItemInput[] = Array.isArray(body.items)
      ? body.items
      : body.variantId || body.variantName
        ? [{ variantId: body.variantId, variantName: body.variantName, quantity: body.quantity ?? 1 }]
        : [];

    if (incoming.length === 0) {
      return NextResponse.json({ error: 'Select at least one wing design.' }, { status: 400 });
    }

    const existingCartId = await readCartCookie();
    const cartId = existingCartId || generateCartId();
    const user = await getCurrentUser();
    const db = await getDb();
    await ensureCart(cartId, user?.id ?? null);

    if (body.replaceCart) {
      await db.run('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);
    }

    for (const item of incoming) {
      const qty = Math.max(1, Math.min(20, Math.floor(Number(item.quantity || 1))));
      const variantRow = item.variantId
        ? await db.get('SELECT id, product_id, stock_qty, name FROM product_variants WHERE id = ?', [
            Number(item.variantId),
          ])
        : await db.get(
            'SELECT id, product_id, stock_qty, name FROM product_variants WHERE LOWER(name) = LOWER(?)',
            [String(item.variantName || '')]
          );

      if (!variantRow) {
        return NextResponse.json({ error: 'Wing design not found.' }, { status: 404 });
      }
      const stockQty = Number(variantRow.stock_qty);
      if (stockQty <= 0) {
        return NextResponse.json(
          { error: `${String(variantRow.name)} is currently sold out.` },
          { status: 400 }
        );
      }

      const existingRow = await db.get(
        'SELECT id, quantity FROM cart_items WHERE cart_id = ? AND variant_id = ?',
        [cartId, Number(variantRow.id)]
      );

      if (existingRow) {
        const nextQty = Math.min(stockQty, Number(existingRow.quantity) + qty);
        await db.run('UPDATE cart_items SET quantity = ? WHERE id = ?', [
          nextQty,
          Number(existingRow.id),
        ]);
      } else {
        await db.run(
          'INSERT INTO cart_items (cart_id, product_id, variant_id, quantity) VALUES (?, ?, ?, ?)',
          [cartId, Number(variantRow.product_id), Number(variantRow.id), Math.min(stockQty, qty)]
        );
      }
    }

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

    const cart = await getCartView(cartId);
    const res = NextResponse.json({ cart }, { status: 201 });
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
    console.error('POST /api/cart/items error:', err);
    return NextResponse.json({ error: 'Unable to add item to cart.' }, { status: 500 });
  }
}
