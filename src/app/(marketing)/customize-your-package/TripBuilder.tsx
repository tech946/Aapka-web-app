'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Headset, MessageCircle } from 'lucide-react';
import { CONTACT } from '@/components/site/site-config';
import { useFormTracking } from '@/hooks/use-form-tracking';
import { formatMoney, priceTrip } from '@/lib/custom-trip/pricing';
import type { TripCatalog, TripQuote } from '@/lib/custom-trip/types';
import {
  VISA_REQUEST,
  canContinue,
  flexibleNote,
  initialDraft,
  questionsFor,
  selectionOf,
  type DraftPatch,
  type QuestionId,
  type TripDraft,
} from './draft';
import { NightsQuestion, PeopleQuestion, WhenQuestion } from './TripStep';
import StayStep from './StayStep';
import ExperiencesStep from './ExperiencesStep';
import { TransfersQuestion, VisaQuestion } from './ExtrasStep';
import { DetailsModal, TripLoader, TripPlan, type TripRequestResult } from './ReviewStep';
import TripArt from './TripArt';

const QUESTION_TITLE: Record<QuestionId, string> = {
  people: 'How many people are going on your trip?',
  when: 'When do you want to travel?',
  nights: 'How many nights would you like to stay?',
  stay: 'Where would you like to stay?',
  experiences: 'What would you like to experience?',
  transfers: 'How would you like to get around?',
  visa: 'Do you need a UAE visa?',
};

const QUESTION_NAME: Record<QuestionId, string> = {
  people: 'People',
  when: 'Travel dates',
  nights: 'Nights',
  stay: 'Hotel',
  experiences: 'Experiences',
  transfers: 'Transfers',
  visa: 'Visa',
};

type Phase = 'questions' | 'loading' | 'plan';

const WHATSAPP_START = `${CONTACT.whatsappHref}?text=${encodeURIComponent('Hi, I would like help planning a Dubai trip.')}`;

function Funnel({ children, nav }: { children: ReactNode; nav?: ReactNode }) {
  return (
    <section className="cb-funnel" aria-label="Build your Dubai trip">
      <div className="cb-funnel__inner">
        <TripArt />
        <article className="cb-flow">
          <header className="cb-flow__head">
            <Link href="/" className="cb-flow__logo" aria-label="Aapka Tourism home">
              <img src="/aapka-tourism-logo-light-sm.png" width="404" height="322" alt="Aapka Tourism" />
            </Link>
            <a href={WHATSAPP_START} className="cb-pill" target="_blank" rel="noopener noreferrer">
              <Headset aria-hidden="true" /> Talk to an expert
            </a>
          </header>
          {children}
          {nav}
        </article>
      </div>
    </section>
  );
}

function notesOf(draft: TripDraft): string {
  return [
    flexibleNote(draft),
    draft.hotelAdvice ? 'Hotel: please suggest one' : '',
    draft.experienceAdvice ? 'Experiences: please suggest some' : '',
    draft.visaChoice === VISA_REQUEST ? 'Needs a UAE visa' : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export default function TripBuilder({ catalog }: { catalog: TripCatalog | null }) {
  const [draft, setDraft] = useState<TripDraft>(initialDraft);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('questions');
  const [planQuote, setPlanQuote] = useState<TripQuote | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [sent, setSent] = useState<TripRequestResult | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const tracking = useFormTracking('Build your trip');
  const { seen, filled } = tracking;

  const update = useCallback((patch: DraftPatch) => setDraft((current) => ({ ...current, ...(typeof patch === 'function' ? patch(current) : patch) })), []);

  const questions = questionsFor(draft);
  const position = Math.min(index, questions.length - 1);
  const question = questions[position];
  const selection = useMemo(() => selectionOf(draft), [draft]);
  const estimate = useMemo(() => (catalog ? priceTrip(catalog, selection) : null), [catalog, selection]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [question, phase]);

  useEffect(() => {
    if (catalog) seen();
  }, [catalog, seen]);

  const toTop = () => requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));

  const finishLoading = useCallback((quote: TripQuote) => {
    setPlanQuote(quote);
    setPhase('plan');
    setModalOpen(true);
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }, []);

  if (!catalog || !estimate) {
    return (
      <Funnel>
        <div className="cb-flow__body cb-flow__body--center">
          <span className="cb-loader__art" aria-hidden="true">
            <MessageCircle />
          </span>
          <h2 className="cb-flow__q">Our trip builder is taking a short break</h2>
          <p className="cb-flow__lead">Live prices could not be loaded just now. Tell us what you have in mind and a travel expert will build the trip for you.</p>
          <div className="cb-actions">
            <Link href="/travel-enquiry" className="cb-btn">
              Plan with an expert
            </Link>
            <a href={WHATSAPP_START} className="cb-btn cb-btn--whatsapp" target="_blank" rel="noopener noreferrer">
              <MessageCircle aria-hidden="true" /> WhatsApp us
            </a>
          </div>
        </div>
      </Funnel>
    );
  }

  if (phase === 'plan' && planQuote) {
    return (
      <>
        <TripPlan
          catalog={catalog}
          draft={draft}
          selection={selection}
          quote={sent?.quote ?? planQuote}
          sent={sent}
          onOpen={() => setModalOpen(true)}
          onEdit={() => {
            setSent(null);
            setModalOpen(false);
            setPhase('questions');
            setIndex(0);
          }}
        />
        {modalOpen ? <DetailsModal tracking={tracking} selection={selection} notes={notesOf(draft)} sent={sent} onSent={setSent} onClose={() => setModalOpen(false)} /> : null}
      </>
    );
  }

  if (phase === 'loading') {
    return (
      <Funnel>
        <div className="cb-flow__body cb-flow__body--center">
          <TripLoader catalog={catalog} selection={selection} estimate={estimate} onDone={finishLoading} />
        </div>
      </Funnel>
    );
  }

  const last = position === questions.length - 1;
  const ready = canContinue(question, draft);
  const progress = ((position + 1) / (questions.length + 1)) * 100;

  const next = () => {
    if (!ready) return;
    filled(QUESTION_NAME[question]);
    if (last) setPhase('loading');
    else setIndex(position + 1);
    toTop();
  };

  return (
    <>
      <div ref={topRef} className="cb-anchor" />
      <Funnel
        nav={
          <div className="cb-flow__nav">
            <div className="cb-flow__progress" aria-hidden="true">
              <i style={{ width: `${progress}%` }} />
            </div>
            {estimate.total > 0 ? (
              <p className="cb-flow__total">
                Estimated total <b>{formatMoney(estimate.total, estimate.currency)}</b>
              </p>
            ) : null}
            <div className="cb-flow__buttons">
              {position > 0 ? (
                <button type="button" className="cb-btn cb-btn--ghost" onClick={() => setIndex(position - 1)}>
                  Back
                </button>
              ) : null}
              <button type="button" className="cb-btn" disabled={!ready} onClick={next}>
                {last ? 'Build my trip' : 'Next'}
              </button>
            </div>
          </div>
        }
      >
        <div className="cb-flow__body" ref={bodyRef} key={question}>
          {question === 'people' ? <p className="cb-flow__hero">Experience Dubai</p> : null}
          <h2 className="cb-flow__q">{QUESTION_TITLE[question]}</h2>
          {question === 'people' ? <PeopleQuestion draft={draft} update={update} /> : null}
          {question === 'when' ? <WhenQuestion draft={draft} update={update} /> : null}
          {question === 'nights' ? <NightsQuestion draft={draft} update={update} /> : null}
          {question === 'stay' ? <StayStep catalog={catalog} draft={draft} update={update} /> : null}
          {question === 'experiences' ? <ExperiencesStep catalog={catalog} draft={draft} update={update} /> : null}
          {question === 'transfers' ? <TransfersQuestion catalog={catalog} draft={draft} update={update} /> : null}
          {question === 'visa' ? <VisaQuestion catalog={catalog} draft={draft} update={update} /> : null}
        </div>
      </Funnel>
    </>
  );
}
