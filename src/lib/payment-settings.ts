import type {
  PaymentMethodId,
  PaymentSettingsConfig,
  PaymentStatus,
  PublicCheckoutPaymentConfig,
} from './types';
import { sanitizeImageUrl } from './storefront-config';

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettingsConfig = {
  defaultMethodId: 'paypal_qr',
  requirePaymentProof: false,
  checkoutNotice:
    'Select your preferred payment method below. Payments via PayPal QR or Bank Transfer are verified promptly by our fulfillment team.',
  paypal: {
    enabled: true,
    label: 'PayPal / PayPal QR',
    subtitle: 'Scan the PayPal QR code or pay securely via PayPal link',
    accountName: '',
    paypalEmail: '',
    paypalHandle: '',
    paypalLink: '',
    qrImageUrl: '',
    instructions:
      'Scan the PayPal QR code with your PayPal app or use the PayPal link to send the exact order total. Include your Order Number in the PayPal note and submit your Transaction ID or receipt below.',
  },
  bankTransfer: {
    enabled: true,
    label: 'Bank Transfer / QR',
    subtitle: 'Instant QR bank transfer or direct bank wire',
    bankName: '',
    accountHolder: '',
    accountNumber: '',
    routingOrSwift: '',
    branchName: '',
    qrImageUrl: '',
    transferMemoTemplate: 'VOVELLE {ORDER_NUMBER}',
    instructions:
      'Scan the bank QR code or transfer the exact total to the account above. Include the transfer memo so our operations team can verify and approve your order right away.',
  },
  customQr: {
    enabled: false,
    label: 'Instant Wallet / QR',
    subtitle: 'Pay via Zelle, Venmo, Wise, or Digital Wallet QR',
    providerName: '',
    accountHolder: '',
    accountIdentifier: '',
    qrImageUrl: '',
    instructions:
      'Scan the wallet QR code or send the exact order total to the account listed above, then enter your transaction reference.',
  },
  card: {
    enabled: true,
    label: 'Credit / Debit Card',
    subtitle: 'Visa, Mastercard, Amex, Discover',
    note: 'Encrypted checkout session — card numbers and security codes are never stored.',
  },
  internalAdminNote: '',
};

const VALID_METHODS: PaymentMethodId[] = ['paypal_qr', 'bank_transfer', 'custom_qr', 'card'];

function cleanText(input: unknown, fallback: string, maxLen = 200): string {
  if (typeof input !== 'string') return fallback;
  return input.trim().slice(0, maxLen);
}

/**
 * Strictly allows ONLY official PayPal payment URLs (https://paypal.me/... or https://www.paypal.com/...)
 * to prevent open-redirect or phishing URL injection.
 */
export function sanitizePaypalUrl(input: unknown): string {
  const str = String(input ?? '').trim();
  if (!str) return '';
  try {
    const parsed = new URL(str);
    if (parsed.protocol !== 'https:') return '';
    const host = parsed.hostname.toLowerCase();
    if (host === 'paypal.me' || host === 'www.paypal.me' || host === 'paypal.com' || host === 'www.paypal.com') {
      return parsed.toString().slice(0, 300);
    }
    return '';
  } catch {
    return '';
  }
}

export function mergePaymentSettings(raw: unknown): PaymentSettingsConfig {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Partial<PaymentSettingsConfig>;
  const d = DEFAULT_PAYMENT_SETTINGS;

  const pp = (src.paypal && typeof src.paypal === 'object' ? src.paypal : {}) as Partial<
    PaymentSettingsConfig['paypal']
  >;
  const bank = (src.bankTransfer && typeof src.bankTransfer === 'object'
    ? src.bankTransfer
    : {}) as Partial<PaymentSettingsConfig['bankTransfer']>;
  const custom = (src.customQr && typeof src.customQr === 'object'
    ? src.customQr
    : {}) as Partial<PaymentSettingsConfig['customQr']>;
  const card = (src.card && typeof src.card === 'object' ? src.card : {}) as Partial<
    PaymentSettingsConfig['card']
  >;

  const paypal = {
    enabled: pp.enabled ?? d.paypal.enabled,
    label: cleanText(pp.label, d.paypal.label, 60) || d.paypal.label,
    subtitle: cleanText(pp.subtitle, d.paypal.subtitle, 140),
    accountName: cleanText(pp.accountName, d.paypal.accountName, 100),
    paypalEmail: cleanText(pp.paypalEmail, d.paypal.paypalEmail, 120),
    paypalHandle: cleanText(pp.paypalHandle, d.paypal.paypalHandle, 60),
    paypalLink: sanitizePaypalUrl(pp.paypalLink ?? d.paypal.paypalLink),
    qrImageUrl: sanitizeImageUrl(pp.qrImageUrl, '', true),
    instructions: cleanText(pp.instructions, d.paypal.instructions, 500),
  };

  const bankTransfer = {
    enabled: bank.enabled ?? d.bankTransfer.enabled,
    label: cleanText(bank.label, d.bankTransfer.label, 60) || d.bankTransfer.label,
    subtitle: cleanText(bank.subtitle, d.bankTransfer.subtitle, 140),
    bankName: cleanText(bank.bankName, d.bankTransfer.bankName, 120),
    accountHolder: cleanText(bank.accountHolder, d.bankTransfer.accountHolder, 120),
    accountNumber: cleanText(bank.accountNumber, d.bankTransfer.accountNumber, 80),
    routingOrSwift: cleanText(bank.routingOrSwift, d.bankTransfer.routingOrSwift, 80),
    branchName: cleanText(bank.branchName, d.bankTransfer.branchName, 120),
    qrImageUrl: sanitizeImageUrl(bank.qrImageUrl, '', true),
    transferMemoTemplate:
      cleanText(bank.transferMemoTemplate, d.bankTransfer.transferMemoTemplate, 80) ||
      d.bankTransfer.transferMemoTemplate,
    instructions: cleanText(bank.instructions, d.bankTransfer.instructions, 500),
  };

  const customQr = {
    enabled: custom.enabled ?? d.customQr.enabled,
    label: cleanText(custom.label, d.customQr.label, 60) || d.customQr.label,
    subtitle: cleanText(custom.subtitle, d.customQr.subtitle, 140),
    providerName: cleanText(custom.providerName, d.customQr.providerName, 80),
    accountHolder: cleanText(custom.accountHolder, d.customQr.accountHolder, 120),
    accountIdentifier: cleanText(custom.accountIdentifier, d.customQr.accountIdentifier, 120),
    qrImageUrl: sanitizeImageUrl(custom.qrImageUrl, '', true),
    instructions: cleanText(custom.instructions, d.customQr.instructions, 500),
  };

  const cardCfg = {
    enabled: card.enabled ?? d.card.enabled,
    label: cleanText(card.label, d.card.label, 60) || d.card.label,
    subtitle: cleanText(card.subtitle, d.card.subtitle, 140),
    note: cleanText(card.note, d.card.note, 260),
  };

  // Ensure at least one method remains enabled so checkout is never deadlocked
  if (!paypal.enabled && !bankTransfer.enabled && !customQr.enabled && !cardCfg.enabled) {
    paypal.enabled = true;
  }

  let defaultMethodId: PaymentMethodId = VALID_METHODS.includes(
    src.defaultMethodId as PaymentMethodId
  )
    ? (src.defaultMethodId as PaymentMethodId)
    : d.defaultMethodId;

  const isEnabled = (id: PaymentMethodId) => {
    if (id === 'paypal_qr') return paypal.enabled;
    if (id === 'bank_transfer') return bankTransfer.enabled;
    if (id === 'custom_qr') return customQr.enabled;
    return cardCfg.enabled;
  };
  if (!isEnabled(defaultMethodId)) {
    defaultMethodId =
      VALID_METHODS.find((m) => isEnabled(m)) || 'paypal_qr';
  }

  return {
    defaultMethodId,
    requirePaymentProof: Boolean(src.requirePaymentProof ?? d.requirePaymentProof),
    checkoutNotice: cleanText(src.checkoutNotice, d.checkoutNotice, 320),
    paypal,
    bankTransfer,
    customQr,
    card: cardCfg,
    internalAdminNote: cleanText(src.internalAdminNote, d.internalAdminNote, 600),
  };
}

/**
 * Strips disabled payment methods and internal admin notes before sending to Checkout / Receipt UI.
 */
export function toPublicCheckoutPaymentConfig(
  cfg: PaymentSettingsConfig
): PublicCheckoutPaymentConfig {
  return {
    defaultMethodId: cfg.defaultMethodId,
    requirePaymentProof: cfg.requirePaymentProof,
    checkoutNotice: cfg.checkoutNotice,
    ...(cfg.paypal.enabled ? { paypal: { ...cfg.paypal } } : {}),
    ...(cfg.bankTransfer.enabled ? { bankTransfer: { ...cfg.bankTransfer } } : {}),
    ...(cfg.customQr.enabled ? { customQr: { ...cfg.customQr } } : {}),
    ...(cfg.card.enabled ? { card: { ...cfg.card } } : {}),
  };
}

export function formatPaymentMethodLabel(method: string, last4?: string): string {
  switch (method) {
    case 'paypal_qr':
    case 'paypal':
      return 'PayPal / PayPal QR';
    case 'bank_transfer':
      return 'Bank Transfer / QR';
    case 'custom_qr':
      return 'Instant Wallet / QR';
    case 'card':
      return last4 ? `Card •••• ${last4}` : 'Credit / Debit Card';
    case 'apple_pay':
      return 'Apple Pay';
    case 'shop_pay':
      return 'Shop Pay';
    default:
      return method || 'Payment';
  }
}

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; badgeClass: string }
> = {
  AWAITING_PAYMENT: {
    label: 'Awaiting Payment',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
  },
  PROOF_SUBMITTED: {
    label: 'Proof Submitted',
    badgeClass: 'bg-[#00E5FF]/15 text-[#00E5FF] border-[#00E5FF]/40',
  },
  PAID: {
    label: 'Payment Verified',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
  },
  REFUNDED: {
    label: 'Refunded',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-400/40',
  },
};
