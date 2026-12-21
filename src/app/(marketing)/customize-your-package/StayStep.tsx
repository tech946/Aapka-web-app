'use client';

import { useMemo, useState } from 'react';
import { Building2, Search, Users } from 'lucide-react';
import { TRIP_LIMITS, formatMoney, roomsNeeded } from '@/lib/custom-trip/pricing';
import type { CatalogHotel, CatalogRoom, TripCatalog } from '@/lib/custom-trip/types';
import { Counter, Empty, Note, Stars, Thumb, Tick } from './bits';
import type { DraftPatch, TripDraft } from './draft';

const PAGE = 10;
const STAR_FILTERS = [0, 5, 4, 3];

function roomPick(room: CatalogRoom, adults: number) {
  return { roomId: room.id, rooms: roomsNeeded(adults, room.occupancy), hotelAdvice: false };
}

function bestRoom(hotel: CatalogHotel, adults: number): CatalogRoom {
  return hotel.rooms.find((room) => room.occupancy >= Math.min(adults, 2)) ?? hotel.rooms[0];
}

function RoomPicker({ hotel, draft, update, currency }: { hotel: CatalogHotel; draft: TripDraft; update: (patch: DraftPatch) => void; currency: string }) {
  const room = hotel.rooms.find((item) => item.id === draft.roomId) ?? hotel.rooms[0];
  return (
    <div className="cb-expand">
      <div className="cb-mini" role="radiogroup" aria-label="Room type">
        {hotel.rooms.map((item) => {
          const on = item.id === room.id;
          return (
            <button key={item.id} type="button" role="radio" aria-checked={on} className={'cb-mini__row' + (on ? ' is-on' : '')} onClick={() => update(roomPick(item, draft.adults))}>
              <span className="cb-dot" aria-hidden="true" />
              <span className="cb-mini__text">
                <b>{item.name}</b>
                <small>
                  <Users aria-hidden="true" /> Sleeps {item.occupancy}
                  {item.bedType ? ` · ${item.bedType}` : ''}
                </small>
              </span>
              <em>{formatMoney(item.nightly, currency)}</em>
            </button>
          );
        })}
      </div>
      <Counter label="Rooms" hint={`Sleeps ${room.occupancy} adults per room`} value={draft.rooms} min={1} max={TRIP_LIMITS.maxRooms} onChange={(rooms) => update({ rooms })} />
    </div>
  );
}

export default function StayStep({ catalog, draft, update }: { catalog: TripCatalog; draft: TripDraft; update: (patch: DraftPatch) => void }) {
  const [query, setQuery] = useState('');
  const [stars, setStars] = useState(0);
  const [shown, setShown] = useState(PAGE);

  const starLevels = useMemo(() => STAR_FILTERS.filter((level) => level === 0 || catalog.hotels.some((hotel) => hotel.stars === level)), [catalog.hotels]);
  const selectedId = draft.hotelAdvice ? null : catalog.hotels.find((hotel) => hotel.rooms.some((room) => room.id === draft.roomId))?.id ?? null;

  const hotels = useMemo(() => {
    const term = query.trim().toLowerCase();
    return catalog.hotels.filter((hotel) => (!stars || hotel.stars === stars) && (!term || hotel.name.toLowerCase().includes(term) || hotel.area?.toLowerCase().includes(term)));
  }, [catalog.hotels, query, stars]);

  if (catalog.hotels.length === 0) {
    return <Empty icon={<Building2 />} title="Hotels are being updated" text="Carry on and our travel expert will suggest the best hotels for your dates." />;
  }

  return (
    <>
      <Note>Prices are per room per night.</Note>
      <div className="cb-center">
        <Tick checked={draft.hotelAdvice} label="I'm not sure - advise me" onChange={(hotelAdvice) => update({ hotelAdvice })} />
      </div>

      <div className="cb-filters">
        {catalog.hotels.length > 8 ? (
          <label className="cb-search">
            <Search aria-hidden="true" />
            <input type="search" placeholder="Search hotels or areas" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search hotels" />
          </label>
        ) : null}
        {starLevels.length > 2 ? (
          <div className="cb-chips" role="radiogroup" aria-label="Hotel rating">
            {starLevels.map((level) => (
              <button key={level} type="button" role="radio" aria-checked={stars === level} className={'cb-chip' + (stars === level ? ' is-on' : '')} onClick={() => setStars(level)}>
                {level ? `${level}★` : 'All'}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {hotels.length === 0 ? (
        <Empty icon={<Search />} title="No hotels match" text="Try another rating or name." />
      ) : (
        <div className="cb-rows" role="radiogroup" aria-label="Hotel">
          {hotels.slice(0, shown).map((hotel) => {
            const on = hotel.id === selectedId;
            return (
              <div key={hotel.id} className={'cb-rowcard' + (on ? ' is-on' : '')}>
                <button type="button" role="radio" aria-checked={on} className="cb-rowcard__main" onClick={() => update(on ? { roomId: null } : roomPick(bestRoom(hotel, draft.adults), draft.adults))}>
                  <Thumb src={hotel.image} alt={hotel.name} fallback={<Building2 />} />
                  <span className="cb-rowcard__text">
                    <b>{hotel.name}</b>
                    <small>
                      <Stars count={hotel.stars} />
                      {hotel.area ? <span>{hotel.area}</span> : null}
                    </small>
                    <em>
                      from <strong>{formatMoney(hotel.fromNightly, catalog.currency)}</strong> / night
                    </em>
                  </span>
                  <span className="cb-dot" aria-hidden="true" />
                </button>
                {on ? <RoomPicker hotel={hotel} draft={draft} update={update} currency={catalog.currency} /> : null}
              </div>
            );
          })}
        </div>
      )}

      {hotels.length > shown ? (
        <button type="button" className="cb-more" onClick={() => setShown((count) => count + PAGE)}>
          Show more hotels
        </button>
      ) : null}
    </>
  );
}
