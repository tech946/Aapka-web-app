'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  AlertCircle,
  Building2,
  CalendarDays,
  CarFront,
  CheckCircle2,
  ClipboardCheck,
  Heart,
  Loader2,
  Lock,
  MapPinned,
  MessageCircle,
  PencilLine,
  Sparkles,
  Stamp,
  Users,
  X,
} from 'lucide-react';
import { CONTACT } from '@/components/site/site-config';
import type { FormTracking } from '@/hooks/use-form-tracking';
import { formatDay, formatMoney } from '@/lib/custom-trip/pricing';
import type { TripCatalog, TripQuote, TripSelection } from '@/lib/custom-trip/types';
import TripSummary from './TripSummary';
import { travellersText, type TripDraft } from './draft';

const LOADER_STEPS: { icon: ReactNode; text: string }[] = [
  { icon: <Building2 />, text: 'Checking hotel rates' },
  { icon: <Sparkles />, text: 'Adding your experiences' },
  { icon: <CarFront />, text: 'Planning your transfers' },
  { icon: <Stamp />, text: 'Pricing your visa' },
  { icon: <ClipboardCheck />, text: 'Putting your trip together' },
];

const STEP_MS = 1100;

export function TripLoader({ catalog, selection, estimate, onDone }: { catalog: TripCatalog; selection: TripSelection; estimate: TripQuote; onDone: (quote: TripQuote) => void }) {
  const [index, setIndex] = useState(0);
  const done = useRef(onDone);

  useEffect(() => {
    done.current = onDone;
  });

  useEffect(() => {
    let quote: TripQuote = estimate;
    let fetched = false;
    let timed = false;
    const finish = () => fetched && timed && done.current(quote);

    const controller = new AbortController();
    fetch('/api/custom-trip/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(selection), signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((body: { quote?: TripQuote } | null) => {
        if (body?.quote) quote = body.quote;
      })
      .catch(() => undefined)
      .finally(() => {
        fetched = true;
        finish();
      });

    const ticker = setInterval(() => setIndex((current) => Math.min(current + 1, LOADER_STEPS.length - 1)), STEP_MS);
    const timer = setTimeout(() => {
      timed = true;
      finish();
    }, STEP_MS * LOADER_STEPS.length);

    return () => {
      controller.abort();
      clearInterval(ticker);
      clearTimeout(timer);
    };
  }, [selection, estimate]);

  const step = LOADER_STEPS[index];

  return (
    <div className="cb-loader" role="status" aria-live="polite">
      <span className="cb-loader__art" key={index} aria-hidden="true">
        {step.icon}
      </span>
      <small className="cb-loader__count">
        Step {index + 1} of {LOADER_STEPS.length}
      </small>
      <b className="cb-loader__text" key={step.text}>
        {step.text}
      </b>
      <span className="cb-loader__bar" aria-hidden="true">
        <i style={{ animationDuration: `${STEP_MS * LOADER_STEPS.length}ms` }} />
      </span>
      <p className="cb-loader__note">
        Choosing from <strong>{catalog.hotels.length}</strong> hotels and <strong>{catalog.activities.length}</strong> experiences
      </p>
    </div>
  );
}

const FALLBACK_PHOTOS = ['/images/stock/dest-dubai.jpg', '/images/stock/story-desert.jpg', '/images/stock/story-dhow.jpg'];

function planPhotos(catalog: TripCatalog, selection: TripSelection): string[] {
  const hotelImage = selection.hotel ? catalog.hotels.find((hotel) => hotel.rooms.some((room) => room.id === selection.hotel?.roomId))?.image ?? null : null;
  const picked = new Set(selection.activities.map((pick) => pick.optionId));
  const activityImages = catalog.activities.filter((activity) => activity.options.some((option) => picked.has(option.id))).map((activity) => activity.image);
  const photos = [hotelImage, ...activityImages].filter((src): src is string => Boolean(src));
  return [...photos, ...FALLBACK_PHOTOS].slice(0, 3);
}

export function TripPlan({
  catalog,
  draft,
  selection,
  quote,
  sent,
  onOpen,
  onEdit,
}: {
  catalog: TripCatalog;
  draft: TripDraft;
  selection: TripSelection;
  quote: TripQuote;
  sent: { reference: string | null } | null;
  onOpen: () => void;
  onEdit: () => void;
}) {
  const photos = planPhotos(catalog, selection);
  const transfers = quote.lines.some((line) => line.section === 'transfer');
  return (
    <section className="cb-plan" aria-label="Your Dubai itinerary">
      <div className="cb-plan__photos">
        {photos.map((src, index) => (
          <img key={`${src}-${index}`} src={src} alt="" aria-hidden="true" loading={index ? 'lazy' : 'eager'} />
        ))}
      </div>

      <div className="cb-plan__card">
        <div className="cb-plan__head">
          <div>
            <h2 className="cb-plan__title">Your Dubai itinerary</h2>
            <ul className="cb-plan__chips">
              <li>
                <CalendarDays aria-hidden="true" /> {quote.nights + 1} days
              </li>
              <li>
                <Users aria-hidden="true" /> {travellersText(draft)}
              </li>
              {transfers ? (
                <li>
                  <CarFront aria-hidden="true" /> Airport transfers
                </li>
              ) : null}
            </ul>
          </div>
          <div className="cb-plan__cta">
            <p>
              <small>Trip total</small>
              <b>{formatMoney(quote.total, quote.currency)}</b>
            </p>
            {sent ? (
              <a href={`${CONTACT.whatsappHref}?text=${encodeURIComponent(`Hi, I sent my custom Dubai trip${sent.reference ? ` (${sent.reference})` : ''} from your website.`)}`} className="cb-btn cb-btn--whatsapp" target="_blank" rel="noopener noreferrer">
                <MessageCircle aria-hidden="true" /> Chat on WhatsApp
              </a>
            ) : (
              <button type="button" className="cb-btn" onClick={onOpen}>
                <Lock aria-hidden="true" /> Get my trip plan
              </button>
            )}
          </div>
        </div>

        <div className="cb-plan__body">
          <div className="cb-plan__list">
            <h3 className="cb-plan__dates">
              {formatDay(quote.startDate)} → {formatDay(quote.endDate)}
            </h3>
            <TripSummary quote={quote} draft={draft} />
          </div>
          <aside className="cb-plan__next">
            <h3>What happens next</h3>
            <ol>
              <li>A travel expert checks availability for your dates.</li>
              <li>You get the final plan and price on WhatsApp.</li>
              <li>Change anything you like before you confirm.</li>
            </ol>
            <button type="button" className="cb-btn cb-btn--ghost cb-btn--block" onClick={onEdit}>
              <PencilLine aria-hidden="true" /> Edit my trip
            </button>
          </aside>
        </div>
      </div>
    </section>
  );
}

export interface TripRequestResult {
  reference: string | null;
  quote: TripQuote;
}

type Errors = Partial<Record<'first' | 'last' | 'whatsapp' | 'email', string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(first: string, last: string, whatsapp: string, email: string): Errors {
  const errors: Errors = {};
  if (first.trim().length < 2) errors.first = 'Please enter your first name.';
  if (last.trim().length < 1) errors.last = 'Please enter your last name.';
  if (whatsapp.replace(/\D/g, '').length < 7) errors.whatsapp = 'Please enter your WhatsApp number with country code.';
  if (email.trim() && !EMAIL_RE.test(email.trim())) errors.email = 'Please enter a valid email address.';
  return errors;
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: (props: { id: string; invalid: boolean }) => ReactNode }) {
  return (
    <div className={'cb-float' + (error ? ' has-error' : '')}>
      {children({ id, invalid: Boolean(error) })}
      <label htmlFor={id}>{label}</label>
      {error ? <small>{error}</small> : null}
    </div>
  );
}

export function DetailsModal({
  tracking,
  selection,
  notes,
  sent,
  onSent,
  onClose,
}: {
  tracking: FormTracking;
  selection: TripSelection;
  notes: string;
  sent: TripRequestResult | null;
  onSent: (result: TripRequestResult) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState<'Ms.' | 'Mr.'>('Ms.');
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState('');

  useEffect(() => {
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  useEffect(() => {
    if (tried) setErrors(validate(first, last, whatsapp, email));
  }, [tried, first, last, whatsapp, email]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    const found = validate(first, last, whatsapp, email);
    setErrors(found);
    if (Object.keys(found).length || sending) return;
    setSending(true);
    setFailure('');
    try {
      const res = await fetch('/api/custom-trip/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selection,
          contact: { name: `${first.trim()} ${last.trim()}`, whatsapp, email, nationality: '', notes: [`Salutation: ${title}`, notes].filter(Boolean).join('\n') },
        }),
      });
      const body = (await res.json().catch(() => null)) as { reference?: string | null; quote?: TripQuote; error?: string } | null;
      if (!res.ok || !body?.quote) {
        setFailure(body?.error || 'We could not send your trip. Please try again.');
        return;
      }
      tracking.sent();
      onSent({ reference: body.reference ?? null, quote: body.quote });
    } catch {
      setFailure('We could not reach our server. Check your connection and try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="cb-modal" role="dialog" aria-modal="true" aria-labelledby="cb-modal-title">
      <div className="cb-modal__panel">
        <button type="button" className="cb-modal__close" aria-label="Close" onClick={onClose}>
          <X aria-hidden="true" />
        </button>

        {sent ? (
          <div className="cb-modal__body cb-modal__body--done">
            <span className="cb-modal__art cb-modal__art--done" aria-hidden="true">
              <CheckCircle2 />
            </span>
            <h2 id="cb-modal-title">Your trip is on its way!</h2>
            <p>A travel expert will message you on WhatsApp with your final plan and price.</p>
            {sent.reference ? (
              <p className="cb-ref">
                Your reference <b>{sent.reference}</b>
              </p>
            ) : null}
            <div className="cb-modal__actions">
              <a href={`${CONTACT.whatsappHref}?text=${encodeURIComponent(`Hi, I sent my custom Dubai trip${sent.reference ? ` (${sent.reference})` : ''} from your website.`)}`} className="cb-btn cb-btn--whatsapp cb-btn--block" target="_blank" rel="noopener noreferrer">
                <MessageCircle aria-hidden="true" /> Chat on WhatsApp
              </a>
              <button type="button" className="cb-btn cb-btn--ghost cb-btn--block" onClick={onClose}>
                View my trip
              </button>
            </div>
          </div>
        ) : (
          <form className="cb-modal__form" onSubmit={submit} noValidate {...tracking.props}>
            <div className="cb-modal__body">
              <span className="cb-modal__art" aria-hidden="true">
                <MapPinned />
                <Heart className="cb-modal__heart cb-modal__heart--a" />
                <Heart className="cb-modal__heart cb-modal__heart--b" />
              </span>
              <h2 id="cb-modal-title">Your travel plan is ready!</h2>
              <p>Tell us where to send it. A travel expert will share your full plan and price on WhatsApp and can change anything you like.</p>

              <div className="cb-salute" role="radiogroup" aria-label="Title">
                {(['Ms.', 'Mr.'] as const).map((value) => (
                  <label key={value} className={title === value ? 'is-on' : ''}>
                    <input type="radio" name="cb-title" checked={title === value} onChange={() => setTitle(value)} />
                    <span aria-hidden="true" />
                    {value}
                  </label>
                ))}
              </div>

              <div className="cb-modal__grid">
                <Field id="cb-first" label="First name*" error={errors.first}>
                  {({ id, invalid }) => <input id={id} aria-invalid={invalid} autoComplete="given-name" value={first} onChange={(event) => setFirst(event.target.value)} placeholder=" " />}
                </Field>
                <Field id="cb-last" label="Last name*" error={errors.last}>
                  {({ id, invalid }) => <input id={id} aria-invalid={invalid} autoComplete="family-name" value={last} onChange={(event) => setLast(event.target.value)} placeholder=" " />}
                </Field>
              </div>
              <Field id="cb-whatsapp" label="WhatsApp number*" error={errors.whatsapp}>
                {({ id, invalid }) => <input id={id} aria-invalid={invalid} type="tel" inputMode="tel" autoComplete="tel" value={whatsapp} onChange={(event) => setWhatsapp(event.target.value)} placeholder=" " />}
              </Field>
              <Field id="cb-email" label="Email address" error={errors.email}>
                {({ id, invalid }) => <input id={id} aria-invalid={invalid} type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder=" " />}
              </Field>

              <p className="cb-modal__safe">
                <Lock aria-hidden="true" /> We only use your details to plan this trip with you.
              </p>

              {failure ? (
                <p className="cb-error" role="alert">
                  <AlertCircle aria-hidden="true" /> {failure}
                </p>
              ) : null}
            </div>
            <div className="cb-modal__foot">
              <button type="submit" className="cb-btn cb-btn--block cb-btn--lg" disabled={sending}>
                {sending ? <Loader2 className="cb-spin" aria-hidden="true" /> : null}
                {sending ? 'Sending…' : 'Get my free trip plan'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
