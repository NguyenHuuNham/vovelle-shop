import assert from 'node:assert/strict';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:3000';

class CookieJar {
  constructor() {
    this.map = new Map();
  }
  capture(res) {
    const raw = res.headers.getSetCookie?.() || [];
    for (const c of raw) {
      const [pair] = c.split(';');
      const eq = pair.indexOf('=');
      if (eq > 0) {
        const k = pair.slice(0, eq).trim();
        const v = pair.slice(eq + 1).trim();
        if (v === '') this.map.delete(k);
        else this.map.set(k, v);
      }
    }
  }
  header() {
    return [...this.map.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
  }
}

async function req(jar, path, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  const cookie = jar.header();
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(`${BASE}${path}`, { ...opts, headers });
  jar.capture(res);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, json };
}

async function main() {
  const jar = new CookieJar();

  // 1. Products catalog
  const prod = await req(jar, '/api/products');
  assert.equal(prod.status, 200, 'GET /api/products should return 200');
  assert.equal(prod.json.product.variants.length, 4, 'Should have 4 wing variants');
  console.log('✓ Catalog & 4 wing variants OK');

  // 2. Predictive search
  const search = await req(jar, '/api/search?q=blue');
  assert.equal(search.status, 200);
  assert.ok(search.json.variants.some((v) => v.name === 'Blue Angel'), 'Search finds Blue Angel');
  console.log('✓ Predictive search OK');

  // 3. Add mix-and-match 2-collar bundle + options
  const red = prod.json.product.variants.find((v) => v.name === 'Red Devil');
  const blue = prod.json.product.variants.find((v) => v.name === 'Blue Angel');
  const add = await req(jar, '/api/cart/items', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      items: [
        { variantId: red.id, quantity: 1 },
        { variantId: blue.id, quantity: 1 },
      ],
      shippingProtection: true,
      priorityProcessing: true,
    }),
  });
  assert.equal(add.status, 201);
  assert.equal(add.json.cart.pricing.totalCollars, 2);
  assert.equal(add.json.cart.pricing.unitPriceCents, 3600, '2 collars should be $36/ea');
  assert.equal(add.json.cart.pricing.freeGoodieBag, true, '2 collars unlock free goodie bag');
  assert.equal(add.json.cart.pricing.totalCents, 7200 + 499 + 499, 'Total includes add-ons');
  console.log('✓ Mix-and-match bundle pricing & add-ons OK');

  // 4. Apply coupon VOVELLE10 (10% off $72 = $7.20 off)
  const coup = await req(jar, '/api/cart/options', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ couponCode: 'VOVELLE10' }),
  });
  assert.equal(coup.status, 200);
  assert.equal(coup.json.cart.pricing.couponDiscountCents, 720);
  assert.equal(coup.json.cart.pricing.totalCents, 7200 - 720 + 499 + 499);
  console.log('✓ Coupon validation & server pricing OK');

  // 5. Complete Checkout
  const checkout = await req(jar, '/api/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerEmail: 'qa.buyer@vovelle.shop',
      customerName: 'QA Tester',
      customerPhone: '+1 555 010 9999',
      shippingAddress: {
        line1: '100 Night Walk Ave',
        city: 'Austin',
        state: 'TX',
        postalCode: '78701',
        country: 'United States',
      },
      shippingMethod: 'standard',
      paymentMethod: 'card',
      cardNumber: '4242424242424242',
    }),
  });
  assert.equal(checkout.status, 201, `Checkout failed: ${JSON.stringify(checkout.json)}`);
  const orderNumber = checkout.json.order.orderNumber;
  assert.ok(orderNumber.startsWith('VVL-2026-'));
  console.log(`✓ Checkout created real order ${orderNumber}`);

  // 6. Track Order
  const track = await req(
    jar,
    `/api/orders/track?orderNumber=${encodeURIComponent(orderNumber)}&email=qa.buyer@vovelle.shop`
  );
  assert.equal(track.status, 200);
  assert.equal(track.json.order.orderNumber, orderNumber);
  console.log('✓ Live order tracking OK');

  // 7. Contact & Newsletter
  const contact = await req(jar, '/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'QA Contact',
      email: 'qa.contact@example.com',
      phone: '555-1234',
      comment: 'Automated QA check for VOVELLE support inbox.',
    }),
  });
  assert.equal(contact.status, 201);

  const news = await req(jar, '/api/newsletter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: `qa.${Date.now()}@example.com` }),
  });
  assert.equal(news.status, 201);
  console.log('✓ Contact & Newsletter persistence OK');

  // 8. Admin Auth Guard (must deny unauthenticated)
  const denied = await req(jar, '/api/admin/overview');
  assert.equal(denied.status, 403, 'Admin overview must block unauthenticated access');

  // 9. Admin Login & Overview + Order Status update (uses env vars so no credentials live in Git)
  const testAdminEmail = process.env.TEST_ADMIN_EMAIL || process.env.SEED_ADMIN_EMAIL || '';
  const testAdminPassword = process.env.TEST_ADMIN_PASSWORD || process.env.SEED_ADMIN_PASSWORD || '';
  if (!testAdminEmail || !testAdminPassword) {
    console.log('ℹ Set TEST_ADMIN_EMAIL & TEST_ADMIN_PASSWORD to run authenticated admin E2E checks.');
    console.log('\n🎉 Public API, pricing, checkout, tracking & auth guard checks passed!');
    return;
  }

  const adminLogin = await req(jar, '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testAdminEmail, password: testAdminPassword }),
  });
  assert.equal(adminLogin.status, 200);
  assert.equal(adminLogin.json.user.role, 'admin');

  const overview = await req(jar, '/api/admin/overview');
  assert.equal(overview.status, 200);
  const createdOrder = overview.json.orders.find((o) => o.orderNumber === orderNumber);
  assert.ok(createdOrder, 'Admin sees newly created checkout order');
  assert.equal(createdOrder.status, 'PENDING', 'New checkout order starts PENDING for approval');

  // 10. Order Approval -> Dispatch (Đi đơn) with carrier & tracking
  const approveOrd = await req(jar, `/api/admin/orders/${createdOrder.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'APPROVE', adminNote: 'Verified payment & wing colors' }),
  });
  assert.equal(approveOrd.status, 200);
  assert.equal(approveOrd.json.order.status, 'PROCESSING');

  const shipOrd = await req(jar, `/api/admin/orders/${createdOrder.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'SHIP',
      carrier: 'DHL Express',
      trackingCode: 'DHL99887766VN',
      dispatchNote: 'Picked up by DHL courier',
    }),
  });
  assert.equal(shipOrd.status, 200);
  assert.equal(shipOrd.json.order.status, 'SHIPPED');
  assert.equal(shipOrd.json.order.carrier, 'DHL Express');
  assert.equal(shipOrd.json.order.trackingCode, 'DHL99887766VN');
  console.log('✓ Admin order approval & carrier dispatch pipeline OK');

  // 11. Live Chat Customer <-> Admin two-way flow
  const customerJar = new CookieJar();
  const chatStart = await req(customerJar, '/api/chat/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'QA Live Chat Guest',
      customerEmail: 'qa.chat@vovelle.shop',
      orderNumber,
      initialMessage: 'Xin chào shop, đơn của mình đã đi đơn chưa?',
    }),
  });
  assert.equal(chatStart.status, 201);
  const chatSid = chatStart.json.session.id;

  const adminInbox = await req(jar, `/api/admin/chat?sessionId=${encodeURIComponent(chatSid)}`);
  assert.equal(adminInbox.status, 200);
  assert.ok(adminInbox.json.sessions.some((s) => s.id === chatSid));

  const adminReply = await req(jar, `/api/admin/chat/${encodeURIComponent(chatSid)}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'Đơn đã đi qua DHL Express mã DHL99887766VN bạn nhé!' }),
  });
  assert.equal(adminReply.status, 201);

  const custPoll = await req(customerJar, `/api/chat/messages?sessionId=${encodeURIComponent(chatSid)}`);
  assert.equal(custPoll.status, 200);
  assert.ok(
    custPoll.json.messages.some((m) => m.senderRole === 'admin' && m.body.includes('DHL99887766VN')),
    'Customer receives Admin live reply'
  );
  console.log('✓ Two-way Customer <-> Admin Live Chat OK');

  console.log('\nALL FULL-STACK API, FULFILLMENT & LIVE CHAT TESTS PASSED!');
}

main().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
