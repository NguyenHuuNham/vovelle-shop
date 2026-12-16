import { NextResponse } from 'next/server';
import { getCurrentUser, readCartCookie, readReceiptOrderNumbers } from '@/lib/auth';
import { getCartView, getPaymentSettings } from '@/lib/db';
import { toPublicCheckoutPaymentConfig } from '@/lib/payment-settings';

export const dynamic = 'force-dynamic';

const PRIVATE_HEADERS = {
  'Cache-Control': 'no-store, private, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow',
};

/**
 * Security-scoped Checkout Payment Methods endpoint:
 * - Never exposes disabled accounts or internal admin notes.
 * - Requires an active non-empty shopping cart, a recent customer order receipt cookie,
 *   or an authenticated admin session so unauthenticated scrapers cannot harvest
 *   storefront receiving bank/PayPal account details.
 */
export async function GET() {
  const [user, cartId, receiptOrders] = await Promise.all([
    getCurrentUser(),
    readCartCookie(),
    readReceiptOrderNumbers(),
  ]);

  let authorizedToViewDetails = user?.role === 'admin' || receiptOrders.length > 0;
  if (!authorizedToViewDetails && cartId) {
    const cart = await getCartView(cartId);
    if (cart.items.length > 0) {
      authorizedToViewDetails = true;
    }
  }

  if (!authorizedToViewDetails) {
    return NextResponse.json(
      { payment: null, requiresActiveCart: true },
      { headers: PRIVATE_HEADERS }
    );
  }

  const settings = await getPaymentSettings();
  return NextResponse.json(
    { payment: toPublicCheckoutPaymentConfig(settings), requiresActiveCart: false },
    { headers: PRIVATE_HEADERS }
  );
}
