'use client';

import {
  useCallback,
  useMemo,
  useRef,
  type FormEvent,
  type MouseEvent,
} from 'react';
import { formFieldName } from '@/lib/form-field-name';
import { sendPostHogEvent } from '@/lib/posthog-loader';

interface FormVisit {
  id: string;
  seen: boolean;
  lastField: string;
}

const newVisit = (): FormVisit => ({
  id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
  seen: false,
  lastField: '',
});

export function useFormTracking(form: string) {
  const visit = useRef<FormVisit | null>(null);
  const currentVisit = useCallback(() => (visit.current ??= newVisit()), []);

  const send = useCallback(
    (event: string, properties = {}, leaving = false) =>
      sendPostHogEvent(
        event,
        { form, form_visit: currentVisit().id, ...properties },
        leaving
      ),
    [form, currentVisit]
  );

  const seen = useCallback(() => {
    const now = currentVisit();
    if (now.seen) return;
    now.seen = true;
    send('website_form_seen');
  }, [currentVisit, send]);

  const filled = useCallback(
    (field: string) => {
      const now = currentVisit();
      if (!field || field === now.lastField) return;
      now.lastField = field;
      send('website_form_field', { field });
    },
    [currentVisit, send]
  );

  const sent = useCallback(() => {
    send('website_form_sent', {}, true);
    visit.current = null;
  }, [send]);

  const props = useMemo(() => {
    const track = ({
      target,
      currentTarget,
    }: FormEvent<HTMLElement> | MouseEvent<HTMLElement>) => {
      try {
        filled(formFieldName(target, currentTarget));
      } catch {}
    };
    return {
      ref: (element: HTMLElement | null) => {
        if (!element || typeof IntersectionObserver === 'undefined') return;
        const observer = new IntersectionObserver(entries => {
          if (!entries.some(entry => entry.isIntersecting)) return;
          observer.disconnect();
          seen();
        });
        observer.observe(element);
        return () => observer.disconnect();
      },
      onInputCapture: track,
      onClickCapture: (event: MouseEvent<HTMLElement>) => {
        if ((event.target as Element).closest?.('button')) track(event);
      },
    };
  }, [filled, seen]);

  return useMemo(
    () => ({ props, seen, filled, sent }),
    [props, seen, filled, sent]
  );
}

export type FormTracking = ReturnType<typeof useFormTracking>;
