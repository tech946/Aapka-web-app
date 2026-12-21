'use client';

import type { ReactNode } from 'react';
import { Building2, CarFront, Sparkles, Stamp } from 'lucide-react';
import { formatMoney } from '@/lib/custom-trip/pricing';
import type { QuoteSection, TripQuote } from '@/lib/custom-trip/types';
import type { TripDraft } from './draft';

const SECTION_ICON: Record<QuoteSection, ReactNode> = {
  hotel: <Building2 />,
  activity: <Sparkles />,
  transfer: <CarFront />,
  visa: <Stamp />,
};

export default function TripSummary({ quote, draft }: { quote: TripQuote; draft: TripDraft }) {
  const payers = draft.adults + draft.children;
  return (
    <div>
      {quote.lines.length ? (
        <ul className="cb-summary__lines">
          {quote.lines.map((line) => (
            <li key={line.key}>
              <span className="cb-summary__icon" aria-hidden="true">
                {SECTION_ICON[line.section]}
              </span>
              <span className="cb-summary__text">
                <b>{line.title}</b>
                <small>{line.detail}</small>
              </span>
              <span className="cb-summary__amount">{formatMoney(line.amount, quote.currency)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="cb-summary__empty">You left the details to us. Our travel expert will suggest hotels, experiences and transfers for your dates.</p>
      )}

      <div className="cb-summary__total">
        <span>
          Total
          {quote.total > 0 && payers > 1 ? <small>{formatMoney(Math.round(quote.total / payers), quote.currency)} per person approx.</small> : null}
        </span>
        <b>{formatMoney(quote.total, quote.currency)}</b>
      </div>
    </div>
  );
}
