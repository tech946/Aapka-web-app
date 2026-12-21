'use client';

import { useMemo } from 'react';
import { Check, Moon, MoonStar, Sunrise, Sun, Sunset } from 'lucide-react';
import { TRIP_LIMITS } from '@/lib/custom-trip/pricing';
import { Choice, Counter, Note } from './bits';
import RangeCalendar from './RangeCalendar';
import { nightsBetween, type DraftPatch, type TripDraft } from './draft';

type Props = { draft: TripDraft; update: (patch: DraftPatch) => void };

const MONTH_SHORT = new Intl.DateTimeFormat('en-GB', { month: 'short' });

function upcomingMonths(count: number): { value: string; month: string; year: number }[] {
  const now = new Date();
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() + index, 1);
    return {
      value: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
      month: MONTH_SHORT.format(date),
      year: date.getFullYear(),
    };
  });
}

export function PeopleQuestion({ draft, update }: Props) {
  return (
    <div className="cb-list">
      <Counter label="Adults" hint="12 years and over" value={draft.adults} min={1} max={TRIP_LIMITS.maxAdults} onChange={(adults) => update({ adults })} />
      <Counter label="Children" hint="2 to 11 years" value={draft.children} max={TRIP_LIMITS.maxChildren} onChange={(children) => update({ children })} />
      <Counter label="Infants" hint="Under 2 years" value={draft.infants} max={TRIP_LIMITS.maxInfants} onChange={(infants) => update({ infants })} />
    </div>
  );
}

export function WhenQuestion({ draft, update }: Props) {
  const months = useMemo(() => upcomingMonths(12), []);
  const nights = nightsBetween(draft.startDate, draft.endDate);

  return (
    <>
      <div className="cb-toggle">
        <div className="cb-toggle__pill" role="radiogroup" aria-label="How to choose dates">
          {(
            [
              ['flexible', 'Flexible'],
              ['calendar', 'Calendar'],
            ] as const
          ).map(([mode, label]) => {
            const on = draft.dateMode === mode;
            return (
              <button key={mode} type="button" role="radio" aria-checked={on} className={on ? 'is-on' : ''} onClick={() => update({ dateMode: mode })}>
                {on ? <Check aria-hidden="true" /> : null}
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {draft.dateMode === 'flexible' ? (
        <>
          <Note>Pick the month you would like to travel in.</Note>
          <div className="cb-months" role="radiogroup" aria-label="Travel month">
            {months.map((item) => {
              const on = draft.month === item.value;
              return (
                <button key={item.value} type="button" role="radio" aria-checked={on} className={'cb-month' + (on ? ' is-on' : '')} onClick={() => update({ month: item.value })}>
                  <b>{item.month}</b>
                  <small>{item.year}</small>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <RangeCalendar
            start={draft.startDate}
            end={draft.endDate}
            maxNights={TRIP_LIMITS.maxNights}
            onChange={({ start, end }) => update({ startDate: start, endDate: end, ...(start && end ? { nights: nightsBetween(start, end) } : {}) })}
          />
          {nights ? (
            <p className="cb-range__sum">
              {nights} night{nights === 1 ? '' : 's'} · {nights + 1} days
            </p>
          ) : null}
        </>
      )}
    </>
  );
}

const NIGHT_CHOICES = [
  { nights: 3, title: '3 nights', text: 'A quick city break', icon: <Sunrise /> },
  { nights: 4, title: '4 nights', text: 'The city, the desert and the sea', icon: <Sun /> },
  { nights: 5, title: '5 nights', text: 'Room for a few more experiences', icon: <Sunset /> },
  { nights: 7, title: '7 nights', text: 'See it all at an easy pace', icon: <MoonStar /> },
];

export function NightsQuestion({ draft, update }: Props) {
  const custom = !NIGHT_CHOICES.some((choice) => choice.nights === draft.nights);
  return (
    <div className="cb-choices" role="radiogroup" aria-label="Nights">
      {NIGHT_CHOICES.map((choice) => (
        <Choice key={choice.nights} icon={choice.icon} title={choice.title} text={choice.text} selected={draft.nights === choice.nights} onSelect={() => update({ nights: choice.nights })} />
      ))}
      <div className={'cb-choice cb-choice--static' + (custom ? ' is-on' : '')}>
        <span className="cb-choice__icon" aria-hidden="true">
          <Moon />
        </span>
        <span className="cb-choice__text">
          <b>Something else</b>
          <small>Choose any number of nights</small>
        </span>
        <span className="cb-choice__aside">
          <Counter label="Nights" value={draft.nights} min={TRIP_LIMITS.minNights} max={TRIP_LIMITS.maxNights} onChange={(nights) => update({ nights })} />
        </span>
      </div>
    </div>
  );
}
