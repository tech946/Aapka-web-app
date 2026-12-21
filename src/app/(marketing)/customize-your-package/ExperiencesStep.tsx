'use client';

import { useMemo, useState } from 'react';
import { Clock, Search, Sparkles } from 'lucide-react';
import { TRANSFER_LABEL, TRIP_LIMITS, experiencePrice, formatMoney } from '@/lib/custom-trip/pricing';
import type { CatalogActivity, CatalogOption, TripCatalog, TripTransfer } from '@/lib/custom-trip/types';
import { Box, Empty, Note, Thumb, Tick, duration } from './bits';
import type { DraftPatch, ExperiencePick, TripDraft } from './draft';

const PAGE = 12;
const TRANSFER_ORDER: TripTransfer[] = ['shared', 'none', 'private'];

function transfersOf(option: CatalogOption): TripTransfer[] {
  const allowed = TRANSFER_ORDER.filter((transfer) => option.transfers.includes(transfer));
  return allowed.length ? allowed : ['none'];
}

function pickFor(option: CatalogOption): ExperiencePick {
  return { optionId: option.id, transfer: transfersOf(option)[0] };
}

function Configure({
  activity,
  pick,
  draft,
  currency,
  onChange,
}: {
  activity: CatalogActivity;
  pick: ExperiencePick;
  draft: TripDraft;
  currency: string;
  onChange: (pick: ExperiencePick) => void;
}) {
  const option = activity.options.find((item) => item.id === pick.optionId) ?? activity.options[0];
  const transfers = transfersOf(option);
  const total = experiencePrice(option, pick.transfer, draft.adults, draft.children, draft.infants);

  return (
    <div className="cb-expand">
      {activity.options.length > 1 ? (
        <div className="cb-mini" role="radiogroup" aria-label={`${activity.name} option`}>
          {activity.options.map((item) => {
            const on = item.id === option.id;
            return (
              <button key={item.id} type="button" role="radio" aria-checked={on} className={'cb-mini__row' + (on ? ' is-on' : '')} onClick={() => onChange(pickFor(item))}>
                <span className="cb-dot" aria-hidden="true" />
                <span className="cb-mini__text">
                  <b>{item.title}</b>
                  {duration(item.durationMinutes) ? <small>{duration(item.durationMinutes)}</small> : null}
                </span>
                <em>{formatMoney(item.adult, currency)}</em>
              </button>
            );
          })}
        </div>
      ) : null}

      {transfers.length > 1 || transfers[0] !== 'none' ? (
        <div className="cb-segment" role="radiogroup" aria-label={`${activity.name} transfer`}>
          {transfers.map((transfer) => {
            const on = pick.transfer === transfer;
            const perPerson = transfer === 'shared' ? option.sharedTransfer : transfer === 'private' ? option.privateTransfer : 0;
            return (
              <button key={transfer} type="button" role="radio" aria-checked={on} className={on ? 'is-on' : ''} onClick={() => onChange({ optionId: option.id, transfer })}>
                <b>{TRANSFER_LABEL[transfer].replace(' transfer', '')}</b>
                <small>{perPerson ? `+${formatMoney(perPerson, currency)} pp` : 'No extra cost'}</small>
              </button>
            );
          })}
        </div>
      ) : null}

      <p className="cb-expand__total">
        <span>For your group</span>
        <b>{formatMoney(total, currency)}</b>
      </p>
    </div>
  );
}

export default function ExperiencesStep({ catalog, draft, update }: { catalog: TripCatalog; draft: TripDraft; update: (patch: DraftPatch) => void }) {
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);
  const picked = Object.keys(draft.picks).length;

  const activities = useMemo(() => {
    const term = query.trim().toLowerCase();
    return catalog.activities.filter((activity) => !term || activity.name.toLowerCase().includes(term) || activity.area?.toLowerCase().includes(term) || activity.summary?.toLowerCase().includes(term));
  }, [catalog.activities, query]);

  const setPick = (activityId: string, pick: ExperiencePick | null) =>
    update((current) => {
      const picks = { ...current.picks };
      if (pick) picks[activityId] = pick;
      else delete picks[activityId];
      return { picks, experienceAdvice: false };
    });

  if (catalog.activities.length === 0) {
    return <Empty icon={<Sparkles />} title="Experiences are being updated" text="Carry on and our travel expert will add the best experiences for you." />;
  }

  return (
    <>
      <Note>Choose as many as you like.</Note>
      <div className="cb-center">
        <Tick checked={draft.experienceAdvice} label="I'm not sure - advise me" onChange={(experienceAdvice) => update({ experienceAdvice })} />
      </div>

      {catalog.activities.length > 8 ? (
        <div className="cb-filters">
          <label className="cb-search">
            <Search aria-hidden="true" />
            <input type="search" placeholder="Search experiences" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search experiences" />
          </label>
        </div>
      ) : null}

      {activities.length === 0 ? (
        <Empty icon={<Search />} title="Nothing matches" text="Try a different search." />
      ) : (
        <div className="cb-rows">
          {activities.slice(0, shown).map((activity) => {
            const pick = draft.experienceAdvice ? undefined : draft.picks[activity.id];
            const time = duration(activity.durationMinutes ?? activity.options[0]?.durationMinutes ?? null);
            const full = !pick && picked >= TRIP_LIMITS.maxActivities;
            return (
              <div key={activity.id} className={'cb-rowcard' + (pick ? ' is-on' : '')}>
                <button type="button" aria-pressed={Boolean(pick)} disabled={full} className="cb-rowcard__main" onClick={() => setPick(activity.id, pick ? null : pickFor(activity.options[0]))}>
                  <Thumb src={activity.image} alt={activity.name} fallback={<Sparkles />} />
                  <span className="cb-rowcard__text">
                    <b>{activity.name}</b>
                    <small>
                      {time ? (
                        <span>
                          <Clock aria-hidden="true" /> {time}
                        </span>
                      ) : null}
                      {activity.area ? <span>{activity.area}</span> : null}
                    </small>
                    <em>
                      from <strong>{formatMoney(activity.fromAdult, catalog.currency)}</strong> / adult
                    </em>
                  </span>
                  <Box checked={Boolean(pick)} />
                </button>
                {pick ? <Configure activity={activity} pick={pick} draft={draft} currency={catalog.currency} onChange={(next) => setPick(activity.id, next)} /> : null}
              </div>
            );
          })}
        </div>
      )}

      {activities.length > shown ? (
        <button type="button" className="cb-more" onClick={() => setShown((count) => count + PAGE)}>
          Show more experiences
        </button>
      ) : null}
    </>
  );
}
