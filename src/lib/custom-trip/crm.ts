import 'server-only';
import { buildCrmWebsiteLeadPayload } from '@/lib/website-lead-payload';
import { formatDay, formatMoney } from './pricing';
import type { TripCatalog, TripQuote, TripSelection } from './types';

const CRM_BASE = (process.env.CRM_API_URL || 'https://crm.aapkatourism.com').replace(/\/$/, '');
const TIMEOUT_MS = 12000;
const CATALOG_FRESH_MS = 5 * 60 * 1000;

export type CrmResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string };

let lastCatalog: TripCatalog | null = null;
let lastCatalogAt = 0;

function apiKey(): string | null {
  return process.env.WEBSITE_API_KEY?.trim() || null;
}

async function crmFetch<T>(path: string, init: RequestInit): Promise<CrmResult<T>> {
  const key = apiKey();
  if (!key) return { ok: false, status: 500, error: 'WEBSITE_API_KEY is not configured' };
  try {
    const res = await fetch(`${CRM_BASE}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', 'x-api-key': key, ...(init.headers ?? {}) },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const text = await res.text();
    let body: unknown = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      return { ok: false, status: 502, error: 'The CRM returned an invalid response' };
    }
    if (!res.ok) {
      const error = (body as { error?: string } | null)?.error;
      return { ok: false, status: res.status, error: error || `The CRM returned ${res.status}` };
    }
    return { ok: true, data: body as T };
  } catch (error) {
    return { ok: false, status: 502, error: error instanceof Error ? error.message : 'Could not reach the CRM' };
  }
}

function isCatalog(value: unknown): value is TripCatalog {
  const row = value as Partial<TripCatalog> | null;
  return Boolean(row && Array.isArray(row.hotels) && Array.isArray(row.activities) && Array.isArray(row.routes) && Array.isArray(row.visas));
}

export async function fetchTripCatalog(): Promise<TripCatalog | null> {
  if (process.env.NEXT_PHASE === 'phase-production-build') return null;
  if (lastCatalog && Date.now() - lastCatalogAt < CATALOG_FRESH_MS) return lastCatalog;
  const result = await crmFetch<TripCatalog>('/api/website/trip-builder/catalog', { method: 'GET', cache: 'no-store' });
  if (result.ok && isCatalog(result.data)) {
    lastCatalog = result.data;
    lastCatalogAt = Date.now();
    return result.data;
  }
  if (!result.ok) console.error('[custom-trip] catalog:', result.status, result.error);
  return lastCatalog;
}

export async function quoteTrip(selection: TripSelection): Promise<CrmResult<TripQuote>> {
  const result = await crmFetch<{ quote?: TripQuote }>('/api/website/trip-builder/quote', {
    method: 'POST',
    body: JSON.stringify(selection),
    cache: 'no-store',
  });
  if (!result.ok) return result;
  if (!result.data.quote) return { ok: false, status: 502, error: 'The CRM did not return a price' };
  return { ok: true, data: result.data.quote };
}

export interface TripContact {
  name: string;
  whatsapp: string;
  email: string;
  nationality: string;
  notes: string;
}

function tripMessage(quote: TripQuote, selection: TripSelection, contact: TripContact): string {
  const travellers = [
    `${selection.adults} adult${selection.adults === 1 ? '' : 's'}`,
    selection.children ? `${selection.children} child${selection.children === 1 ? '' : 'ren'}` : '',
    selection.infants ? `${selection.infants} infant${selection.infants === 1 ? '' : 's'}` : '',
  ]
    .filter(Boolean)
    .join(', ');
  const lines = quote.lines.map((line) => `• ${line.title} — ${line.detail} — ${formatMoney(line.amount, quote.currency)}`);
  return [
    'Custom package built on the website',
    `Dates: ${formatDay(quote.startDate)} → ${formatDay(quote.endDate)} (${quote.nights} night${quote.nights === 1 ? '' : 's'})`,
    `Travellers: ${travellers}`,
    '',
    ...(lines.length ? lines : ['• No services picked yet: the customer wants help planning']),
    '',
    `Website price: ${formatMoney(quote.total, quote.currency)}`,
    selection.hotel ? '' : 'Hotel: customer will arrange their own stay or wants suggestions',
    contact.notes ? `Customer notes: ${contact.notes}` : '',
  ]
    .filter((line, index, all) => line !== '' || (all[index - 1] ?? '') !== '')
    .join('\n')
    .trim();
}

export async function sendTripLead(
  quote: TripQuote,
  selection: TripSelection,
  contact: TripContact,
  hotelArea: string | null
): Promise<CrmResult<{ reference: string | null; updated: boolean }>> {
  const payload = buildCrmWebsiteLeadPayload({
    full_name_as_per_passport: contact.name,
    whatsapp_number: contact.whatsapp,
    email_id: contact.email,
    nationality: contact.nationality,
    check_in_date: quote.startDate,
    check_out_date: quote.endDate,
    total_nights: quote.nights,
    total_travelers: quote.travellers,
    adults: selection.adults,
    children_count: selection.children,
    infant_count: selection.infants,
    need_dubai_visa: Boolean(selection.visaId),
    preferred_location: hotelArea ?? '',
    full_package_budget: quote.total,
  });
  payload.enquiry_message = tripMessage(quote, selection, contact);
  const result = await crmFetch<{ reference?: string | null; updated?: boolean }>('/api/website/leads', {
    method: 'POST',
    body: JSON.stringify(payload),
    cache: 'no-store',
  });
  if (!result.ok) return result;
  return { ok: true, data: { reference: result.data.reference ?? null, updated: result.data.updated === true } };
}
