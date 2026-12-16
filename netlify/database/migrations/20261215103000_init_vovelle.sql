-- VOVELLE Full-Stack E-Commerce Initial Schema & Seed (Netlify Managed PostgreSQL)

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'customer',
  default_address_json TEXT,
  created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  description TEXT NOT NULL,
  base_price_cents INTEGER NOT NULL,
  compare_at_cents INTEGER NOT NULL,
  rating_avg DOUBLE PRECISION NOT NULL DEFAULT 4.9,
  happy_owners_count INTEGER NOT NULL DEFAULT 14274,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
);

CREATE TABLE IF NOT EXISTS product_variants (
  id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  accent_hex TEXT NOT NULL,
  glow_rgba TEXT NOT NULL,
  image_url TEXT NOT NULL,
  swatch_url TEXT NOT NULL,
  gallery_url TEXT NOT NULL,
  stock_qty INTEGER NOT NULL DEFAULT 100,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS carts (
  id TEXT PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  shipping_protection INTEGER NOT NULL DEFAULT 1,
  priority_processing INTEGER NOT NULL DEFAULT 0,
  coupon_code TEXT,
  updated_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
);

CREATE TABLE IF NOT EXISTS cart_items (
  id SERIAL PRIMARY KEY,
  cart_id TEXT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id INTEGER NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1,
  UNIQUE(cart_id, variant_id)
);

CREATE TABLE IF NOT EXISTS coupons (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK(type IN ('percent', 'fixed')),
  value INTEGER NOT NULL,
  min_order_cents INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  usage_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  order_number TEXT NOT NULL UNIQUE,
  tracking_code TEXT NOT NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  customer_email TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL DEFAULT '',
  shipping_address_json TEXT NOT NULL,
  shipping_method TEXT NOT NULL DEFAULT 'standard',
  payment_method TEXT NOT NULL DEFAULT 'card',
  payment_last4 TEXT NOT NULL DEFAULT '4242',
  status TEXT NOT NULL DEFAULT 'PROCESSING',
  subtotal_cents INTEGER NOT NULL,
  bundle_discount_cents INTEGER NOT NULL DEFAULT 0,
  coupon_code TEXT,
  coupon_discount_cents INTEGER NOT NULL DEFAULT 0,
  shipping_protection_cents INTEGER NOT NULL DEFAULT 0,
  priority_processing_cents INTEGER NOT NULL DEFAULT 0,
  shipping_cents INTEGER NOT NULL DEFAULT 0,
  total_cents INTEGER NOT NULL,
  free_goodie_bag INTEGER NOT NULL DEFAULT 0,
  timeline_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'),
  updated_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL,
  variant_id INTEGER NOT NULL,
  product_title TEXT NOT NULL,
  variant_name TEXT NOT NULL,
  variant_image TEXT NOT NULL,
  unit_price_cents INTEGER NOT NULL,
  quantity INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  dog_breed TEXT NOT NULL DEFAULT 'Dog Parent',
  variant_name TEXT NOT NULL DEFAULT 'Red Devil',
  rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  verified_purchase INTEGER NOT NULL DEFAULT 1,
  approved INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  comment TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'NEW',
  created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  subscribed_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
);

-- ---------- Idempotent Initial Seed ----------

INSERT INTO products (id, slug, title, subtitle, description, base_price_cents, compare_at_cents, rating_avg, happy_owners_count)
VALUES (
  1,
  'vovelle-projector-kit',
  'VOVELLE GlowWing Projector Kit',
  'A black collar with two tiny projectors that cast glowing wings on the ground around your dog. Every night walk turns heads.',
  'One premium black leather-look collar with a brushed gold buckle, twin precision LED wing projectors mounted seamlessly on both sides, a matching black leash, and a USB-C charging cable. Adjustable for necks 12-23 inches (30-58 cm) and IPX4 water resistant.',
  4999,
  7999,
  4.9,
  14274
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO product_variants (id, product_id, sku, name, tagline, accent_hex, glow_rgba, image_url, swatch_url, gallery_url, stock_qty, sort_order)
VALUES
  (1, 1, 'VVL-GW-RED', 'Red Devil', 'Demon wings trailing chains. For the dog with a little attitude.', '#FF3B30', 'rgba(255, 59, 48, 0.42)', '/images/products/red-devil.jpg', '/images/products/swatch-red-devil.jpg', '/images/products/gallery-1-red.png', 142, 1),
  (2, 1, 'VVL-GW-BLU', 'Blue Angel', 'Electric blue feathers. For the certified good boy.', '#00E5FF', 'rgba(0, 229, 255, 0.40)', '/images/products/blue-angel.jpg', '/images/products/swatch-blue-angel.jpg', '/images/products/gallery-3-husky.png', 118, 2),
  (3, 1, 'VVL-GW-PNK', 'Pink Angel', 'Neon pink feathers. Main character energy.', '#FF38B8', 'rgba(255, 56, 184, 0.42)', '/images/products/pink-angel.jpg', '/images/products/swatch-pink-angel.jpg', '/images/products/gallery-4-pink.png', 94, 3),
  (4, 1, 'VVL-GW-USA', 'USA', 'Stars and stripes in red, white and blue. Made for summer nights.', '#4F7CFF', 'rgba(79, 124, 255, 0.42)', '/images/products/usa-wings.jpg', '/images/products/swatch-usa.jpg', '/images/products/gallery-5-usa.png', 76, 4)
ON CONFLICT (sku) DO NOTHING;

INSERT INTO reviews (id, product_id, author_name, dog_breed, variant_name, rating, title, body, verified_purchase, approved)
VALUES
  (1, 1, 'Hannah M.', 'Golden Retriever', 'Pink Angel', 5, 'It gets attention every single time we go out.', 'I got this for my golden and it gets attention every single time we go out. The wing projection is super bright at night and honestly looks even cooler in person. It''s one of those products people stop and ask about right away.', 1, 1),
  (2, 1, 'Jordan R.', 'Black Lab', 'Red Devil', 5, 'Two people asked where I got it on the very first night.', 'Usually pet accessories are either gimmicky or cheap looking, but this one really stands out. The projection effect is the part everyone notices first. I had two people ask where I got it on the very first night.', 1, 1),
  (3, 1, 'Devon K.', 'Siberian Husky', 'Blue Angel', 5, 'Eye-catching without being tacky.', 'I ordered this because I wanted something fun and unusual, and it did not disappoint. The effect is eye-catching without being tacky, and it makes nighttime walks way more memorable. I''d 100% buy this again as a gift for another pet lover.', 1, 1),
  (4, 1, 'Chloe T.', 'French Bulldog', 'Pink Angel', 5, 'She LOVED it.', 'I bought this as a gift for my sister because she''s obsessed with her dog, and she LOVED it. It''s playful, unique, and makes regular walks feel way more fun. Definitely a great gift for dog parents who love cute attention-grabbing accessories.', 1, 1),
  (5, 1, 'Maya L.', 'Australian Shepherd', 'USA', 5, 'Great for photos and videos too.', 'I''m a total dog mom, so I''m always looking for fun things for my pup, and this was such a good buy. It makes my dog look adorable and it''s great for photos and videos too. If you like products that feel a little extra in the best way, this is it.', 1, 1),
  (6, 1, 'Marcus V.', 'German Shepherd', 'Red Devil', 5, 'Looks sharp in daylight too — gold buckle feels solid.', 'Grabbed the 2-collar bundle (Red Devil + Blue Angel) and the free goodie bag came right inside. Even with the projectors off during the day it feels like a genuine luxury black collar, and charging via USB takes no effort.', 1, 1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO coupons (id, code, type, value, min_order_cents, active)
VALUES
  (1, 'VOVELLE10', 'percent', 10, 0, 1),
  (2, 'WELCOME5', 'fixed', 500, 4000, 1),
  (3, 'HOLIDAY15', 'percent', 15, 9000, 1)
ON CONFLICT (code) DO NOTHING;

INSERT INTO users (id, email, password_hash, full_name, phone, role, default_address_json)
VALUES
  (1, 'admin@vovelle.shop', 'f3082cb080efccfa0cedf5600f84ecd4:43a1755de3788deab68eb192ca4fca68271153149e2ffadb51f44fd053a11c1c5759a3ad75bcae07ecf7f0e54883db07375dd6d11d50f2fbe8fd673d230faa57', 'VOVELLE Operations', '+1 (800) 706-1852', 'admin', '{"line1":"1175 Avocado Ave, Ste 101","city":"El Cajon","state":"CA","postalCode":"92020","country":"United States"}'),
  (2, 'alex@vovelle.shop', '41728f2e2e098165a0239e55ca86fdaf:c631337e831b32665dc715c9e61319cf5b2cf6956898b4e658dc62a51ac5141c1690c7da5ec2dff332c3a17632a95cafcc5d3bf479f33810094dc7fb247e12e5', 'Alex Mercer', '+1 (415) 890-2311', 'customer', '{"line1":"742 Evergreen Terrace","line2":"Apt 4B","city":"San Francisco","state":"CA","postalCode":"94107","country":"United States"}')
ON CONFLICT (email) DO NOTHING;

INSERT INTO orders (
  id, order_number, tracking_code, user_id, customer_email, customer_name, customer_phone,
  shipping_address_json, shipping_method, payment_method, payment_last4, status,
  subtotal_cents, bundle_discount_cents, coupon_code, coupon_discount_cents,
  shipping_protection_cents, priority_processing_cents, shipping_cents, total_cents,
  free_goodie_bag, timeline_json
)
VALUES
  (
    1, 'VVL-2026-88421', 'VVLTRK9948210US', 2, 'alex@vovelle.shop', 'Alex Mercer', '+1 (415) 890-2311',
    '{"line1":"742 Evergreen Terrace","line2":"Apt 4B","city":"San Francisco","state":"CA","postalCode":"94107","country":"United States"}',
    'standard', 'card', '4242', 'SHIPPED',
    7200, 8798, NULL, 0, 499, 499, 0, 8198, 1,
    '[{"status":"PENDING","label":"Order Confirmed","note":"Reservation locked with Free Goodie Bag included.","timestamp":"2026-12-11 18:24","completed":true},{"status":"PROCESSING","label":"Priority Processing","note":"Optics calibration & dual LED projector check passed.","timestamp":"2026-12-12 09:15","completed":true},{"status":"PACKED","label":"Packed at VOVELLE Hub","note":"Sealed with matching leashes & bonus night-walk goodie bag.","timestamp":"2026-12-12 16:40","completed":true},{"status":"SHIPPED","label":"In Transit — Tracked Air","note":"Departed Los Angeles Distribution Facility (USPS Priority).","timestamp":"2026-12-14 07:10","completed":true},{"status":"DELIVERED","label":"Out for Delivery","note":"Estimated arrival within 2-3 business days.","timestamp":"Pending","completed":false}]'
  ),
  (
    2, 'VVL-2026-88509', 'VVLTRK9950922US', NULL, 'sofia.chen@example.com', 'Sofia Chen', '+1 (310) 555-0194',
    '{"line1":"1820 Ocean Park Blvd","city":"Santa Monica","state":"CA","postalCode":"90405","country":"United States"}',
    'express', 'apple_pay', '8819', 'PROCESSING',
    10200, 13797, 'VOVELLE10', 1020, 499, 0, 999, 10678, 1,
    '[{"status":"PENDING","label":"Order Confirmed","note":"3-Collar Best Value bundle reserved.","timestamp":"2026-12-14 21:05","completed":true},{"status":"PROCESSING","label":"Optical QC & Assembly","note":"Preparing Red Devil, Pink Angel & USA kits.","timestamp":"2026-12-15 08:30","completed":true},{"status":"PACKED","label":"Packed at VOVELLE Hub","note":"Scheduled for dispatch batch #44.","timestamp":"Pending","completed":false},{"status":"SHIPPED","label":"Shipped","note":"Carrier handoff pending.","timestamp":"Pending","completed":false},{"status":"DELIVERED","label":"Delivered","note":"Pending delivery.","timestamp":"Pending","completed":false}]'
  )
ON CONFLICT (order_number) DO NOTHING;

INSERT INTO order_items (id, order_id, product_id, variant_id, product_title, variant_name, variant_image, unit_price_cents, quantity)
VALUES
  (1, 1, 1, 1, 'VOVELLE GlowWing Projector Kit', 'Red Devil', '/images/products/red-devil.jpg', 3600, 1),
  (2, 1, 1, 2, 'VOVELLE GlowWing Projector Kit', 'Blue Angel', '/images/products/blue-angel.jpg', 3600, 1),
  (3, 2, 1, 1, 'VOVELLE GlowWing Projector Kit', 'Red Devil', '/images/products/red-devil.jpg', 3400, 1),
  (4, 2, 1, 3, 'VOVELLE GlowWing Projector Kit', 'Pink Angel', '/images/products/pink-angel.jpg', 3400, 1),
  (5, 2, 1, 4, 'VOVELLE GlowWing Projector Kit', 'USA', '/images/products/usa-wings.jpg', 3400, 1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO newsletter_subscribers (id, email)
VALUES
  (1, 'alex@vovelle.shop'),
  (2, 'doglover.night@example.com')
ON CONFLICT (email) DO NOTHING;

INSERT INTO contact_messages (id, name, email, phone, comment, status)
VALUES
  (1, 'Taylor Brooks', 'taylor.b@example.com', '+1 (206) 555-0148', 'Hi VOVELLE team! Will the collar fit a 55lb Australian Shepherd with a 17-inch neck? Also do I get the free goodie bag if I mix Blue Angel and Pink Angel?', 'NEW')
ON CONFLICT (id) DO NOTHING;

-- Advance PostgreSQL serial sequences past seeded IDs so future inserts never collide
SELECT setval(pg_get_serial_sequence('products', 'id'), COALESCE((SELECT MAX(id) FROM products), 1), true);
SELECT setval(pg_get_serial_sequence('product_variants', 'id'), COALESCE((SELECT MAX(id) FROM product_variants), 1), true);
SELECT setval(pg_get_serial_sequence('reviews', 'id'), COALESCE((SELECT MAX(id) FROM reviews), 1), true);
SELECT setval(pg_get_serial_sequence('coupons', 'id'), COALESCE((SELECT MAX(id) FROM coupons), 1), true);
SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE((SELECT MAX(id) FROM users), 1), true);
SELECT setval(pg_get_serial_sequence('orders', 'id'), COALESCE((SELECT MAX(id) FROM orders), 1), true);
SELECT setval(pg_get_serial_sequence('order_items', 'id'), COALESCE((SELECT MAX(id) FROM order_items), 1), true);
SELECT setval(pg_get_serial_sequence('newsletter_subscribers', 'id'), COALESCE((SELECT MAX(id) FROM newsletter_subscribers), 1), true);
SELECT setval(pg_get_serial_sequence('contact_messages', 'id'), COALESCE((SELECT MAX(id) FROM contact_messages), 1), true);
