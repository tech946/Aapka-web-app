import { addDaysIso, isoToday } from '@/components/site/ui/Calendar';
import type { CatalogRoute, TripCatalog, TripSelection, TripTransfer } from '@/lib/custom-trip/types';

export interface ExperiencePick {
  optionId: string;
  transfer: TripTransfer;
}

export type DateMode = 'flexible' | 'calendar';
export type TransferPlan = 'both' | 'arrival' | 'departure' | 'none';

export interface TripDraft {
  adults: number;
  children: number;
  infants: number;
  dateMode: DateMode;
  month: string | null;
  startDate: string;
  endDate: string;
  nights: number;
  roomId: string | null;
  rooms: number;
  hotelAdvice: boolean;
  picks: Record<string, ExperiencePick>;
  experienceAdvice: boolean;
  transferPlan: TransferPlan | null;
  arrivalRouteId: string | null;
  departureRouteId: string | null;
  visaChoice: string | null;
}

export type DraftPatch = Partial<TripDraft> | ((draft: TripDraft) => Partial<TripDraft>);

export type QuestionId = 'people' | 'when' | 'nights' | 'stay' | 'experiences' | 'transfers' | 'visa';

export const NO_VISA = 'none';
export const VISA_REQUEST = 'request';

export function questionsFor(draft: TripDraft): QuestionId[] {
  return ['people', 'when', ...(draft.dateMode === 'flexible' ? (['nights'] as const) : []), 'stay', 'experiences', 'transfers', 'visa'];
}

export function initialDraft(): TripDraft {
  return {
    adults: 2,
    children: 0,
    infants: 0,
    dateMode: 'flexible',
    month: null,
    startDate: '',
    endDate: '',
    nights: 4,
    roomId: null,
    rooms: 1,
    hotelAdvice: false,
    picks: {},
    experienceAdvice: false,
    transferPlan: null,
    arrivalRouteId: null,
    departureRouteId: null,
    visaChoice: null,
  };
}

const MS_PER_DAY = 86_400_000;

export function nightsBetween(start: string, end: string): number {
  if (!start || !end) return 0;
  return Math.max(0, Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / MS_PER_DAY));
}

export function startOf(draft: TripDraft): string {
  const tomorrow = addDaysIso(isoToday(), 1);
  if (draft.dateMode === 'calendar' && draft.startDate) return draft.startDate;
  if (draft.month) {
    const first = `${draft.month}-01`;
    return first < tomorrow ? tomorrow : first;
  }
  return addDaysIso(isoToday(), 30);
}

export function nightsOf(draft: TripDraft): number {
  if (draft.dateMode === 'calendar') return nightsBetween(draft.startDate, draft.endDate) || draft.nights;
  return draft.nights;
}

export function selectionOf(draft: TripDraft): TripSelection {
  const visaId = draft.visaChoice && draft.visaChoice !== NO_VISA && draft.visaChoice !== VISA_REQUEST ? draft.visaChoice : null;
  return {
    startDate: startOf(draft),
    nights: nightsOf(draft),
    adults: draft.adults,
    children: draft.children,
    infants: draft.infants,
    hotel: draft.roomId && !draft.hotelAdvice ? { roomId: draft.roomId, rooms: draft.rooms } : null,
    activities: draft.experienceAdvice ? [] : Object.values(draft.picks).map((pick) => ({ optionId: pick.optionId, transfer: pick.transfer })),
    arrivalRouteId: draft.transferPlan === 'both' || draft.transferPlan === 'arrival' ? draft.arrivalRouteId : null,
    departureRouteId: draft.transferPlan === 'both' || draft.transferPlan === 'departure' ? draft.departureRouteId : null,
    visaId,
  };
}

export function canContinue(question: QuestionId, draft: TripDraft): boolean {
  if (question === 'when') {
    return draft.dateMode === 'flexible' ? Boolean(draft.month) : Boolean(draft.startDate && draft.endDate && nightsBetween(draft.startDate, draft.endDate) >= 1);
  }
  if (question === 'transfers') return draft.transferPlan !== null;
  if (question === 'visa') return draft.visaChoice !== null;
  return true;
}

export function hotelAreaOf(catalog: TripCatalog, draft: TripDraft): string | null {
  if (!draft.roomId || draft.hotelAdvice) return null;
  return catalog.hotels.find((hotel) => hotel.rooms.some((room) => room.id === draft.roomId))?.area ?? null;
}

export function routeFor(routes: CatalogRoute[], leg: 'arrival' | 'departure', area: string | null): CatalogRoute | null {
  const legRoutes = routes.filter((route) => (leg === 'arrival' ? route.fromAirport : route.toAirport));
  const pool = legRoutes.length ? legRoutes : routes;
  if (!area) return null;
  const needle = area.toLowerCase();
  return pool.find((route) => (leg === 'arrival' ? route.to : route.from).toLowerCase() === needle) ?? null;
}

export function travellersText(draft: Pick<TripDraft, 'adults' | 'children' | 'infants'>): string {
  return [
    `${draft.adults} adult${draft.adults === 1 ? '' : 's'}`,
    draft.children ? `${draft.children} child${draft.children === 1 ? '' : 'ren'}` : '',
    draft.infants ? `${draft.infants} infant${draft.infants === 1 ? '' : 's'}` : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

const MONTH_NAME = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export function monthLabel(month: string): string {
  return MONTH_NAME.format(new Date(`${month}-01T00:00:00Z`));
}

export function flexibleNote(draft: TripDraft): string {
  return draft.dateMode === 'flexible' && draft.month ? `Dates are flexible: any time in ${monthLabel(draft.month)}` : '';
}
