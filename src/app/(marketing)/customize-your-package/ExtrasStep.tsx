'use client';

import { useMemo, type ReactNode } from 'react';
import { CarFront, Footprints, PlaneLanding, PlaneTakeoff, ShieldCheck, Stamp } from 'lucide-react';
import Select from '@/components/site/ui/Select';
import { formatMoney } from '@/lib/custom-trip/pricing';
import type { TripCatalog } from '@/lib/custom-trip/types';
import { Choice, Note } from './bits';
import { NO_VISA, VISA_REQUEST, hotelAreaOf, routeFor, type DraftPatch, type TransferPlan, type TripDraft } from './draft';

type Props = { catalog: TripCatalog; draft: TripDraft; update: (patch: DraftPatch) => void };

type Leg = 'arrival' | 'departure';

const PLANS: { plan: TransferPlan; title: string; text: string; icon: ReactNode; legs: Leg[] }[] = [
  { plan: 'both', title: 'Airport pickup and drop-off', text: 'A driver meets you when you land and takes you back', icon: <CarFront />, legs: ['arrival', 'departure'] },
  { plan: 'arrival', title: 'Airport pickup only', text: 'Airport to your hotel when you arrive', icon: <PlaneLanding />, legs: ['arrival'] },
  { plan: 'departure', title: 'Airport drop-off only', text: 'Your hotel to the airport when you leave', icon: <PlaneTakeoff />, legs: ['departure'] },
  { plan: 'none', title: "I'll arrange my own", text: 'Taxi, metro or your own car', icon: <Footprints />, legs: [] },
];

export function TransfersQuestion({ catalog, draft, update }: Props) {
  const hotelArea = hotelAreaOf(catalog, draft);

  const areas = useMemo(
    () =>
      Array.from(new Set(catalog.routes.flatMap((route) => [route.fromAirport ? route.to : route.from, route.toAirport ? route.from : route.to]).filter((name) => !/airport/i.test(name)))).sort(),
    [catalog.routes]
  );

  const arrival = draft.arrivalRouteId ? catalog.routes.find((route) => route.id === draft.arrivalRouteId) ?? null : null;
  const departure = draft.departureRouteId ? catalog.routes.find((route) => route.id === draft.departureRouteId) ?? null : null;
  const chosenArea = arrival?.to ?? departure?.from ?? hotelArea ?? '';

  const routesForArea = (area: string) => ({
    arrivalRouteId: routeFor(catalog.routes, 'arrival', area)?.id ?? null,
    departureRouteId: routeFor(catalog.routes, 'departure', area)?.id ?? null,
  });

  const choosePlan = (plan: TransferPlan) => update({ transferPlan: plan, ...(chosenArea ? routesForArea(chosenArea) : {}) });

  const priceOf = (legs: Leg[]) => {
    if (!legs.length || !chosenArea) return null;
    const routes = routesForArea(chosenArea);
    const amounts = legs.map((leg) => catalog.routes.find((route) => route.id === (leg === 'arrival' ? routes.arrivalRouteId : routes.departureRouteId))?.price ?? 0);
    return amounts.every((amount) => amount > 0) ? amounts.reduce((sum, amount) => sum + amount, 0) : null;
  };

  const needsArea = draft.transferPlan !== null && draft.transferPlan !== 'none';

  return (
    <>
      <div className="cb-choices" role="radiogroup" aria-label="Airport transfers">
        {PLANS.map((item) => {
          const price = priceOf(item.legs);
          return (
            <Choice
              key={item.plan}
              icon={item.icon}
              title={item.title}
              text={item.text}
              aside={price ? <b>{formatMoney(price, catalog.currency)}</b> : undefined}
              selected={draft.transferPlan === item.plan}
              onSelect={() => choosePlan(item.plan)}
            />
          );
        })}
      </div>

      {needsArea && areas.length ? (
        <div className="cb-area">
          <span className="cb-label">Where are you staying?</span>
          <Select
            value={chosenArea}
            onChange={(area) => update(routesForArea(area))}
            options={areas.map((area) => ({ value: area, label: area }))}
            placeholder="Choose your hotel area"
            searchable={areas.length > 8}
            searchPlaceholder="Search areas"
            aria-label="Hotel area"
          />
        </div>
      ) : null}

      {needsArea && !areas.length ? <Note>Our expert will add your airport transfers to the quote.</Note> : null}
    </>
  );
}

export function VisaQuestion({ catalog, draft, update }: Props) {
  const travellers = draft.adults + draft.children + draft.infants;
  return (
    <>
      <div className="cb-choices" role="radiogroup" aria-label="UAE visa">
        {catalog.visas.map((visa) => (
          <Choice
            key={visa.id}
            icon={<Stamp />}
            title={visa.name}
            text={`${formatMoney(visa.adult, catalog.currency)} per adult${draft.children && visa.child ? ` · ${formatMoney(visa.child, catalog.currency)} per child` : ''}`}
            aside={<b>{formatMoney(visa.adult * draft.adults + visa.child * draft.children + visa.infant * draft.infants, catalog.currency)}</b>}
            selected={draft.visaChoice === visa.id}
            onSelect={() => update({ visaChoice: visa.id })}
          />
        ))}
        {catalog.visas.length === 0 ? (
          <Choice icon={<Stamp />} title="Yes, I need a visa" text="Our expert will add it to your quote" selected={draft.visaChoice === VISA_REQUEST} onSelect={() => update({ visaChoice: VISA_REQUEST })} />
        ) : null}
        <Choice icon={<ShieldCheck />} title="No, I don't need a visa" text="I already have one or get a visa on arrival" selected={draft.visaChoice === NO_VISA} onSelect={() => update({ visaChoice: NO_VISA })} />
      </div>
      {catalog.visas.length ? (
        <Note>
          Visa prices are per traveller. The total covers all {travellers} traveller{travellers === 1 ? '' : 's'}.
        </Note>
      ) : null}
    </>
  );
}
