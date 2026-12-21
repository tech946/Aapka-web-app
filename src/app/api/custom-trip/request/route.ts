import { NextRequest, NextResponse } from 'next/server';
import { CUSTOM_PACKAGE_LIVE } from '@/lib/custom-trip/live';
import { fetchTripCatalog, quoteTrip, sendTripLead, type TripContact } from '@/lib/custom-trip/crm';
import type { TripSelection } from '@/lib/custom-trip/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[\d\s\-()]{7,20}$/;

function field(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function contactOf(raw: unknown): TripContact | string {
  const row = (raw ?? {}) as Record<string, unknown>;
  const contact: TripContact = {
    name: field(row.name, 120),
    whatsapp: field(row.whatsapp, 24),
    email: field(row.email, 160),
    nationality: field(row.nationality, 80),
    notes: field(row.notes, 1500),
  };
  if (contact.name.length < 2) return 'Please enter your full name';
  if (!PHONE_RE.test(contact.whatsapp) || contact.whatsapp.replace(/\D/g, '').length < 7) {
    return 'Please enter a valid WhatsApp number with country code';
  }
  if (contact.email && !EMAIL_RE.test(contact.email)) return 'Please enter a valid email address';
  return contact;
}

export async function POST(req: NextRequest) {
  if (!CUSTOM_PACKAGE_LIVE) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const body = (await req.json().catch(() => null)) as { selection?: TripSelection; contact?: unknown } | null;
  if (!body?.selection) return NextResponse.json({ error: 'Your trip is missing' }, { status: 400 });

  const contact = contactOf(body.contact);
  if (typeof contact === 'string') return NextResponse.json({ error: contact }, { status: 400 });

  const quote = await quoteTrip(body.selection);
  if (!quote.ok) return NextResponse.json({ error: quote.error }, { status: quote.status });

  let hotelArea: string | null = null;
  if (body.selection.hotel) {
    const catalog = await fetchTripCatalog();
    const roomId = body.selection.hotel.roomId;
    hotelArea = catalog?.hotels.find((hotel) => hotel.rooms.some((room) => room.id === roomId))?.area ?? null;
  }

  const lead = await sendTripLead(quote.data, body.selection, contact, hotelArea);
  if (!lead.ok) {
    console.error('[custom-trip] lead:', lead.status, lead.error);
    const busy = lead.status === 429;
    return NextResponse.json(
      { error: busy ? 'We are getting a lot of requests right now. Please try again in a few minutes or message us on WhatsApp.' : 'We could not send your trip. Please try again or message us on WhatsApp.' },
      { status: busy ? 429 : 502 }
    );
  }

  return NextResponse.json({ reference: lead.data.reference, quote: quote.data });
}
