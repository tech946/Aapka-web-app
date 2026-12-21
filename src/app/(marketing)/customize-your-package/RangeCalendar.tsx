'use client';

import { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { addDaysIso, isoOf, isoToday } from '@/components/site/ui/Calendar';
import { formatDay } from '@/lib/custom-trip/pricing';

const WEEK = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const MONTH = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' });

function monthDays(year: number, month: number): (string | null)[] {
  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  return [...Array.from({ length: lead }, () => null), ...Array.from({ length: count }, (_, index) => isoOf(new Date(year, month, index + 1)))];
}

export default function RangeCalendar({
  start,
  end,
  maxNights,
  onChange,
}: {
  start: string;
  end: string;
  maxNights: number;
  onChange: (range: { start: string; end: string }) => void;
}) {
  const floor = addDaysIso(isoToday(), 1);
  const anchor = new Date(`${start || floor}T00:00:00`);
  const [view, setView] = useState({ year: anchor.getFullYear(), month: anchor.getMonth() });
  const today = new Date();
  const atFirstMonth = view.year === today.getFullYear() && view.month <= today.getMonth();

  const shift = (step: number) =>
    setView((current) => {
      const next = new Date(current.year, current.month + step, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });

  const pick = (iso: string) => {
    if (!start || end || iso <= start) {
      onChange({ start: iso, end: '' });
      return;
    }
    const limit = addDaysIso(start, maxNights);
    onChange({ start, end: iso > limit ? limit : iso });
  };

  return (
    <div className="cb-range">
      <p className="cb-range__head">
        <CalendarDays aria-hidden="true" />
        <span>
          {start ? formatDay(start) : 'Arrival date'} – {end ? formatDay(end) : 'Departure date'}
        </span>
      </p>
      <div className="cb-range__nav">
        <button type="button" aria-label="Previous month" disabled={atFirstMonth} onClick={() => shift(-1)}>
          <ChevronLeft aria-hidden="true" />
        </button>
        <b>{MONTH.format(new Date(view.year, view.month, 1))}</b>
        <button type="button" aria-label="Next month" onClick={() => shift(1)}>
          <ChevronRight aria-hidden="true" />
        </button>
      </div>
      <div className="cb-range__grid" role="grid">
        {WEEK.map((day) => (
          <span key={day} className="cb-range__week">
            {day}
          </span>
        ))}
        {monthDays(view.year, view.month).map((iso, index) => {
          if (!iso) return <span key={`blank-${index}`} />;
          const disabled = iso < floor;
          const edge = iso === start || iso === end;
          const inside = Boolean(start && end && iso > start && iso < end);
          return (
            <button
              key={iso}
              type="button"
              disabled={disabled}
              className={'cb-range__day' + (edge ? ' is-edge' : '') + (inside ? ' is-inside' : '') + (iso === start && end ? ' is-start' : '') + (iso === end ? ' is-end' : '')}
              aria-pressed={edge}
              onClick={() => pick(iso)}
            >
              {Number(iso.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
}
