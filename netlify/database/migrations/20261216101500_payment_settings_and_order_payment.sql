-- Add order payment verification fields (payment_status, payment_reference, payment_proof_url, paid_at)

ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'AWAITING_PAYMENT';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_reference TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_proof_url TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at TEXT;

-- Mark existing approved/packed/shipped/delivered historical orders as PAID
UPDATE orders
SET payment_status = 'PAID',
    paid_at = COALESCE(paid_at, approved_at, created_at)
WHERE status IN ('PROCESSING', 'PACKED', 'SHIPPED', 'DELIVERED')
  AND payment_status = 'AWAITING_PAYMENT';
