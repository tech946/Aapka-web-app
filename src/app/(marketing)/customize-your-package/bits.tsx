'use client';

import { useState, type ReactNode } from 'react';
import { Check, Info, Minus, Plus, Star } from 'lucide-react';

export function Counter({
  label,
  hint,
  value,
  min = 0,
  max,
  onChange,
}: {
  label: string;
  hint?: string;
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="cb-counter">
      <span className="cb-counter__text">
        <b>{label}</b>
        {hint ? <small>{hint}</small> : null}
      </span>
      <span className="cb-counter__ctrl">
        <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
          <Minus aria-hidden="true" />
        </button>
        <output aria-live="polite">{value}</output>
        <button type="button" aria-label={`More ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
          <Plus aria-hidden="true" />
        </button>
      </span>
    </div>
  );
}

export function Choice({
  icon,
  title,
  text,
  aside,
  selected,
  onSelect,
}: {
  icon?: ReactNode;
  title: string;
  text?: string;
  aside?: ReactNode;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button type="button" role="radio" aria-checked={selected} className={'cb-choice' + (selected ? ' is-on' : '')} onClick={onSelect}>
      {icon ? (
        <span className="cb-choice__icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className="cb-choice__text">
        <b>{title}</b>
        {text ? <small>{text}</small> : null}
      </span>
      {aside ? <span className="cb-choice__aside">{aside}</span> : null}
    </button>
  );
}

export function Tick({ checked, label, onChange }: { checked: boolean; label: string; onChange: (checked: boolean) => void }) {
  return (
    <label className={'cb-tick' + (checked ? ' is-on' : '')}>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span className="cb-tick__box" aria-hidden="true">
        <Check />
      </span>
      {label}
    </label>
  );
}

export function Box({ checked }: { checked: boolean }) {
  return (
    <span className={'cb-box' + (checked ? ' is-on' : '')} aria-hidden="true">
      <Check />
    </span>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return (
    <p className="cb-note">
      <Info aria-hidden="true" />
      {children}
    </p>
  );
}

export function Stars({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="cb-stars" aria-label={`${count} star hotel`}>
      {Array.from({ length: count }, (_, index) => (
        <Star key={index} aria-hidden="true" />
      ))}
    </span>
  );
}

export function Thumb({ src, alt, fallback }: { src: string | null; alt: string; fallback: ReactNode }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className="cb-thumb">
      {src && !broken ? (
        <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setBroken(true)} />
      ) : (
        <span className="cb-thumb__fallback" aria-hidden="true">
          {fallback}
        </span>
      )}
    </span>
  );
}

export function Empty({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <div className="cb-empty">
      <span className="cb-empty__icon" aria-hidden="true">
        {icon}
      </span>
      <b>{title}</b>
      <p>{text}</p>
    </div>
  );
}

export function duration(minutes: number | null): string | null {
  if (!minutes) return null;
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m` : `${hours} hr${hours === 1 ? '' : 's'}`;
}
