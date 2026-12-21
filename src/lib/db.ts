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
}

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
      const pgSql = /\bRETURNING\b/i.test(sql)
        ? toPgSql(sql)
        : `${toPgSql(sql)} RETURNING id`;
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

export async function getDb(): Promise<SqlRunner> {
  const pool = getPgPool();
  if (pool) {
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
    { sku: 'VVL-GW-RED', name: 'Red Devil', tagline: 'Demon wings trailing chains. For the dog with a little attitude.', accentHex: '#FF3B30', glowRgba: 'rgba(255, 59, 48, 0.42)', imageUrl: '/images/products/red-devil.jpg', swatchUrl: '/images/products/swatch-red-devil.jpg', galleryUrl: '/images/products/gallery-1-red.png', stockQty: 142, sortOrder: 1 },
    { sku: 'VVL-GW-BLU', name: 'Blue Angel', tagline: 'Electric blue feathers. For the certified good boy.', accentHex: '#00E5FF', glowRgba: 'rgba(0, 229, 255, 0.40)', imageUrl: '/images/products/blue-angel.jpg', swatchUrl: '/images/products/swatch-blue-angel.jpg', galleryUrl: '/images/products/gallery-3-husky.png', stockQty: 118, sortOrder: 2 },
    { sku: 'VVL-GW-PNK', name: 'Pink Angel', tagline: 'Neon pink feathers. Main character energy.', accentHex: '#FF38B8', glowRgba: 'rgba(255, 56, 184, 0.42)', imageUrl: '/images/products/pink-angel.jpg', swatchUrl: '/images/products/swatch-pink-angel.jpg', galleryUrl: '/images/products/gallery-4-pink.png', stockQty: 94, sortOrder: 3 },
    { sku: 'VVL-GW-USA', name: 'USA', tagline: 'Stars and stripes in red, white and blue. Made for summer nights.', accentHex: '#4F7CFF', glowRgba: 'rgba(79, 124, 255, 0.42)', imageUrl: '/images/products/usa-wings.jpg', swatchUrl: '/images/products/swatch-usa.jpg', galleryUrl: '/images/products/gallery-5-usa.png', stockQty: 76, sortOrder: 4 },
  ];

  const insertVariant = db.prepare(
    `INSERT INTO product_variants (product_id, sku, name, tagline, accent_hex, glow_rgba, image_url, swatch_url, gallery_url, stock_qty, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const variantIds: Record<string, number> = {};
  for (const v of variants) {
    const r = insertVariant.run(productId, v.sku, v.name, v.tagline, v.accentHex, v.glowRgba, v.imageUrl, v.swatchUrl, v.galleryUrl, v.stockQty, v.sortOrder);
    variantIds[v.name] = Number(r.lastInsertRowid);
  }

  const reviews = [
    { author: 'Hannah M.', breed: 'Golden Retriever', variant: 'Pink Angel', rating: 5, title: 'It gets attention every single time we go out.', body: "I got this for my golden and it gets attention every single time we go out. The wing projection is super bright at night and honestly looks even cooler in person. It's one of those products people stop and ask about right away." },
    { author: 'Jordan R.', breed: 'Black Lab', variant: 'Red Devil', rating: 5, title: 'Two people asked where I got it on the very first night.', body: 'Usually pet accessories are either gimmicky or cheap looking, but this one really stands out. The projection effect is the part everyone notices first. I had two people ask where I got it on the very first night.' },
    { author: 'Devon K.', breed: 'Siberian Husky', variant: 'Blue Angel', rating: 5, title: 'Eye-catching without being tacky.', body: "I ordered this because I wanted something fun and unusual, and it did not disappoint. The effect is eye-catching without being tacky, and it makes nighttime walks way more memorable. I'd 100% buy this again as a gift for another pet lover." },
    { author: 'Chloe T.', breed: 'French Bulldog', variant: 'Pink Angel', rating: 5, title: 'She LOVED it.', body: "I bought this as a gift for my sister because she's obsessed with her dog, and she LOVED it. It's playful, unique, and makes regular walks feel way more fun. Definitely a great gift for dog parents who love cute attention-grabbing accessories." },
    { author: 'Maya L.', breed: 'Australian Shepherd', variant: 'USA', rating: 5, title: 'Great for photos and videos too.', body: "I'm a total dog mom, so I'm always looking for fun things for my pup, and this was such a good buy. It makes my dog look adorable and it's great for photos and videos too. If you like products that feel a little extra in the best way, this is it." },
    { author: 'Marcus V.', breed: 
