import { PHONE_COUNTRIES, type PhoneCountryId } from '@/config/phone-countries';

export type QuoteCountryId = PhoneCountryId | 'other';

export interface PackageTypeOption {
  value: string;
  label: string;
}

export interface QuoteInput {
  name: string;
  country: QuoteCountryId;
  whatsapp: string;
  email: string;
  adults: number;
  children: number;
  packageType: string;
  nights: number;
  note: string;
}

export type QuoteField = 'name' | 'whatsapp' | 'email' | 'adults' | 'children' | 'packageType' | 'nights';
export type QuoteErrors = Partial<Record<QuoteField, string>>;

export const QUOTE_LIMITS = {
  name: 120,
  email: 160,
  packageType: 100,
  note: 1500,
  adults: 100,
  children: 50,
  nights: 60,
} as const;

export const FALLBACK_PACKAGE_TYPES: PackageTypeOption[] = [
  { value: 'customize_packages', label: 'Customize Packages' },
  { value: 'offer_packages', label: 'Offer Packages' },
  { value: 'only_visa', label: 'Only Visa' },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const NATIONAL_RULES: Record<PhoneCountryId, RegExp> = {
  ae: /^[2-9]\d{7,8}$/,
  in: /^[6-9]\d{9}$/,
};

const MAX_PHONE_DIGITS = 17;

export function cleanPhoneInput(raw: string): string {
  const latin = raw.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) & 15)).replace(/[^\d\s+]/g, '').trimStart();
  const plus = latin.startsWith('+') ? '+' : '';
  let digits = 0;
  const rest = latin.replace(/\+/g, '').replace(/\s+/g, ' ').replace(/\d/g, (digit) => (++digits <= MAX_PHONE_DIGITS ? digit : ''));
  return plus + rest;
}

export function normalizeWhatsapp(country: QuoteCountryId, raw: string): string | null {
  const text = raw.trim();
  if (!/^\+?[\d\s\-()]+$/.test(text)) return null;
  let digits = text.replace(/\D/g, '');
  let international = text.startsWith('+');
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
    international = true;
  }

  const candidates = PHONE_COUNTRIES.map((c) => ({ id: c.id, prefix: c.code.slice(1) }));
  const match = international ? candidates.find((c) => digits.startsWith(c.prefix)) : candidates.find((c) => c.id === country);

  if (!match) {
    return international && /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : null;
  }

  const rule = NATIONAL_RULES[match.id];
  const options = international ? [digits.slice(match.prefix.length)] : [digits];
  if (!international && digits.startsWith(match.prefix)) options.push(digits.slice(match.prefix.length));
  const national = options.map((o) => o.replace(/^0+/, '')).find((o) => rule.test(o));
  return national ? `+${match.prefix} ${national}` : null;
}

function wholeBetween(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max;
}

export function validateQuote(input: QuoteInput): QuoteErrors {
  const errors: QuoteErrors = {};
  if (input.name.trim().length < 2) errors.name = 'Enter your full name';
  else if (/\d/.test(input.name) || !/\p{L}/u.test(input.name)) errors.name = 'Use letters only, without numbers';
  if (!normalizeWhatsapp(input.country, input.whatsapp)) {
    errors.whatsapp = input.country === 'other' ? 'Enter the full number starting with + and your country code' : 'Enter a valid WhatsApp number';
  }
  if (!EMAIL_RE.test(input.email.trim())) errors.email = 'Enter a valid email address';
  if (!input.packageType.trim()) errors.packageType = 'Choose a package type';
  if (!wholeBetween(input.adults, 1, QUOTE_LIMITS.adults)) errors.adults = 'Add at least 1 adult';
  if (!wholeBetween(input.children, 0, QUOTE_LIMITS.children)) errors.children = 'Check the number of children';
  if (!wholeBetween(input.nights, 1, QUOTE_LIMITS.nights)) errors.nights = 'Add at least 1 night';
  return errors;
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function quoteMessage(input: QuoteInput, packageLabel: string): string {
  const travellers = [count(input.adults, 'adult', 'adults'), input.children ? count(input.children, 'child', 'children') : ''].filter(Boolean).join(', ');
  return [
    'Quote request from the website',
    `Package type: ${packageLabel}`,
    `Nights: ${input.nights}`,
    `Travellers: ${travellers}`,
    input.note.trim() ? `Note: ${input.note.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}
