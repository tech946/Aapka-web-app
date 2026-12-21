import type {
  CatalogActivity,
  CatalogOption,
  QuoteLine,
  TripCatalog,
  TripQuote,
  TripSelection,
  TripTransfer,
} from './types';

export const TRIP_LIMITS = {
  minNights: 1,
  maxNights: 30,
  maxAdults: 20,
  maxChildren: 10,
  maxInfants: 6,
  maxRooms: 10,
  maxActivities: 30,
} as const;

export const TRANSFER_LABEL: Record<TripTransfer, string> = {
  none: 'No transfer',
  shared: 'Shared transfer',
  private: 'Private transfer',
};

const MS_PER_DAY = 86_400_000;

function money(value: number): number {
  return Math.round(value * 100) / 100;
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

export function addDays(iso: string, days: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * MS_PER_DAY).toISOString().slice(0, 10);
}

export function formatMoney(value: number, currency = 'AED'): string {
  const digits = Number.isInteger(value) ? 0 : 2;
  return `${currency} ${value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: 2 })}`;
}

const DAY = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export function formatDay(iso: string): string {
  return iso ? DAY.format(new Date(`${iso}T00:00:00Z`)) : '';
}

export function roomsNeeded(adults: number, occupancy: number): number {
  return Math.min(TRIP_LIMITS.maxRooms, Math.max(1, Math.ceil(adults / Math.max(1, occupancy))));
}

export function optionIndex(activities: CatalogActivity[]) {
  const index = new Map<string, { activity: CatalogActivity; option: CatalogOption }>();
  activities.forEach((activity) => activity.options.forEach((option) => index.set(option.id, { activity, option })));
  return index;
}

export function experiencePrice(option: CatalogOption, transfer: TripTransfer, adults: number, children: number, infants: number): number {
  const perPerson = transfer === 'shared' ? option.sharedTransfer : transfer === 'private' ? option.privateTransfer : 0;
  return money(option.adult * adults + option.child * children + option.infant * infants + perPerson * (adults + children));
}

export function priceTrip(catalog: TripCatalog, selection: TripSelection): TripQuote {
  const { adults, children, infants, nights } = selection;
  const lines: QuoteLine[] = [];

  if (selection.hotel) {
    const { roomId, rooms } = selection.hotel;
    const hotel = catalog.hotels.find((item) => item.rooms.some((room) => room.id === roomId));
    const room = hotel?.rooms.find((item) => item.id === roomId);
    if (hotel && room) {
      const childTotal = children > 0 ? room.childNoBed * children * nights : 0;
      lines.push({
        key: `hotel:${room.id}`,
        section: 'hotel',
        title: hotel.name,
        detail: `${plural(rooms, 'room', 'rooms')} · ${room.name} · ${plural(nights, 'night', 'nights')}`,
        amount: money(room.nightly * rooms * nights + childTotal),
      });
    }
  }

  const options = optionIndex(catalog.activities);
  selection.activities.forEach((pick) => {
    const found = options.get(pick.optionId);
    if (!found) return;
    lines.push({
      key: `activity:${found.option.id}`,
      section: 'activity',
      title: found.activity.name,
      detail: `${found.option.title} · ${TRANSFER_LABEL[pick.transfer]}`,
      amount: experiencePrice(found.option, pick.transfer, adults, children, infants),
    });
  });

  (
    [
      ['arrival', selection.arrivalRouteId],
      ['departure', selection.departureRouteId],
    ] as const
  ).forEach(([leg, routeId]) => {
    const route = routeId ? catalog.routes.find((item) => item.id === routeId) : null;
    if (!route) return;
    lines.push({
      key: `transfer:${leg}`,
      section: 'transfer',
      title: leg === 'arrival' ? 'Arrival transfer' : 'Departure transfer',
      detail: `${route.from} → ${route.to}`,
      amount: money(route.price),
    });
  });

  const visa = selection.visaId ? catalog.visas.find((item) => item.id === selection.visaId) : null;
  if (visa) {
    lines.push({
      key: `visa:${visa.id}`,
      section: 'visa',
      title: visa.name,
      detail: `Visa for ${plural(adults + children + infants, 'traveller', 'travellers')}`,
      amount: money(visa.adult * adults + visa.child * children + visa.infant * infants),
    });
  }

  return {
    currency: catalog.currency,
    startDate: selection.startDate,
    endDate: addDays(selection.startDate, nights),
    nights,
    travellers: adults + children + infants,
    lines,
    total: money(lines.reduce((sum, line) => sum + line.amount, 0)),
  };
}
