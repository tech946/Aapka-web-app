export type TripTransfer = 'none' | 'shared' | 'private';

export interface CatalogRoom {
  id: string;
  name: string;
  occupancy: number;
  bedType: string | null;
  size: string | null;
  nightly: number;
  childNoBed: number;
}

export interface CatalogHotel {
  id: string;
  name: string;
  stars: number;
  area: string | null;
  image: string | null;
  description: string | null;
  amenities: string[];
  fromNightly: number;
  rooms: CatalogRoom[];
}

export interface CatalogOption {
  id: string;
  title: string;
  description: string | null;
  durationMinutes: number | null;
  adult: number;
  child: number;
  infant: number;
  transfers: TripTransfer[];
  sharedTransfer: number;
  privateTransfer: number;
  isDefault: boolean;
}

export interface CatalogActivity {
  id: string;
  name: string;
  summary: string | null;
  kind: string | null;
  area: string | null;
  image: string | null;
  durationMinutes: number | null;
  featured: boolean;
  inclusions: string[];
  fromAdult: number;
  options: CatalogOption[];
}

export interface CatalogRoute {
  id: string;
  from: string;
  to: string;
  fromAirport: boolean;
  toAirport: boolean;
  price: number;
}

export interface CatalogVisa {
  id: string;
  name: string;
  adult: number;
  child: number;
  infant: number;
}

export interface TripCatalog {
  currency: string;
  updatedAt: string;
  hotels: CatalogHotel[];
  activities: CatalogActivity[];
  routes: CatalogRoute[];
  visas: CatalogVisa[];
}

export interface TripActivityPick {
  optionId: string;
  transfer: TripTransfer;
}

export interface TripSelection {
  startDate: string;
  nights: number;
  adults: number;
  children: number;
  infants: number;
  hotel: { roomId: string; rooms: number } | null;
  activities: TripActivityPick[];
  arrivalRouteId: string | null;
  departureRouteId: string | null;
  visaId: string | null;
}

export type QuoteSection = 'hotel' | 'activity' | 'transfer' | 'visa';

export interface QuoteLine {
  key: string;
  section: QuoteSection;
  title: string;
  detail: string;
  amount: number;
}

export interface TripQuote {
  currency: string;
  startDate: string;
  endDate: string;
  nights: number;
  travellers: number;
  lines: QuoteLine[];
  total: number;
}
