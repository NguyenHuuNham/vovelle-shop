import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getPaymentSettings, savePaymentSettings } from '@/lib/db';
import { DEFAULT_PAYMENT_SETTINGS } from '@/lib/payment-settings';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, private, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow',
};

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Admin access required.' },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }
  const settings = await getPaymentSettings();
  return NextResponse.json(
    {
      settings,
      encryptionAtRest: Boolean(
        process.env.PAYMENT_SETTINGS_SECRET && process.env.PAYMENT_SETTINGS_SECRET.length >= 16
      ),
    },
    { headers: NO_STORE_HEADERS }
  );
}

export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Admin access required.' },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  const body = (await req.json()) as { settings?: unknown; reset?: boolean };
  const target = body.reset ? DEFAULT_PAYMENT_SETTINGS : body.settings;
  if (!target || typeof target !== 'object') {
    return NextResponse.json(
      { error: 'Invalid payment settings payload.' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const saved = await savePaymentSettings(target);
  return NextResponse.json(
    { ok: true, settings: saved },
    { headers: NO_STORE_HEADERS }
  );
}
