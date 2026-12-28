'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, Send } from 'lucide-react';
import { PHONE_COUNTRIES } from '@/config/phone-countries';
import { useFormTracking } from '@/hooks/use-form-tracking';
import { QUOTE_LIMITS, cleanPhoneInput, validateQuote, type PackageTypeOption, type QuoteCountryId, type QuoteErrors, type QuoteField, type QuoteInput } from '@/lib/quote-request/quote';
import { ChoiceChips, Field, Stepper } from '../travel-enquiry/fields';

const EMPTY: QuoteInput = {
  name: '',
  country: 'ae',
  whatsapp: '',
  email: '',
  adults: 0,
  children: 0,
  packageType: '',
  nights: 0,
  note: '',
};

const FIELD_ORDER: QuoteField[] = ['name', 'whatsapp', 'email', 'packageType', 'adults', 'children', 'nights'];
const SEND_FAILED = 'We could not send your request. Please try again or message us on WhatsApp.';

const fieldId = (field: QuoteField) => `gq-${field}`;

export default function QuoteForm({ packageTypes }: { packageTypes: PackageTypeOption[] }) {
  const router = useRouter();
  const [form, setForm] = useState<QuoteInput>(EMPTY);
  const [errors, setErrors] = useState<QuoteErrors>({});
  const [failure, setFailure] = useState('');
  const [sending, setSending] = useState(false);
  const tracking = useFormTracking('Get a quote');

  function set<K extends keyof QuoteInput>(key: K, value: QuoteInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    const field = key === 'country' ? 'whatsapp' : key;
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function check(field: 'name' | 'whatsapp' | 'email') {
    if (!form[field].trim()) return;
    const message = validateQuote(form)[field];
    setErrors((current) => ({ ...current, [field]: message }));
  }

  function showErrors(found: QuoteErrors) {
    setErrors(found);
    const first = FIELD_ORDER.find((field) => found[field]);
    if (!first) return;
    const target = document.getElementById(fieldId(first));
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    target?.focus({ preventScroll: true });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    const found = validateQuote(form);
    if (Object.keys(found).length) {
      showErrors(found);
      return;
    }
    setErrors({});
    setFailure('');
    setSending(true);
    try {
      const res = await fetch('/api/quote-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const result = (await res.json().catch(() => null)) as { success?: boolean; error?: string; errors?: QuoteErrors } | null;
      if (res.ok && result?.success) {
        tracking.sent();
        router.push('/travel-enquiry/thank-you');
        return;
      }
      if (result?.errors) showErrors(result.errors);
      setFailure(result?.error || SEND_FAILED);
    } catch {
      setFailure(SEND_FAILED);
    }
    setSending(false);
  }

  const dialCode = PHONE_COUNTRIES.find((country) => country.id === form.country)?.code;

  return (
    <form className="gq-card" onSubmit={submit} noValidate {...tracking.props}>
      <div className="ui-grid">
        <Field label="Full name" htmlFor={fieldId('name')} required wide error={errors.name}>
          <input
            id={fieldId('name')}
            className="ui-input"
            autoComplete="name"
            maxLength={QUOTE_LIMITS.name}
            aria-invalid={!!errors.name}
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            onBlur={() => check('name')}
          />
        </Field>

        <Field label="WhatsApp number" htmlFor={fieldId('whatsapp')} required error={errors.whatsapp}>
          <div className="gq-phone">
            <select className="ui-input gq-phone__code" aria-label="Country code" value={form.country} onChange={(e) => set('country', e.target.value as QuoteCountryId)}>
              {PHONE_COUNTRIES.map((country) => (
                <option key={country.id} value={country.id}>
                  {country.name} {country.code}
                </option>
              ))}
              <option value="other">Other</option>
            </select>
            <input
              id={fieldId('whatsapp')}
              type="tel"
              inputMode="tel"
              className="ui-input"
              autoComplete={dialCode ? 'tel-national' : 'tel'}
              maxLength={32}
              placeholder={dialCode ? '' : '+44 7700 900123'}
              aria-invalid={!!errors.whatsapp}
              value={form.whatsapp}
              onChange={(e) => set('whatsapp', cleanPhoneInput(e.target.value))}
              onBlur={() => check('whatsapp')}
            />
          </div>
        </Field>

        <Field label="Email address" htmlFor={fieldId('email')} required error={errors.email}>
          <input
            id={fieldId('email')}
            type="email"
            className="ui-input"
            autoComplete="email"
            maxLength={QUOTE_LIMITS.email}
            aria-invalid={!!errors.email}
            value={form.email}
            onChange={(e) => set('email', e.target.value)}
            onBlur={() => check('email')}
          />
        </Field>
      </div>

      <div id={fieldId('packageType')} tabIndex={-1} className="gq-group">
        <Field label="Package type" required error={errors.packageType}>
          <ChoiceChips label="Package type" options={packageTypes} value={form.packageType} onChange={(value) => set('packageType', value)} />
        </Field>
      </div>

      <div className="te-panel">
        <div id={fieldId('adults')} tabIndex={-1} className="gq-group gq-row">
          <Stepper label="Adults" hint="Required, 12 years and above" value={form.adults} onChange={(value) => set('adults', Math.min(value, QUOTE_LIMITS.adults))} />
          {errors.adults ? <p className="ui-error">{errors.adults}</p> : null}
        </div>
        <div id={fieldId('children')} tabIndex={-1} className="gq-group gq-row">
          <Stepper label="Children" hint="Optional, under 12 years" value={form.children} onChange={(value) => set('children', Math.min(value, QUOTE_LIMITS.children))} />
          {errors.children ? <p className="ui-error">{errors.children}</p> : null}
        </div>
        <div id={fieldId('nights')} tabIndex={-1} className="gq-group gq-row">
          <Stepper label="Nights" hint="Required, how long you will stay" value={form.nights} onChange={(value) => set('nights', Math.min(value, QUOTE_LIMITS.nights))} />
          {errors.nights ? <p className="ui-error">{errors.nights}</p> : null}
        </div>
      </div>

      <Field label="Note" htmlFor="gq-note" optional>
        <textarea
          id="gq-note"
          className="ui-input"
          rows={4}
          maxLength={QUOTE_LIMITS.note}
          placeholder="Travel dates, hotel choice or anything we should know"
          value={form.note}
          onChange={(e) => set('note', e.target.value)}
        />
      </Field>

      {failure ? (
        <p className="ui-error" role="alert">
          {failure}
        </p>
      ) : null}

      <button type="submit" className="ui-btn ui-btn--primary ui-btn--lg te-send" disabled={sending}>
        {sending ? <Loader2 className="te-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}
        {sending ? 'Sending…' : 'Get my quote'}
      </button>

      <p className="gq-consent">
        By sending this, you agree that Aapka Tourism may contact you by call, email or WhatsApp. <Link href="/privacy-policy">Privacy Policy</Link>
      </p>
    </form>
  );
}
