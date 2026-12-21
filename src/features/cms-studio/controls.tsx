'use client';

import { useState, type ReactNode } from 'react';
import { ChevronDown, X } from 'lucide-react';

export function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <section className='cms-studio__section'>
      <div className='cms-studio__section-head'>
        <button type='button' className='cms-studio__section-toggle' onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          {title}
        </button>
        <span className='cms-studio__section-actions'>
          {action}
          <button
            type='button'
            className={`cms-studio__icon-btn cms-studio__chevron${open ? '' : ' is-closed'}`}
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? `Collapse ${title}` : `Expand ${title}`}
          >
            <ChevronDown size={13} aria-hidden />
          </button>
        </span>
      </div>
      {open && <div className='cms-studio__section-body'>{children}</div>}
    </section>
  );
}

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className='cms-studio__row'>
      <span className='cms-studio__row-label'>{label}</span>
      <div className='cms-studio__row-control'>{children}</div>
    </div>
  );
}

interface SegmentedProps<T extends string> {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  label?: string;
}

export function Segmented<T extends string>({ options, value, onChange, label }: SegmentedProps<T>) {
  return (
    <div className='cms-studio__segmented' role='group' aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type='button'
          className={value === option.value ? 'is-active' : undefined}
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}

export function Toggle({ checked, onChange, label, disabled }: ToggleProps) {
  return (
    <button
      type='button'
      role='switch'
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className={`cms-studio__switch${checked ? ' is-on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  );
}

export function Counter({ value, max }: { value: string; max: number }) {
  return (
    <span className={`cms-studio__counter${value.length > max ? ' is-over' : ''}`}>
      {value.length}/{max}
    </span>
  );
}

interface StudioDialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'md' | 'lg';
}

export function StudioDialog({ title, onClose, children, footer, size = 'md' }: StudioDialogProps) {
  return (
    <div className='cms-dialog'>
      <div className={`cms-dialog__box cms-dialog__box--${size}`} role='dialog' aria-modal='true' aria-label={title}>
        <div className='cms-dialog__head'>
          <span>{title}</span>
          <button type='button' className='cms-studio__icon-btn' onClick={onClose} aria-label='Close'>
            <X size={14} aria-hidden />
          </button>
        </div>
        <div className='cms-dialog__body'>{children}</div>
        {footer && <div className='cms-dialog__foot'>{footer}</div>}
      </div>
    </div>
  );
}
