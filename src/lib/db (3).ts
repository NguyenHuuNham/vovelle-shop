import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Pool, type PoolClient } from 'pg';
import type {
  CartItemView,
  CartView,
  ChatMessageRecord,
  ChatSessionRecord,
  ContactMessageRecord,
  CouponRecord,
  OrderItemRecord,
  OrderRecord,
  OrderStatus,
  OrderTimelineStep,
  PaymentSettingsConfig,
  PaymentStatus,
  Product,
  ProductVariant,
  ReviewRecord,
  ShippingAddress,
  StorefrontConfig,
  UserPublic,
  WingDesignName,
} from './types';
import { calculateCartPricing } from './pricing';
import { DEFAULT_STOREFRONT_CONFIG, mergeStorefrontConfig } from './storefront-config';
import { DEFAULT_PAYMENT_SETTINGS, mergePaymentSettings } from './payment-settings';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'vovelle.db');

export type SqlParam = string | number | null;

export interface SqlRunner {
  all(sql: string, params?: SqlParam[]): Promise<Record<string, unknown>[]>;
  get(sql: string, params?: SqlParam[]): Promise<Record<string, unknown> | undefined>;
  run(sql: string, params?: SqlParam[]): Promise<{ changes: number }>;
  insertId(sql: string, params?: SqlParam[]): Promise<number>;
}

interface SqliteStatementLike {
  all(...params: SqlParam[]): Record<string, unknown>[];
  get(...params: SqlParam[]): Record<string, unknown> | undefined;
  run(...params: SqlParam[]): { changes: number | bigint; lastInsertRowid: number | bigint };
}

interface SqliteDatabaseLike {
  exec(sql: string): void;
  prepare(sql: string): SqliteStatementLike;
}

declare global {
  // eslint-disable-next-line no-var
  var __vovelleSqlite: SqliteDatabaseLike | undefined;
  // eslint-disable-next-line no-var
  var __vovellePgPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __vovellePgInitPromise: Promise<void> | undefined;
}

// Module-scope lazy singleton for PostgreSQL / Neon (uses DATABASE_URL on Vercel)
function getPgPool(): Pool | null {
  const connectionString = (
    process.env.DATABASE_URL ||
    process.env.NETLIFY_DB_URL ||
    ''
  ).trim();
  if (!connectionString) return null;

  if (!globalThis.__vovellePgPool) {
    const isLocal =
      connectionString.includes('localhost') ||
      connectionString.includes('127.0.0.1');
    globalThis.__vovellePgPool = new Pool({
      connectionString,
      ssl: isLocal ? undefined : { rejectUnauthorized: false },
    });
  }
  return globalThis.__vovellePgPool;
}

export function nowUtc(): string {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function toPgSql(sql: string): string {
  let idx = 0;
  let inSingleQuote = false;
  let out = '';
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'" && sql[i - 1] !== '\\') {
      inSingleQuote = !inSingleQuote;
      out += ch;
    } else if (ch === '?' && !inSingleQuote) {
      idx += 1;
      out += `$${idx}`;
    } else {
      out += ch;
    }
  }
  return out;
}

async function getLocalSqlite(): Promise<SqliteDatabaseLike> {
  if (!globalThis.__vovelleSqlite) {
    const mod = (await import(/* webpackIgnore: true */ 'node:sqlite')) as {
      DatabaseSync: new (filename: string) => SqliteDatabaseLike;
    };
    fs.mkdirSync(DB_DIR, { recursive: true });
    const db = new mod.DatabaseSync(DB_PATH);
    db.exec('PRAGMA journal_mode = WAL;');
    db.exec('PRAGMA foreign_keys = ON;');
    initSqliteSchema(db);
    seedSqliteIfEmpty(db);
    globalThis.__vovelleSqlite = db;
  }
  return globalThis.__vovelleSqlite;
}

function makePgRunner(executor: {
  query: (
    text: string,
    values?: unknown[]
  ) => Promise<{ rows: Record<string, unknown>[]; rowCount: number | null }>;
}): SqlRunner {
  return {
    async all(sql, params = []) {
      const res = await executor.query(toPgSql(sql), params);
      return res.rows;
    },
    async get(sql, params = []) {
      const res = await executor.query(toPgSql(sql), params);
      return res.rows[0];
    },
    async run(sql, params = []) {
      const res = await executor.query(toPgSql(sql), params);
      return { changes: Number(res.rowCount ?? 0) };
    },
    async insertId(sql, params = []) {
      const cleaned = toPgSql(sql).trim().replace(/;+$/, '');
      const pgSql = /\bRETURNING\b/i.test(cleaned)
        ? cleaned
        : `${cleaned} RETURNING id`;
      const res = await executor.query(pgSql, params);
      return Number(res.rows[0]?.id ?? 0);
    },
  };
}

function makeSqliteRunner(db: SqliteDatabaseLike): SqlRunner {
  return {
    async all(sql, params = []) {
      return db.prepare(sql).all(...params);
    },
    async get(sql, params = []) {
      return db.prepare(sql).get(...params);
    },
    async run(sql, params = []) {
      const res = db.prepare(sql).run(...params);
      return { changes: Number(res.changes) };
    },
    async insertId(sql, params = []) {
      const res = db.prepare(sql).run(...params);
      return Number(res.lastInsertRowid);
    },
  };
}

async function initAndSeedPg(pool: Pool): Promise<void> {
  const statements = [
    `CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'customer',
      default_address_json TEXT,
      created_at TEXT NOT NULL DEFAULT (to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))
    )`,
    `CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))
    )`,
    `CREATE TABLE IF NOT EXISTS products (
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
      created_at TEXT NOT NULL DEFAULT (to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))
    )`,
    `CREATE TABLE IF NOT EXISTS product_variants (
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
    )`,
    `CREATE TABLE IF NOT EXISTS carts (
      id TEXT PRIMARY KEY,
      user_id INTEGER,
      shipping_protection INTEGER NOT NULL DEFAULT 1,
      priority_processing INTEGER NOT NULL DEFAULT 0,
      coupon_code TEXT,
      updated_at TEXT NOT NULL DEFAULT (to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))
    )`,
    `CREATE TABLE IF NOT EXISTS cart_items (
      id SERIAL PRIMARY KEY,
      cart_id TEXT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      variant_id INTEGER NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
      quantity INTEGER NOT NULL DEFAULT 1,
      UNIQUE(cart_id, variant_id)
    )`,
    `CREATE TABLE IF NOT EXISTS coupons (
      id SERIAL PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL CHECK(type IN ('percent', 'fixed')),
      value INTEGER NOT NULL,
      min_order_cents INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      usage_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))
    )`,
    `CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      order_number TEXT NOT NULL UNIQUE,
      tracking_code TEXT NOT NULL,
      user_id INTEGER,
      customer_email TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL DEFAULT '',
      shipping_address_json TEXT NOT NULL,
      shipping_method TEXT NOT NULL DEFAULT 'standard',
      payment_method TEXT NOT NULL DEFAULT 'card',
      payment_last4 TEXT NOT NULL DEFAULT '4242',
      payment_status TEXT NOT NULL DEFAULT 'AWAITING_PAYMENT',
      payment_reference TEXT NOT NULL DEFAULT '',
      payment_proof_url TEXT NOT NULL DEFAULT '',
      paid_at TEXT,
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
      carrier TEXT NOT NULL DEFAULT 'USPS Priority',
      admin_note TEXT NOT NULL DEFAULT '',
      approved_at TEXT,
      shipped_at TEXT,
      timeline_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')),
      updated_at TEXT NOT NULL DEFAULT (to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))
    )`,
    `CREATE TABLE IF NOT EXISTS order_items (
      id SERIAL PRIMARY KEY,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL,
      variant_id INTEGER NOT NULL,
      product_title TEXT NOT NULL,
      variant_name TEXT NOT NULL,
      variant_image TEXT NOT NULL,
      unit_price_cents INTEGER NOT NULL,
      quantity INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS reviews (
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
      created_at TEXT NOT NULL DEFAULT (to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))
    )`,
    `CREATE TABLE IF NOT EXISTS contact_messages (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      comment TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'NEW',
      created_at TEXT NOT NULL DEFAULT (to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))
    )`,
    `CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id SERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      subscribed_at TEXT NOT NULL DEFAULT (to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))
    )`,
    `CREATE TABLE IF NOT EXISTS chat_sessions (
      id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL DEFAULT '',
      order_number TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'OPEN' CHECK(status IN ('OPEN', 'RESOLVED')),
      unread_admin INTEGER NOT NULL DEFAULT 0,
      unread_customer INTEGER NOT NULL DEFAULT 0,
      last_message_preview TEXT NOT NULL DEFAULT '',
      last_message_at TEXT NOT NULL DEFAULT (to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')),
      created_at TEXT NOT NULL DEFAULT (to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))
    )`,
    `CREATE TABLE IF NOT EXISTS chat_messages (
      id SERIAL PRIMARY KEY,
      session_id TEXT NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
      sender_role TEXT NOT NULL CHECK(sender_role IN ('customer', 'admin', 'system')),
      sender_name TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))
    )`,
    `CREATE TABLE IF NOT EXISTS store_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS'))
    )`,
  ];

  for (const stmt of statements) {
    await pool.query(stmt);
  }

  const orderAlters = [
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS carrier TEXT NOT NULL DEFAULT 'USPS Priority'`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS admin_note TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS approved_at TEXT`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipped_at TEXT`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'AWAITING_PAYMENT'`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_reference TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_proof_url TEXT NOT NULL DEFAULT ''`,
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at TEXT`,
  ];
  for (const alt of orderAlters) {
    try {
      await pool.query(alt);
    } catch {
      // Ignore if shared database uses a different orders schema
    }
  }

  const existing = await pool.query('SELECT id FROM products WHERE slug = $1 LIMIT 1', [
    'vovelle-projector-kit',
  ]);
  if (existing.rows.length > 0) return;

  const prodRes = await pool.query(
    `INSERT INTO products (slug, title, subtitle, description, base_price_cents, compare_at_cents, rating_avg, happy_owners_count)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (slug) DO UPDATE SET slug = EXCLUDED.slug
     RETURNING id`,
    [
      'vovelle-projector-kit',
      'VOVELLE GlowWing Projector Kit',
      'A black collar with two tiny projectors that cast glowing wings on the ground around your dog. Every night walk turns heads.',
      'One premium black leather-look collar with a brushed gold buckle, twin precision LED wing projectors mounted seamlessly on both sides, a matching black leash, and a USB-C charging cable. Adjustable for necks 12-23 inches (30-58 cm) and IPX4 water resistant.',
      4999,
      7999,
      4.9,
      14274,
    ]
  );
  const productId = Number(prodRes.rows[0]?.id ?? 1);

  const variants = [
    {
      sku: 'VVL-GW-RED',
      name: 'Red Devil',
      tagline: 'Demon wings trailing chains. For the dog with a little attitude.',
      accentHex: '#FF3B30',
      glowRgba: 'rgba(255, 59, 48, 0.42)',
      imageUrl: '/images/products/red-devil.jpg',
      swatchUrl: '/images/products/swatch-red-devil.jpg',
      galleryUrl: '/images/products/gallery-1-red.png',
      stockQty: 142,
      sortOrder: 1,
    },
    {
      sku: 'VVL-GW-BLU',
      name: 'Blue Angel',
      tagline: 'Electric blue feathers. For the certified good boy.',
      accentHex: '#00E5FF',
      glowRgba: 'rgba(0, 229, 255, 0.40)',
      imageUrl: '/images/products/blue-angel.jpg',
      swatchUrl: '/images/products/swatch-blue-angel.jpg',
      galleryUrl: '/images/products/gallery-3-husky.png',
      stockQty: 118,
      sortOrder: 2,
    },
    {
      sku: 'VVL-GW-PNK',
      name: 'Pink Angel',
      tagline: 'Neon pink feathers. Main character energy.',
      accentHex: '#FF38B8',
      glowRgba: 'rgba(255, 56, 184, 0.42)',
      imageUrl: '/images/products/pink-angel.jpg',
      swatchUrl: '/images/products/swatch-pink-angel.jpg',
      galleryUrl: '/images/products/gallery-4-pink.png',
      stockQty: 94,
      sortOrder: 3,
    },
    {
      sku: 'VVL-GW-USA',
      name: 'USA',
      tagline: 'Stars and stripes in red, white and blue. Made for summer nights.',
      accentHex: '#4F7CFF',
      glowRgba: 'rgba(79, 124, 255, 0.42)',
      imageUrl: '/images/products/usa-wings.jpg',
      swatchUrl: '/images/products/swatch-usa.jpg',
      galleryUrl: '/images/products/gallery-5-usa.png',
      stockQty: 76,
      sortOrder: 4,
    },
  ];

  for (const v of variants) {
    await pool.query(
      `INSERT INTO product_variants (product_id, sku, name, tagline, accent_hex, glow_rgba, image_url, swatch_url, gallery_url, stock_qty, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       ON CONFLICT (sku) DO NOTHING`,
      [
        productId,
        v.sku,
        v.name,
        v.tagline,
        v.accentHex,
        v.glowRgba,
        v.imageUrl,
        v.swatchUrl,
        v.galleryUrl,
        v.stockQty,
        v.sortOrder,
      ]
    );
  }

  const revCheck = await pool.query('SELECT COUNT(*)::int as c FROM reviews WHERE product_id = $1', [
    productId,
  ]);
  if (Number(revCheck.rows[0]?.c ?? 0) === 0) {
    const reviews = [
      {
        author: 'Hannah M.',
        breed: 'Golden Retriever',
        variant: 'Pink Angel',
        rating: 5,
        title: 'It gets attention every single time we go out.',
        body: "I got this for my golden and it gets attention every single time we go out. The wing projection is super bright at night and honestly looks even cooler in person. It's one of those products people stop and ask about right away.",
      },
      {
        author: 'Jordan R.',
        breed: 'Black Lab',
        variant: 'Red Devil',
        rating: 5,
        title: 'Two people asked where I got it on the very first night.',
        body: 'Usually pet accessories are either gimmicky or cheap looking, but this one really stands out. The projection effect is the part everyone notices first. I had two people ask where I got it on the very first night.',
      },
      {
        author: 'Devon K.',
        breed: 'Siberian Husky',
        variant: 'Blue Angel',
        rating: 5,
        title: 'Eye-catching without being tacky.',
        body: "I ordered this because I wanted something fun and unusual, and it did not disappoint. The effect is eye-catching without being tacky, and it makes nighttime walks way more memorable. I'd 100% buy this again as a gift for another pet lover.",
      },
      {
        author: 'Chloe T.',
        breed: 'French Bulldog',
        variant: 'Pink Angel',
        rating: 5,
        title: 'She LOVED it.',
        body: "I bought this as a gift for my sister because she's obsessed with her dog, and she LOVED it. It's playful, unique, and makes regular walks feel way more fun. Definitely a great gift for dog parents who love cute attention-grabbing accessories.",
      },
      {
        author: 'Maya L.',
        breed: 'Australian Shepherd',
        variant: 'USA',
        rating: 5,
        title: 'Great for photos and videos too.',
        body: "I'm a total dog mom, so I'm always looking for fun things for my pup, and this was such a good buy. It makes my dog look adorable and it's great for photos and videos too. If you like products that feel a little extra in the best way, this is it.",
      },
      {
        author: 'Marcus V.',
        breed: 'German Shepherd',
        variant: 'Red Devil',
        rating: 5,
        title: 'Looks sharp in daylight too — gold buckle feels solid.',
        body: 'Grabbed the 2-collar bundle (Red Devil + Blue Angel) and the free goodie bag came right inside. Even with the projectors off during the day it feels like a genuine luxury black collar, and charging via USB takes no effort.',
      },
    ];
    for (const rev of reviews) {
      await pool.query(
        `INSERT INTO reviews (product_id, author_name, dog_breed, variant_name, rating, title, body, verified_purchase, approved)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 1, 1)`,
        [productId, rev.author, rev.breed, rev.variant, rev.rating, rev.title, rev.body]
      );
    }
  }

  const coupons: [string, string, number, number][] = [
    ['VOVELLE10', 'percent', 10, 0],
    ['WELCOME5', 'fixed', 500, 4000],
    ['HOLIDAY15', 'percent', 15, 9000],
  ];
  for (const [code, type, value, minOrder] of coupons) {
    await pool.query(
      `INSERT INTO coupons (code, type, value, min_order_cents, active)
       VALUES ($1, $2, $3, $4, 1)
       ON CONFLICT (code) DO NOTHING`,
      [code, type, value, minOrder]
    );
  }

  try {
    const seedAdminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@local.dev')
      .trim()
      .toLowerCase();
    const seedAdminPassword =
      process.env.SEED_ADMIN_PASSWORD || crypto.randomBytes(18).toString('base64url');
    const seedDemoPassword =
      process.env.SEED_DEMO_PASSWORD || crypto.randomBytes(16).toString('base64url');

    await pool.query(
      `INSERT INTO users (email, password_hash, full_name, phone, role, default_address_json)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (email) DO NOTHING`,
      [
        seedAdminEmail,
        hashPassword(seedAdminPassword),
        'VOVELLE Operations',
        '+1 (800) 706-1852',
        'admin',
        JSON.stringify({
          line1: '1175 Avocado Ave, Ste 101',
          city: 'El Cajon',
          state: 'CA',
          postalCode: '92020',
          country: 'United States',
        }),
      ]
    );

    await pool.query(
      `INSERT INTO users (email, password_hash, full_name, phone, role, default_address_json)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (email) DO NOTHING`,
      [
        'alex@example.com',
        hashPassword(seedDemoPassword),
        'Alex Mercer',
        '+1 (415) 890-2311',
        'customer',
        JSON.stringify({
          line1: '742 Evergreen Terrace',
          line2: 'Apt 4B',
          city: 'San Francisco',
          state: 'CA',
          postalCode: '94107',
          country: 'United States',
        }),
      ]
    );
  } catch {
    // Non-fatal if users table already exists with a different schema
  }
}

async function ensurePgReady(pool: Pool): Promise<void> {
  if (!globalThis.__vovellePgInitPromise) {
    globalThis.__vovellePgInitPromise = initAndSeedPg(pool).catch((err) => {
      globalThis.__vovellePgInitPromise = undefined;
      throw err;
    });
  }
  await globalThis.__vovellePgInitPromise;
}

export async function getDb(): Promise<SqlRunner> {
  const pool = getPgPool();
  if (pool) {
    await ensurePgReady(pool);
    return makePgRunner(
      pool as unknown as {
        query: (
          text: string,
          values?: unknown[]
        ) => Promise<{ rows: Record<string, unknown>[]; rowCount: number | null }>;
      }
    );
  }
  return makeSqliteRunner(await getLocalSqlite());
}

export async function withTransaction<T>(fn: (tx: SqlRunner) => Promise<T>): Promise<T> {
  const pool = getPgPool();
  if (pool) {
    await ensurePgReady(pool);
    const client: PoolClient = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(
        makePgRunner(
          client as unknown as {
            query: (
              text: string,
              values?: unknown[]
            ) => Promise<{ rows: Record<string, unknown>[]; rowCount: number | null }>;
          }
        )
      );
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  const sqlite = await getLocalSqlite();
  sqlite.exec('BEGIN IMMEDIATE');
  try {
    const result = await fn(makeSqliteRunner(sqlite));
    sqlite.exec('COMMIT');
    return result;
  } catch (err) {
    sqlite.exec('ROLLBACK');
    throw err;
  }
}

function initSqliteSchema(db: SqliteDatabaseLike): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'customer',
      default_address_json TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      description TEXT NOT NULL,
      base_price_cents INTEGER NOT NULL,
      compare_at_cents INTEGER NOT NULL,
      rating_avg REAL NOT NULL DEFAULT 4.9,
      happy_owners_count INTEGER NOT NULL DEFAULT 14274,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS product_variants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      sku TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      accent_hex TEXT NOT NULL,
      glow_rgba TEXT NOT NULL,
      image_url TEXT NOT NULL,
      swatch_url TEXT NOT NULL,
      gallery_url TEXT NOT NULL,
      stock_qty INTEGER NOT NULL DEFAULT 100,
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS carts (
      id TEXT PRIMARY KEY,
      user_id INTEGER,
      shipping_protection INTEGER NOT NULL DEFAULT 1,
      priority_processing INTEGER NOT NULL DEFAULT 0,
      coupon_code TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );
    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cart_id TEXT NOT NULL,
      product_id INTEGER NOT NULL,
      variant_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE CASCADE,
      UNIQUE(cart_id, variant_id)
    );
    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL CHECK(type IN ('percent', 'fixed')),
      value INTEGER NOT NULL,
      min_order_cents INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      usage_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      tracking_code TEXT NOT NULL,
      user_id INTEGER,
      customer_email TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL DEFAULT '',
      shipping_address_json TEXT NOT NULL,
      shipping_method TEXT NOT NULL DEFAULT 'standard',
      payment_method TEXT NOT NULL DEFAULT 'card',
      payment_last4 TEXT NOT NULL DEFAULT '4242',
      payment_status TEXT NOT NULL DEFAULT 'AWAITING_PAYMENT',
      payment_reference TEXT NOT NULL DEFAULT '',
      payment_proof_url TEXT NOT NULL DEFAULT '',
      paid_at TEXT,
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
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      variant_id INTEGER NOT NULL,
      product_title TEXT NOT NULL,
      variant_name TEXT NOT NULL,
      variant_image TEXT NOT NULL,
      unit_price_cents INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      author_name TEXT NOT NULL,
      dog_breed TEXT NOT NULL DEFAULT 'Dog Parent',
      variant_name TEXT NOT NULL DEFAULT 'Red Devil',
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      verified_purchase INTEGER NOT NULL DEFAULT 1,
      approved INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      comment TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'NEW',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      subscribed_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS chat_sessions (
      id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL DEFAULT '',
      order_number TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'OPEN' CHECK(status IN ('OPEN', 'RESOLVED')),
      unread_admin INTEGER NOT NULL DEFAULT 0,
      unread_customer INTEGER NOT NULL DEFAULT 0,
      last_message_preview TEXT NOT NULL DEFAULT '',
      last_message_at TEXT NOT NULL DEFAULT (datetime('now')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      sender_role TEXT NOT NULL CHECK(sender_role IN ('customer', 'admin', 'system')),
      sender_name TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS store_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Safe local SQLite column migration for existing dev databases
  const orderCols = db.prepare('PRAGMA table_info(orders)').all() as { name: string }[];
  const colSet = new Set(orderCols.map((c) => String(c.name)));
  if (!colSet.has('carrier')) {
    db.exec("ALTER TABLE orders ADD COLUMN carrier TEXT NOT NULL DEFAULT 'USPS Priority';");
  }
  if (!colSet.has('admin_note')) {
    db.exec("ALTER TABLE orders ADD COLUMN admin_note TEXT NOT NULL DEFAULT '';");
  }
  if (!colSet.has('approved_at')) {
    db.exec('ALTER TABLE orders ADD COLUMN approved_at TEXT;');
  }
  if (!colSet.has('shipped_at')) {
    db.exec('ALTER TABLE orders ADD COLUMN shipped_at TEXT;');
  }
  if (!colSet.has('payment_status')) {
    db.exec("ALTER TABLE orders ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'AWAITING_PAYMENT';");
    db.exec(
      "UPDATE orders SET payment_status = 'PAID', paid_at = COALESCE(approved_at, created_at) WHERE status IN ('PROCESSING', 'PACKED', 'SHIPPED', 'DELIVERED');"
    );
  }
  if (!colSet.has('payment_reference')) {
    db.exec("ALTER TABLE orders ADD COLUMN payment_reference TEXT NOT NULL DEFAULT '';");
  }
  if (!colSet.has('payment_proof_url')) {
    db.exec("ALTER TABLE orders ADD COLUMN payment_proof_url TEXT NOT NULL DEFAULT '';");
  }
  if (!colSet.has('paid_at')) {
    db.exec('ALTER TABLE orders ADD COLUMN paid_at TEXT;');
  }
}

function seedSqliteIfEmpty(db: SqliteDatabaseLike): void {
  const existing = db.prepare('SELECT COUNT(*) as c FROM products').get() as { c: number };
  if (Number(existing.c) > 0) return;

  const productRes = db
    .prepare(
      `INSERT INTO products (slug, title, subtitle, description, base_price_cents, compare_at_cents, rating_avg, happy_owners_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      'vovelle-projector-kit',
      'VOVELLE GlowWing Projector Kit',
      'A black collar with two tiny projectors that cast glowing wings on the ground around your dog. Every night walk turns heads.',
      'One premium black leather-look collar with a brushed gold buckle, twin precision LED wing projectors mounted seamlessly on both sides, a matching black leash, and a USB-C charging cable. Adjustable for necks 12-23 inches (30-58 cm) and IPX4 water resistant.',
      4999,
      7999,
      4.9,
      14274
    );
  const productId = Number(productRes.lastInsertRowid);

  const variants = [
    {
      sku: 'VVL-GW-RED',
      name: 'Red Devil',
      tagline: 'Demon wings trailing chains. For the dog with a little attitude.',
      accentHex: '#FF3B30',
      glowRgba: 'rgba(255, 59, 48, 0.42)',
      imageUrl: '/images/products/red-devil.jpg',
      swatchUrl: '/images/products/swatch-red-devil.jpg',
      galleryUrl: '/images/products/gallery-1-red.png',
      stockQty: 142,
      sortOrder: 1,
    },
    {
      sku: 'VVL-GW-BLU',
      name: 'Blue Angel',
      tagline: 'Electric blue feathers. For the certified good boy.',
      accentHex: '#00E5FF',
      glowRgba: 'rgba(0, 229, 255, 0.40)',
      imageUrl: '/images/products/blue-angel.jpg',
      swatchUrl: '/images/products/swatch-blue-angel.jpg',
      galleryUrl: '/images/products/gallery-3-husky.png',
      stockQty: 118,
      sortOrder: 2,
    },
    {
      sku: 'VVL-GW-PNK',
      name: 'Pink Angel',
      tagline: 'Neon pink feathers. Main character energy.',
      accentHex: '#FF38B8',
      glowRgba: 'rgba(255, 56, 184, 0.42)',
      imageUrl: '/images/products/pink-angel.jpg',
      swatchUrl: '/images/products/swatch-pink-angel.jpg',
      galleryUrl: '/images/products/gallery-4-pink.png',
      stockQty: 94,
      sortOrder: 3,
    },
    {
      sku: 'VVL-GW-USA',
      name: 'USA',
      tagline: 'Stars and stripes in red, white and blue. Made for summer nights.',
      accentHex: '#4F7CFF',
      glowRgba: 'rgba(79, 124, 255, 0.42)',
      imageUrl: '/images/products/usa-wings.jpg',
      swatchUrl: '/images/products/swatch-usa.jpg',
      galleryUrl: '/images/products/gallery-5-usa.png',
      stockQty: 76,
      sortOrder: 4,
    },
  ];

  const insertVariant = db.prepare(
    `INSERT INTO product_variants (product_id, sku, name, tagline, accent_hex, glow_rgba, image_url, swatch_url, gallery_url, stock_qty, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const variantIds: Record<string, number> = {};
  for (const v of variants) {
    const r = insertVariant.run(
      productId,
      v.sku,
      v.name,
      v.tagline,
      v.accentHex,
      v.glowRgba,
      v.imageUrl,
      v.swatchUrl,
      v.galleryUrl,
      v.stockQty,
      v.sortOrder
    );
    variantIds[v.name] = Number(r.lastInsertRowid);
  }

  const reviews = [
    {
      author: 'Hannah M.',
      breed: 'Golden Retriever',
      variant: 'Pink Angel',
      rating: 5,
      title: 'It gets attention every single time we go out.',
      body: "I got this for my golden and it gets attention every single time we go out. The wing projection is super bright at night and honestly looks even cooler in person. It's one of those products people stop and ask about right away.",
    },
    {
      author: 'Jordan R.',
      breed: 'Black Lab',
      variant: 'Red Devil',
      rating: 5,
      title: 'Two people asked where I got it on the very first night.',
      body: 'Usually pet accessories are either gimmicky or cheap looking, but this one really stands out. The projection effect is the part everyone notices first. I had two people ask where I got it on the very first night.',
    },
    {
      author: 'Devon K.',
      breed: 'Siberian Husky',
      variant: 'Blue Angel',
      rating: 5,
      title: 'Eye-catching without being tacky.',
      body: "I ordered this because I wanted something fun and unusual, and it did not disappoint. The effect is eye-catching without being tacky, and it makes nighttime walks way more memorable. I'd 100% buy this again as a gift for another pet lover.",
    },
    {
      author: 'Chloe T.',
      breed: 'French Bulldog',
      variant: 'Pink Angel',
      rating: 5,
      title: 'She LOVED it.',
      body: "I bought this as a gift for my sister because she's obsessed with her dog, and she LOVED it. It's playful, unique, and makes regular walks feel way more fun. Definitely a great gift for dog parents who love cute attention-grabbing accessories.",
    },
    {
      author: 'Maya L.',
      breed: 'Australian Shepherd',
      variant: 'USA',
      rating: 5,
      title: 'Great for photos and videos too.',
      body: "I'm a total dog mom, so I'm always looking for fun things for my pup, and this was such a good buy. It makes my dog look adorable and it's great for photos and videos too. If you like products that feel a little extra in the best way, this is it.",
    },
    {
      author: 'Marcus V.',
      breed: 'German Shepherd',
      variant: 'Red Devil',
      rating: 5,
      title: 'Looks sharp in daylight too — gold buckle feels solid.',
      body: 'Grabbed the 2-collar bundle (Red Devil + Blue Angel) and the free goodie bag came right inside. Even with the projectors off during the day it feels like a genuine luxury black collar, and charging via USB takes no effort.',
    },
  ];

  const insertReview = db.prepare(
    `INSERT INTO reviews (product_id, author_name, dog_breed, variant_name, rating, title, body, verified_purchase, approved)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1)`
  );
  for (const rev of reviews) {
    insertReview.run(
      productId,
      rev.author,
      rev.breed,
      rev.variant,
      rev.rating,
      rev.title,
      rev.body
    );
  }

  const insertCoupon = db.prepare(
    `INSERT INTO coupons (code, type, value, min_order_cents, active) VALUES (?, ?, ?, ?, 1)`
  );
  insertCoupon.run('VOVELLE10', 'percent', 10, 0);
  insertCoupon.run('WELCOME5', 'fixed', 500, 4000);
  insertCoupon.run('HOLIDAY15', 'percent', 15, 9000);

  const insertUser = db.prepare(
    `INSERT INTO users (email, password_hash, full_name, phone, role, default_address_json) VALUES (?, ?, ?, ?, ?, ?)`
  );
  const seedAdminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@local.dev')
    .trim()
    .toLowerCase();
  const seedAdminPassword =
    process.env.SEED_ADMIN_PASSWORD || crypto.randomBytes(18).toString('base64url');
  const seedDemoPassword =
    process.env.SEED_DEMO_PASSWORD || crypto.randomBytes(16).toString('base64url');

  insertUser.run(
    seedAdminEmail,
    hashPassword(seedAdminPassword),
    'VOVELLE Operations',
    '+1 (800) 706-1852',
    'admin',
    JSON.stringify({
      line1: '1175 Avocado Ave, Ste 101',
      city: 'El Cajon',
      state: 'CA',
      postalCode: '92020',
      country: 'United States',
    })
  );

  const demoUserRes = insertUser.run(
    'alex@example.com',
    hashPassword(seedDemoPassword),
    'Alex Mercer',
    '+1 (415) 890-2311',
    'customer',
    JSON.stringify({
      line1: '742 Evergreen Terrace',
      line2: 'Apt 4B',
      city: 'San Francisco',
      state: 'CA',
      postalCode: '94107',
      country: 'United States',
    })
  );
  const demoUserId = Number(demoUserRes.lastInsertRowid);

  const timeline1: OrderTimelineStep[] = [
    {
      status: 'PENDING',
      label: 'Order Confirmed',
      note: 'Reservation locked with Free Goodie Bag included.',
      timestamp: '2026-12-11 18:24',
      completed: true,
    },
    {
      status: 'PROCESSING',
      label: 'Priority Processing',
      note: 'Optics calibration & dual LED projector check passed.',
      timestamp: '2026-12-12 09:15',
      completed: true,
    },
    {
      status: 'PACKED',
      label: 'Packed at VOVELLE Hub',
      note: 'Sealed with matching leashes & bonus night-walk goodie bag.',
      timestamp: '2026-12-12 16:40',
      completed: true,
    },
    {
      status: 'SHIPPED',
      label: 'In Transit - Tracked Air',
      note: 'Departed Los Angeles Distribution Facility (USPS Priority).',
      timestamp: '2026-12-14 07:10',
      completed: true,
    },
    {
      status: 'DELIVERED',
      label: 'Out for Delivery',
      note: 'Estimated arrival within 2-3 business days.',
      timestamp: 'Pending',
      completed: false,
    },
  ];

  const order1Res = db
    .prepare(
      `INSERT INTO orders (
        order_number, tracking_code, user_id, customer_email, customer_name, customer_phone,
        shipping_address_json, shipping_method, payment_method, payment_last4, status,
        subtotal_cents, bundle_discount_cents, coupon_code, coupon_discount_cents,
        shipping_protection_cents, priority_processing_cents, shipping_cents, total_cents,
        free_goodie_bag, timeline_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      'VVL-2026-88421',
      'VVLTRK9948210US',
      demoUserId,
      'alex@vovelle.shop',
      'Alex Mercer',
      '+1 (415) 890-2311',
      JSON.stringify({
        line1: '742 Evergreen Terrace',
        line2: 'Apt 4B',
        city: 'San Francisco',
        state: 'CA',
        postalCode: '94107',
        country: 'United States',
      }),
      'standard',
      'card',
      '4242',
      'SHIPPED',
      7200,
      8798,
      null,
      0,
      499,
      499,
      0,
      8198,
      1,
      JSON.stringify(timeline1)
    );
  const order1Id = Number(order1Res.lastInsertRowid);

  const insertOrderItem = db.prepare(
    `INSERT INTO order_items (order_id, product_id, variant_id, product_title, variant_name, variant_image, unit_price_cents, quantity)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertOrderItem.run(
    order1Id,
    productId,
    variantIds['Red Devil'],
    'VOVELLE GlowWing Projector Kit',
    'Red Devil',
    '/images/products/red-devil.jpg',
    3600,
    1
  );
  insertOrderItem.run(
    order1Id,
    productId,
    variantIds['Blue Angel'],
    'VOVELLE GlowWing Projector Kit',
    'Blue Angel',
    '/images/products/blue-angel.jpg',
    3600,
    1
  );

  const timeline2: OrderTimelineStep[] = [
    {
      status: 'PENDING',
      label: 'Order Confirmed',
      note: '3-Collar Best Value bundle reserved.',
      timestamp: '2026-12-14 21:05',
      completed: true,
    },
    {
      status: 'PROCESSING',
      label: 'Optical QC & Assembly',
      note: 'Preparing Red Devil, Pink Angel & USA kits.',
      timestamp: '2026-12-15 08:30',
      completed: true,
    },
    {
      status: 'PACKED',
      label: 'Packed at VOVELLE Hub',
      note: 'Scheduled for dispatch batch #44.',
      timestamp: 'Pending',
      completed: false,
    },
    {
      status: 'SHIPPED',
      label: 'Shipped',
      note: 'Carrier handoff pending.',
      timestamp: 'Pending',
      completed: false,
    },
    {
      status: 'DELIVERED',
      label: 'Delivered',
      note: 'Pending delivery.',
      timestamp: 'Pending',
      completed: false,
    },
  ];

  const order2Res = db
    .prepare(
      `INSERT INTO orders (
        order_number, tracking_code, user_id, customer_email, customer_name, customer_phone,
        shipping_address_json, shipping_method, payment_method, payment_last4, status,
        subtotal_cents, bundle_discount_cents, coupon_code, coupon_discount_cents,
        shipping_protection_cents, priority_processing_cents, shipping_cents, total_cents,
        free_goodie_bag, timeline_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      'VVL-2026-88509',
      'VVLTRK9950922US',
      null,
      'sofia.chen@example.com',
      'Sofia Chen',
      '+1 (310) 555-0194',
      JSON.stringify({
        line1: '1820 Ocean Park Blvd',
        city: 'Santa Monica',
        state: 'CA',
        postalCode: '90405',
        country: 'United States',
      }),
      'express',
      'apple_pay',
      '8819',
      'PROCESSING',
      10200,
      13797,
      'VOVELLE10',
      1020,
      499,
      0,
      999,
      10678,
      1,
      JSON.stringify(timeline2)
    );
  const order2Id = Number(order2Res.lastInsertRowid);

  insertOrderItem.run(
    order2Id,
    productId,
    variantIds['Red Devil'],
    'VOVELLE GlowWing Projector Kit',
    'Red Devil',
    '/images/products/red-devil.jpg',
    3400,
    1
  );
  insertOrderItem.run(
    order2Id,
    productId,
    variantIds['Pink Angel'],
    'VOVELLE GlowWing Projector Kit',
    'Pink Angel',
    '/images/products/pink-angel.jpg',
    3400,
    1
  );
  insertOrderItem.run(
    order2Id,
    productId,
    variantIds['USA'],
    'VOVELLE GlowWing Projector Kit',
    'USA',
    '/images/products/usa-wings.jpg',
    3400,
    1
  );

  db.prepare(`INSERT INTO newsletter_subscribers (email) VALUES (?)`).run(
    'alex@vovelle.shop'
  );
  db.prepare(`INSERT INTO newsletter_subscribers (email) VALUES (?)`).run(
    'doglover.night@example.com'
  );
  db.prepare(
    `INSERT INTO contact_messages (name, email, phone, comment, status) VALUES (?, ?, ?, ?, 'NEW')`
  ).run(
    'Taylor Brooks',
    'taylor.b@example.com',
    '+1 (206) 555-0148',
    'Hi VOVELLE team! Will the collar fit a 55lb Australian Shepherd with a 17-inch neck? Also do I get the free goodie bag if I mix Blue Angel and Pink Angel?'
  );

  // Seed pending order awaiting admin approval + demo live chat threads
  const timelinePending: OrderTimelineStep[] = [
    {
      status: 'PENDING',
      label: 'Order Placed - Awaiting Approval',
      note: '2-Collar bundle (Red Devil + Pink Angel) with Priority Processing.',
      timestamp: '2026-12-15 10:12',
      completed: true,
    },
    {
      status: 'PROCESSING',
      label: 'Approved & Optical QC',
      note: 'Waiting for Admin approval.',
      timestamp: 'Pending',
      completed: false,
    },
    {
      status: 'PACKED',
      label: 'Packed at VOVELLE Hub',
      note: 'Pending.',
      timestamp: 'Pending',
      completed: false,
    },
    {
      status: 'SHIPPED',
      label: 'Dispatched via Carrier',
      note: 'Pending.',
      timestamp: 'Pending',
      completed: false,
    },
    {
      status: 'DELIVERED',
      label: 'Delivered',
      note: 'Pending.',
      timestamp: 'Pending',
      completed: false,
    },
  ];

  const order3Res = db
    .prepare(
      `INSERT INTO orders (
        order_number, tracking_code, user_id, customer_email, customer_name, customer_phone,
        shipping_address_json, shipping_method, payment_method, payment_last4, status,
        subtotal_cents, bundle_discount_cents, coupon_code, coupon_discount_cents,
        shipping_protection_cents, priority_processing_cents, shipping_cents, total_cents,
        free_goodie_bag, carrier, admin_note, timeline_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      'VVL-2026-88614',
      'VVLTRK9961401US',
      null,
      'minh.tran@example.com',
      'Minh Tran',
      '+84 912 345 678',
      JSON.stringify({
        line1: '88 Nguyen Hue Blvd',
        city: 'Ho Chi Minh City',
        state: 'District 1',
        postalCode: '700000',
        country: 'Vietnam',
      }),
      'express',
      'card',
      '8842',
      'PENDING',
      7200,
      8798,
      'VOVELLE10',
      720,
      499,
      499,
      999,
      8477,
      1,
      'DHL Express',
      'Priority combo awaiting approval before dispatch.',
      JSON.stringify(timelinePending)
    );
  const order3Id = Number(order3Res.lastInsertRowid);

  insertOrderItem.run(
    order3Id,
    productId,
    variantIds['Red Devil'],
    'VOVELLE GlowWing Projector Kit',
    'Red Devil',
    '/images/products/red-devil.jpg',
    3600,
    1
  );
  insertOrderItem.run(
    order3Id,
    productId,
    variantIds['Pink Angel'],
    'VOVELLE GlowWing Projector Kit',
    'Pink Angel',
    '/images/products/pink-angel.jpg',
    3600,
    1
  );

  db.prepare(
    `INSERT INTO chat_sessions (id, customer_name, customer_email, order_number, status, unread_admin, unread_customer, last_message_preview, last_message_at, created_at)
     VALUES (?, ?, ?, ?, 'OPEN', ?, ?, ?, ?, ?)`
  ).run(
    'chat_demo_minh',
    'Minh Tran',
    'minh.tran@example.com',
    'VVL-2026-88614',
    1,
    0,
    'Could you please review and approve order VVL-2026-88614? I selected Priority Processing!',
    '2026-12-15 10:25:00',
    '2026-12-15 10:20:00'
  );

  db.prepare(
    `INSERT INTO chat_sessions (id, customer_name, customer_email, order_number, status, unread_admin, unread_customer, last_message_preview, last_message_at, created_at)
     VALUES (?, ?, ?, ?, 'OPEN', ?, ?, ?, ?, ?)`
  ).run(
    'chat_demo_alex',
    'Alex Mercer',
    'alex@vovelle.shop',
    'VVL-2026-88421',
    0,
    1,
    'Hi Alex! Your package VVLTRK9948210US already departed LA Hub and is on track to arrive in 2 days.',
    '2026-12-15 09:42:00',
    '2026-12-15 09:30:00'
  );

  const insChatMsg = db.prepare(
    `INSERT INTO chat_messages (session_id, sender_role, sender_name, body, created_at) VALUES (?, ?, ?, ?, ?)`
  );
  insChatMsg.run(
    'chat_demo_minh',
    'customer',
    'Minh Tran',
    'Hi VOVELLE team! I just ordered the 2-collar bundle (Red Devil + Pink Angel, order VVL-2026-88614).',
    '2026-12-15 10:20:00'
  );
  insChatMsg.run(
    'chat_demo_minh',
    'customer',
    'Minh Tran',
    'Could you please review and approve order VVL-2026-88614? I selected Priority Processing!',
    '2026-12-15 10:25:00'
  );
  insChatMsg.run(
    'chat_demo_alex',
    'customer',
    'Alex Mercer',
    'Hey team! Just checking when order VVL-2026-88421 will reach San Francisco?',
    '2026-12-15 09:30:00'
  );
  insChatMsg.run(
    'chat_demo_alex',
    'admin',
    'VOVELLE Support',
    'Hi Alex! Your package VVLTRK9948210US already departed LA Hub and is on track to arrive in 2 days.',
    '2026-12-15 09:42:00'
  );
}

// ---------- Async Repository Helpers ----------

export async function getFlagshipProduct(): Promise<Product> {
  const db = await getDb();
  const row = await db.get('SELECT * FROM products WHERE slug = ? LIMIT 1', [
    'vovelle-projector-kit',
  ]);
  if (!row) {
    throw new Error('Flagship product missing from database');
  }
  const variantRows = await db.all(
    'SELECT * FROM product_variants WHERE product_id = ? ORDER BY sort_order ASC',
    [Number(row.id)]
  );
  const variants: ProductVariant[] = variantRows.map((v) => ({
    id: Number(v.id),
    productId: Number(v.product_id),
    sku: String(v.sku),
    name: String(v.name) as WingDesignName,
    tagline: String(v.tagline),
    accentHex: String(v.accent_hex),
    glowRgba: String(v.glow_rgba),
    imageUrl: String(v.image_url),
    swatchUrl: String(v.swatch_url),
    galleryUrl: String(v.gallery_url),
    stockQty: Number(v.stock_qty),
    sortOrder: Number(v.sort_order),
  }));

  return {
    id: Number(row.id),
    slug: String(row.slug),
    title: String(row.title),
    subtitle: String(row.subtitle),
    description: String(row.description),
    basePriceCents: Number(row.base_price_cents),
    compareAtCents: Number(row.compare_at_cents),
    ratingAvg: Number(row.rating_avg),
    happyOwnersCount: Number(row.happy_owners_count),
    active: Boolean(row.active),
    variants,
  };
}

export async function getApprovedReviews(productId?: number): Promise<ReviewRecord[]> {
  const db = await getDb();
  const rows = productId
    ? await db.all(
        'SELECT * FROM reviews WHERE product_id = ? AND approved = 1 ORDER BY id DESC',
        [productId]
      )
    : await db.all('SELECT * FROM reviews WHERE approved = 1 ORDER BY id DESC');
  return rows.map(mapReviewRow);
}

export async function getAllReviews(): Promise<ReviewRecord[]> {
  const db = await getDb();
  const rows = await db.all('SELECT * FROM reviews ORDER BY id DESC');
  return rows.map(mapReviewRow);
}

function mapReviewRow(r: Record<string, unknown>): ReviewRecord {
  return {
    id: Number(r.id),
    productId: Number(r.product_id),
    authorName: String(r.author_name),
    dogBreed: String(r.dog_breed),
    variantName: String(r.variant_name),
    rating: Number(r.rating),
    title: String(r.title),
    body: String(r.body),
    verifiedPurchase: Boolean(r.verified_purchase),
    approved: Boolean(r.approved),
    createdAt: String(r.created_at),
  };
}

export async function getCouponByCode(
  code: string | null | undefined
): Promise<CouponRecord | null> {
  if (!code) return null;
  const db = await getDb();
  const row = await db.get('SELECT * FROM coupons WHERE UPPER(code) = UPPER(?) LIMIT 1', [
    code.trim(),
  ]);
  if (!row) return null;
  return mapCouponRow(row);
}

export function mapCouponRow(row: Record<string, unknown>): CouponRecord {
  return {
    id: Number(row.id),
    code: String(row.code),
    type: String(row.type) as 'percent' | 'fixed',
    value: Number(row.value),
    minOrderCents: Number(row.min_order_cents),
    active: Boolean(row.active),
    usageCount: Number(row.usage_count),
    createdAt: String(row.created_at),
  };
}

export async function ensureCart(cartId: string, userId?: number | null): Promise<void> {
  const db = await getDb();
  const existing = await db.get('SELECT id FROM carts WHERE id = ?', [cartId]);
  if (!existing) {
    await db.run(
      'INSERT INTO carts (id, user_id, shipping_protection, priority_processing, updated_at) VALUES (?, ?, 1, 0, ?)',
      [cartId, userId ?? null, nowUtc()]
    );
  } else if (userId) {
    await db.run('UPDATE carts SET user_id = ?, updated_at = ? WHERE id = ?', [
      userId,
      nowUtc(),
      cartId,
    ]);
  }
}

export async function getCartView(
  cartId: string,
  shippingMethod: 'standard' | 'express' = 'standard'
): Promise<CartView> {
  const db = await getDb();
  await ensureCart(cartId);

  const cartRow = (await db.get('SELECT * FROM carts WHERE id = ?', [cartId])) as Record<
    string,
    unknown
  >;

  const itemRows = await db.all(
    `SELECT ci.id, ci.product_id, ci.variant_id, ci.quantity,
            p.slug as product_slug, p.title as product_title,
            pv.name as variant_name, pv.image_url as variant_image,
            pv.accent_hex as accent_hex, pv.stock_qty as stock_qty
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     JOIN product_variants pv ON pv.id = ci.variant_id
     WHERE ci.cart_id = ?
     ORDER BY ci.id ASC`,
    [cartId]
  );

  const items: CartItemView[] = itemRows.map((r) => ({
    id: Number(r.id),
    productId: Number(r.product_id),
    variantId: Number(r.variant_id),
    productSlug: String(r.product_slug),
    productTitle: String(r.product_title),
    variantName: String(r.variant_name) as WingDesignName,
    variantImage: String(r.variant_image),
    accentHex: String(r.accent_hex),
    quantity: Number(r.quantity),
    stockQty: Number(r.stock_qty),
  }));

  const storefront = await getStorefrontConfig();
  const totalCollars = items.reduce((sum, i) => sum + i.quantity, 0);
  const rawCode = cartRow.coupon_code ? String(cartRow.coupon_code) : null;
  const coupon = await getCouponByCode(rawCode);
  let couponError: string | null = null;

  if (rawCode && !coupon) {
    couponError = 'Invalid promo code.';
  } else if (coupon && !coupon.active) {
    couponError = 'This promo code has expired.';
  } else if (coupon && totalCollars > 0) {
    const tentative = calculateCartPricing({
      totalCollars,
      shippingProtection: false,
      priorityProcessing: false,
      pricingConfig: storefront.pricing,
    });
    if (tentative.bundleSubtotalCents < coupon.minOrderCents) {
      couponError = `Requires $${(coupon.minOrderCents / 100).toFixed(0)}+ merchandise subtotal.`;
    }
  }

  const shippingProtection = Boolean(cartRow.shipping_protection);
  const priorityProcessing = Boolean(cartRow.priority_processing);
  const pricing = calculateCartPricing({
    totalCollars,
    shippingProtection,
    priorityProcessing,
    shippingMethod,
    coupon: couponError ? null : coupon,
    pricingConfig: storefront.pricing,
  });

  return {
    id: cartId,
    items,
    shippingProtection,
    priorityProcessing,
    couponCode: rawCode,
    couponError,
    pricing,
  };
}

export async function mapOrderRow(
  row: Record<string, unknown>,
  db: SqlRunner
): Promise<OrderRecord> {
  const itemRows = await db.all('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC', [
    Number(row.id),
  ]);
  const items: OrderItemRecord[] = itemRows.map((i) => ({
    id: Number(i.id),
    orderId: Number(i.order_id),
    productId: Number(i.product_id),
    variantId: Number(i.variant_id),
    productTitle: String(i.product_title),
    variantName: String(i.variant_name),
    variantImage: String(i.variant_image),
    unitPriceCents: Number(i.unit_price_cents),
    quantity: Number(i.quantity),
  }));

  return {
    id: Number(row.id),
    orderNumber: String(row.order_number),
    trackingCode: String(row.tracking_code),
    carrier: String(row.carrier || 'USPS Priority'),
    adminNote: String(row.admin_note || ''),
    approvedAt: row.approved_at ? String(row.approved_at) : null,
    shippedAt: row.shipped_at ? String(row.shipped_at) : null,
    userId: row.user_id != null ? Number(row.user_id) : null,
    customerEmail: String(row.customer_email),
    customerName: String(row.customer_name),
    customerPhone: String(row.customer_phone || ''),
    shippingAddress: JSON.parse(String(row.shipping_address_json)) as ShippingAddress,
    shippingMethod: (String(row.shipping_method) === 'express'
      ? 'express'
      : 'standard') as 'standard' | 'express',
    paymentMethod: String(row.payment_method),
    paymentLast4: String(row.payment_last4 || ''),
    paymentStatus: String(row.payment_status || 'AWAITING_PAYMENT') as PaymentStatus,
    paymentReference: String(row.payment_reference || ''),
    paymentProofUrl: String(row.payment_proof_url || ''),
    paidAt: row.paid_at ? String(row.paid_at) : null,
    status: String(row.status) as OrderStatus,
    subtotalCents: Number(row.subtotal_cents),
    bundleDiscountCents: Number(row.bundle_discount_cents),
    couponCode: row.coupon_code ? String(row.coupon_code) : null,
    couponDiscountCents: Number(row.coupon_discount_cents),
    shippingProtectionCents: Number(row.shipping_protection_cents),
    priorityProcessingCents: Number(row.priority_processing_cents),
    shippingCents: Number(row.shipping_cents),
    totalCents: Number(row.total_cents),
    freeGoodieBag: Boolean(row.free_goodie_bag),
    timeline: JSON.parse(String(row.timeline_json)) as OrderTimelineStep[],
    items,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function buildTimelineForStatus(
  status: OrderStatus,
  priorityProcessing: boolean,
  freeGoodieBag: boolean,
  createdAt: string
): OrderTimelineStep[] {
  const order: OrderStatus[] = ['PENDING', 'PROCESSING', 'PACKED', 'SHIPPED', 'DELIVERED'];
  const currentIdx = status === 'CANCELLED' ? -1 : order.indexOf(status);
  const nowLabel = nowUtc().slice(0, 16);

  if (status === 'CANCELLED') {
    return [
      {
        status: 'PENDING',
        label: 'Order Placed',
        note: 'Order received by VOVELLE.',
        timestamp: createdAt.slice(0, 16),
        completed: true,
      },
      {
        status: 'CANCELLED',
        label: 'Order Cancelled & Refunded',
        note: 'Cancelled per request; full refund initiated to original payment method.',
        timestamp: nowLabel,
        completed: true,
      },
    ];
  }

  return [
    {
      status: 'PENDING',
      label: 'Order Confirmed',
      note: freeGoodieBag
        ? 'Reservation locked with Free Goodie Bag unlocked.'
        : 'Reservation confirmed in fulfillment queue.',
      timestamp: createdAt.slice(0, 16),
      completed: currentIdx >= 0,
    },
    {
      status: 'PROCESSING',
      label: priorityProcessing ? 'Priority Processing' : 'Optical QC & Calibration',
      note: priorityProcessing
        ? 'Fast-tracked ahead of standard queue for 24h optics check.'
        : 'Twin micro-LED projectors undergoing brightness & alignment test.',
      timestamp: currentIdx >= 1 ? nowLabel : 'Pending',
      completed: currentIdx >= 1,
    },
    {
      status: 'PACKED',
      label: 'Packed at VOVELLE Hub',
      note: 'Boxed with matching black leash, USB cable & protective sleeve.',
      timestamp: currentIdx >= 2 ? nowLabel : 'Pending',
      completed: currentIdx >= 2,
    },
    {
      status: 'SHIPPED',
      label: 'In Transit - Tracked Carrier',
      note: 'Handed off to carrier with live door-to-door tracking.',
      timestamp: currentIdx >= 3 ? nowLabel : 'Pending',
      completed: currentIdx >= 3,
    },
    {
      status: 'DELIVERED',
      label: 'Delivered',
      note: 'Clip on, switch on the wings, and step into the night.',
      timestamp: currentIdx >= 4 ? nowLabel : 'Pending',
      completed: currentIdx >= 4,
    },
  ];
}

export function mapUserPublic(row: Record<string, unknown>): UserPublic {
  return {
    id: Number(row.id),
    email: String(row.email),
    fullName: String(row.full_name),
    phone: String(row.phone || ''),
    role: (String(row.role) === 'admin' ? 'admin' : 'customer') as 'customer' | 'admin',
    defaultAddress: row.default_address_json
      ? (JSON.parse(String(row.default_address_json)) as ShippingAddress)
      : null,
    createdAt: String(row.created_at),
  };
}

export function mapContactMessage(row: Record<string, unknown>): ContactMessageRecord {
  return {
    id: Number(row.id),
    name: String(row.name),
    email: String(row.email),
    phone: String(row.phone || ''),
    comment: String(row.comment),
    status: String(row.status) as 'NEW' | 'REPLIED' | 'ARCHIVED',
    createdAt: String(row.created_at),
  };
}

export function mapChatSession(row: Record<string, unknown>): ChatSessionRecord {
  return {
    id: String(row.id),
    customerName: String(row.customer_name),
    customerEmail: String(row.customer_email || ''),
    orderNumber: String(row.order_number || ''),
    status: String(row.status) === 'RESOLVED' ? 'RESOLVED' : 'OPEN',
    unreadAdmin: Number(row.unread_admin || 0),
    unreadCustomer: Number(row.unread_customer || 0),
    lastMessagePreview: String(row.last_message_preview || ''),
    lastMessageAt: String(row.last_message_at || row.created_at || ''),
    createdAt: String(row.created_at || ''),
  };
}

export function mapChatMessage(row: Record<string, unknown>): ChatMessageRecord {
  return {
    id: Number(row.id),
    sessionId: String(row.session_id),
    senderRole: String(row.sender_role) as 'customer' | 'admin' | 'system',
    senderName: String(row.sender_name),
    body: String(row.body),
    createdAt: String(row.created_at),
  };
}

export async function getStorefrontConfig(): Promise<StorefrontConfig> {
  try {
    const db = await getDb();
    const row = await db.get('SELECT value_json FROM store_settings WHERE key = ?', [
      'storefront',
    ]);
    if (!row || !row.value_json) {
      return DEFAULT_STOREFRONT_CONFIG;
    }
    const parsed = JSON.parse(String(row.value_json)) as unknown;
    return mergeStorefrontConfig(parsed);
  } catch {
    return DEFAULT_STOREFRONT_CONFIG;
  }
}

export async function saveStorefrontConfig(next: unknown): Promise<StorefrontConfig> {
  const merged = mergeStorefrontConfig(next);
  const db = await getDb();
  const now = nowUtc();
  const existing = await db.get('SELECT key FROM store_settings WHERE key = ?', [
    'storefront',
  ]);
  if (existing) {
    await db.run(
      'UPDATE store_settings SET value_json = ?, updated_at = ? WHERE key = ?',
      [JSON.stringify(merged), now, 'storefront']
    );
  } else {
    await db.run(
      'INSERT INTO store_settings (key, value_json, updated_at) VALUES (?, ?, ?)',
      ['storefront', JSON.stringify(merged), now]
    );
  }
  return merged;
}

function getPaymentCipherKey(): Buffer | null {
  const secret = process.env.PAYMENT_SETTINGS_SECRET;
  if (!secret || secret.length < 16) return null;
  return crypto.scryptSync(secret, 'vovelle-payment-v1-salt', 32);
}

function encryptPaymentBlob(plainJson: string): string {
  const key = getPaymentCipherKey();
  if (!key) return plainJson;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plainJson, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

function decryptPaymentBlob(stored: string): string {
  if (!stored.startsWith('enc:v1:')) return stored;
  const key = getPaymentCipherKey();
  if (!key) return '{}';
  const parts = stored.split(':');
  if (parts.length !== 5) return '{}';
  const [, , ivB64, tagB64, dataB64] = parts;
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    key,
    Buffer.from(ivB64, 'base64')
  );
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  const plain = Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64')),
    decipher.final(),
  ]);
  return plain.toString('utf8');
}

export async function getPaymentSettings(): Promise<PaymentSettingsConfig> {
  try {
    const db = await getDb();
    const row = await db.get('SELECT value_json FROM store_settings WHERE key = ?', [
      'payment_settings',
    ]);
    if (!row || !row.value_json) {
      return DEFAULT_PAYMENT_SETTINGS;
    }
    const rawJson = decryptPaymentBlob(String(row.value_json));
    return mergePaymentSettings(JSON.parse(rawJson) as unknown);
  } catch {
    return DEFAULT_PAYMENT_SETTINGS;
  }
}

export async function savePaymentSettings(next: unknown): Promise<PaymentSettingsConfig> {
  const merged = mergePaymentSettings(next);
  const serialized = encryptPaymentBlob(JSON.stringify(merged));
  const db = await getDb();
  const now = nowUtc();
  const existing = await db.get('SELECT key FROM store_settings WHERE key = ?', [
    'payment_settings',
  ]);
  if (existing) {
    await db.run(
      'UPDATE store_settings SET value_json = ?, updated_at = ? WHERE key = ?',
      [serialized, now, 'payment_settings']
    );
  } else {
    await db.run(
      'INSERT INTO store_settings (key, value_json, updated_at) VALUES (?, ?, ?)',
      ['payment_settings', serialized, now]
    );
  }
  return merged;
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '***';
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

function maskPhone(phone: string): string {
  const trimmed = phone.trim();
  if (!trimmed) return '';
  if (trimmed.length <= 4) return '****';
  return `***${trimmed.slice(-4)}`;
}

/**
 * Strips sensitive operational notes, payment receipt images, and masks PII
 * before returning an order on unauthenticated public lookup endpoints.
 */
export function sanitizePublicOrder(order: OrderRecord): OrderRecord {
  return {
    ...order,
    adminNote: '',
    paymentProofUrl: '',
    paymentReference: order.paymentReference ? 'Submitted' : '',
    customerEmail: maskEmail(order.customerEmail),
    customerPhone: maskPhone(order.customerPhone),
    shippingAddress: {
      line1: 'Verified shipping address on file',
      line2: '',
      city: order.shippingAddress.city,
      state: order.shippingAddress.state,
      postalCode: order.shippingAddress.postalCode,
      country: order.shippingAddress.country,
    },
  };
}
