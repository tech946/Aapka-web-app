import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { sendWebsiteLead } from '@/lib/crm-leads';
import { fetchPackageTypes } from '@/lib/quote-request/package-types';
import { QUOTE_LIMITS, normalizeWhatsapp, quoteMessage, validateQuote, type QuoteCountryId, type QuoteInput } from '@/lib/quote-request/quote';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 10;
const visitors = new Map<string, { count: number; resetAt: number }>();

function withinLimit(req: NextRequest): boolean {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown';
  const now = Date.now();
  if (visitors.size > 5000) visitors.forEach((entry, key) => entry.resetAt < now && visitors.delete(key));
  const entry = visitors.get(ip);
  if (!entry || entry.resetAt < now) {
    visitors.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  entry.count += 1;
  return entry.count <= MAX_PER_WINDOW;
}

function text(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function readQuote(body: Record<string, unknown>): QuoteInput {
  const country: QuoteCountryId = body.country === 'in' || body.country === 'other' ? body.country : 'ae';
  return {
    name: text(body.name, QUOTE_LIMITS.name).replace(/\s+/g, ' '),
    country,
    whatsapp: text(body.whatsapp, 32),
    email: text(body.email, QUOTE_LIMITS.email),
    adults: Number(body.adults),
    children: Number(body.children ?? 0),
    packageType: text(body.packageType, QUOTE_LIMITS.packageType).replace(/\s+/g, ' '),
    nights: Number(body.nights),
    note: text(body.note, QUOTE_LIMITS.note),
  };
}

async function saveCopy(quote: QuoteInput, phone: string, message: string): Promise<string | null> {
  const [firstName, ...rest] = quote.name.split(' ');
  try {
    const { data, error } = await supabaseAdmin
      .from('contact_queries')
      .insert({ first_name: firstName, last_name: rest.join(' ') || '-', email: quote.email, phone, message, status: 'new' })
      .select('id')
      .single();
    if (error) throw new Error(error.message);
    return data.id as string;
  } catch (error) {
    console.error('[quote-request] copy not saved:', error instanceof Error ? error.message : error);
    return null;
  }
}

async function markSent(id: string, reference: string | null, assigneeName: string | null): Promise<void> {
  const now = new Date().toISOString();
  try {
    const { error } = await supabaseAdmin
      .from('contact_queries')
      .update({ crm_lead_reference: reference, crm_assignee_name: assigneeName, pushed_to_crm_at: now, updated_at: now, status: 'contacted' })
      .eq('id', id);
    if (error) throw new Error(error.message);
  } catch (error) {
    console.error('[quote-request] CRM lead sent but copy not marked:', reference, error instanceof Error ? error.message : error);
  }
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Your details are missing' }, { status: 400 });

  const quote = readQuote(body);
  const errors = validateQuote(quote);
  const phone = normalizeWhatsapp(quote.country, quote.whatsapp);
  if (Object.keys(errors).length || !phone) {
    return NextResponse.json({ error: 'Please check the highlighted fields', errors }, { status: 400 });
  }

  if (!withinLimit(req)) {
    return NextResponse.json({ error: 'Too many requests. Please try again in a few minutes or message us on WhatsApp.' }, { status: 429 });
  }

  const packageTypes = await fetchPackageTypes();
  const packageLabel = packageTypes.find((option) => option.value === quote.packageType)?.label ?? quote.packageType;
  const message = quoteMessage(quote, packageLabel);

  const copyId = await saveCopy(quote, phone, message);
  const crm = await sendWebsiteLead({
    fullName: quote.name,
    phone,
    email: quote.email,
    trip: { adults: quote.adults, children: quote.children, nights: quote.nights, packageType: quote.packageType, message },
  });

  if (crm.ok) {
    if (copyId) await markSent(copyId, crm.reference, crm.assigneeName);
    return NextResponse.json({ success: true });
  }

  console.error('[quote-request] CRM lead failed:', crm.status, crm.error, copyId ? 'left for manual push' : 'and no copy was saved');
  if (copyId) return NextResponse.json({ success: true });
  return NextResponse.json({ error: 'We could not send your request. Please try again or message us on WhatsApp.' }, { status: 502 });
}
