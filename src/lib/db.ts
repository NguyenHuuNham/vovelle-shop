import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Pool } from 'pg';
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

// Module-scope singleton for Neon / Postgres (never created per request)
const connectionString =
  process.env.DATABASE_URL ||
  process.env.NEON_DATABASE_URL ||
  process.env.NETLIFY_DB_URL;

const pgPool: Pool | null = connectionString
  ? new Pool({
      connectionString,
      ssl: connectionString.includes('neon.tech')
        ? { rejectUnauthorized: false }
        : undefined,
    })
  : null;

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
  query: (text: string, values?: unknown[]) => Promise<{ rows: Record<string, unknown>[]; rowCount: number | null }>;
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
      const pgSql = /\bRETURNING\b/i.test(sql) ? toPgSql(sql) : `${toPgSql(sql)} RETURNING id`;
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
  if (pgPool) {
    return makePgRunner(pgPool as unknown as {
      query: (text: string, values?: unknown[]) => Promise<{ rows: Record<string, unknown>[]; rowCount: number | null }>;
    });
  }
  return makeSqliteRunner(await getLocalSqlite());
}

export async function withTransaction<T>(fn: (tx: SqlRunner) => Promise<T>): Promise<T> {
  if (pgPool) {
    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(
        makePgRunner(client as unknown as {
          query: (text: string, values?: unknown[]) => Promise<{ rows: Record<string, unknown>[]; rowCount: number | null }>;
        })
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
