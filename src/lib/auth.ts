import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { getDb, mapUserPublic, nowUtc } from './db';
import type { UserPublic } from './types';

export const SESSION_COOKIE = 'vovelle_session';
export const CART_COOKIE = 'vovelle_cart';
export const RECEIPT_COOKIE = 'vovelle_receipts';

export async function getCurrentUser(): Promise<UserPublic | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const db = await getDb();
  const row = await db.get(
    `SELECT u.* FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token = ? AND s.expires_at > ?
     LIMIT 1`,
    [token, nowUtc()]
  );

  if (!row) return null;
  return mapUserPublic(row);
}

export async function createSession(userId: number): Promise<{ token: string; expiresAt: Date }> {
  const db = await getDb();
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  await db.run('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)', [
    token,
    userId,
    expiresAt.toISOString().replace('T', ' ').slice(0, 19),
  ]);
  return { token, expiresAt };
}

export async function destroyCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.run('DELETE FROM sessions WHERE token = ?', [token]);
  }
}

export async function readCartCookie(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(CART_COOKIE)?.value || null;
}

export function generateCartId(): string {
  return `cart_${crypto.randomBytes(16).toString('hex')}`;
}

export async function readReceiptOrderNumbers(): Promise<string[]> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(RECEIPT_COOKIE)?.value || '';
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter((s) => /^VVL-\d{4}-\d{5,8}$/.test(s))
    .slice(0, 15);
}
