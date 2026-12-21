import { NextRequest, NextResponse } from 'next/server';
import { CUSTOM_PACKAGE_LIVE } from '@/lib/custom-trip/live';
import { quoteTrip } from '@/lib/custom-trip/crm';
import type { TripSelection } from '@/lib/custom-trip/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!CUSTOM_PACKAGE_LIVE) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const selection = (await req.json().catch(() => null)) as TripSelection | null;
  if (!selection) return NextResponse.json({ error: 'Send the trip to price' }, { status: 400 });
  const result = await quoteTrip(selection);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ quote: result.data });
}
