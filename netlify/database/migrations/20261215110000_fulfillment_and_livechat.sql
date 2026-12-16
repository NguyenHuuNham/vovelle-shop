-- Order Approval / Dispatch Columns + Customer Live Chat Tables

ALTER TABLE orders ADD COLUMN IF NOT EXISTS carrier TEXT NOT NULL DEFAULT 'USPS Priority';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS admin_note TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS approved_at TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipped_at TEXT;

CREATE TABLE IF NOT EXISTS chat_sessions (
  id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL DEFAULT '',
  order_number TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK(status IN ('OPEN', 'RESOLVED')),
  unread_admin INTEGER NOT NULL DEFAULT 0,
  unread_customer INTEGER NOT NULL DEFAULT 0,
  last_message_preview TEXT NOT NULL DEFAULT '',
  last_message_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'),
  created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id SERIAL PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL CHECK(sender_role IN ('customer', 'admin', 'system')),
  sender_name TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT TO_CHAR(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_session ON chat_messages(session_id, id);

-- Seed 2 realistic live chat conversations + 1 pending order awaiting approval
INSERT INTO orders (
  order_number, tracking_code, user_id, customer_email, customer_name, customer_phone,
  shipping_address_json, shipping_method, payment_method, payment_last4, status,
  subtotal_cents, bundle_discount_cents, coupon_code, coupon_discount_cents,
  shipping_protection_cents, priority_processing_cents, shipping_cents, total_cents,
  free_goodie_bag, carrier, admin_note, timeline_json
)
VALUES (
  'VVL-2026-88614', 'VVLTRK9961401US', NULL, 'minh.tran@example.com', 'Minh Tran', '+84 912 345 678',
  '{"line1":"88 Nguyen Hue Blvd","city":"Ho Chi Minh City","state":"District 1","postalCode":"700000","country":"Vietnam"}',
  'express', 'card', '8842', 'PENDING',
  7200, 8798, 'VOVELLE10', 720, 499, 499, 999, 8477,
  1, 'DHL Express', 'Priority combo awaiting approval before dispatch.',
  '[{"status":"PENDING","label":"Order Placed — Awaiting Approval","note":"2-Collar bundle (Red Devil + Pink Angel) with Priority Processing.","timestamp":"2026-12-15 10:12","completed":true},{"status":"PROCESSING","label":"Approved & Optical QC","note":"Waiting for Admin approval.","timestamp":"Pending","completed":false},{"status":"PACKED","label":"Packed at VOVELLE Hub","note":"Pending.","timestamp":"Pending","completed":false},{"status":"SHIPPED","label":"Dispatched via Carrier","note":"Pending.","timestamp":"Pending","completed":false},{"status":"DELIVERED","label":"Delivered","note":"Pending.","timestamp":"Pending","completed":false}]'
)
ON CONFLICT (order_number) DO NOTHING;

INSERT INTO order_items (order_id, product_id, variant_id, product_title, variant_name, variant_image, unit_price_cents, quantity)
SELECT o.id, 1, 1, 'VOVELLE GlowWing Projector Kit', 'Red Devil', '/images/products/red-devil.jpg', 3600, 1
FROM orders o
WHERE o.order_number = 'VVL-2026-88614'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.variant_id = 1);

INSERT INTO order_items (order_id, product_id, variant_id, product_title, variant_name, variant_image, unit_price_cents, quantity)
SELECT o.id, 1, 3, 'VOVELLE GlowWing Projector Kit', 'Pink Angel', '/images/products/pink-angel.jpg', 3600, 1
FROM orders o
WHERE o.order_number = 'VVL-2026-88614'
  AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id AND oi.variant_id = 3);

INSERT INTO chat_sessions (id, customer_name, customer_email, order_number, status, unread_admin, unread_customer, last_message_preview, last_message_at, created_at)
VALUES
  ('chat_demo_minh', 'Minh Tran', 'minh.tran@example.com', 'VVL-2026-88614', 'OPEN', 1, 0, 'Shop kiểm tra và duyệt giúp mình đơn VVL-2026-88614 nhé, mình chọn Priority Processing ạ!', '2026-12-15 10:25:00', '2026-12-15 10:20:00'),
  ('chat_demo_alex', 'Alex Mercer', 'alex@vovelle.shop', 'VVL-2026-88421', 'OPEN', 0, 1, 'Hi Alex! Your package VVLTRK9948210US already departed LA Hub and is on track to arrive in 2 days.', '2026-12-15 09:42:00', '2026-12-15 09:30:00')
ON CONFLICT (id) DO NOTHING;

INSERT INTO chat_messages (session_id, sender_role, sender_name, body, created_at)
SELECT 'chat_demo_minh', 'customer', 'Minh Tran', 'Chào VOVELLE, mình vừa đặt combo 2 vòng Red Devil + Pink Angel (mã VVL-2026-88614).', '2026-12-15 10:20:00'
WHERE NOT EXISTS (SELECT 1 FROM chat_messages WHERE session_id = 'chat_demo_minh');

INSERT INTO chat_messages (session_id, sender_role, sender_name, body, created_at)
SELECT 'chat_demo_minh', 'customer', 'Minh Tran', 'Shop kiểm tra và duyệt giúp mình đơn VVL-2026-88614 nhé, mình chọn Priority Processing ạ!', '2026-12-15 10:25:00'
WHERE (SELECT COUNT(*) FROM chat_messages WHERE session_id = 'chat_demo_minh') = 1;

INSERT INTO chat_messages (session_id, sender_role, sender_name, body, created_at)
SELECT 'chat_demo_alex', 'customer', 'Alex Mercer', 'Hey team! Just checking when order VVL-2026-88421 will reach San Francisco?', '2026-12-15 09:30:00'
WHERE NOT EXISTS (SELECT 1 FROM chat_messages WHERE session_id = 'chat_demo_alex');

INSERT INTO chat_messages (session_id, sender_role, sender_name, body, created_at)
SELECT 'chat_demo_alex', 'admin', 'VOVELLE Support', 'Hi Alex! Your package VVLTRK9948210US already departed LA Hub and is on track to arrive in 2 days.', '2026-12-15 09:42:00'
WHERE (SELECT COUNT(*) FROM chat_messages WHERE session_id = 'chat_demo_alex') = 1;
