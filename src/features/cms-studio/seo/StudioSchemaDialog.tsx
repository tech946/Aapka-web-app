'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Code2, ExternalLink, Wand2, XCircle } from 'lucide-react';
import { BlockFields } from '@/features/blog/components/SchemaEditor';
import { SCHEMA_BLOCK_META, SCHEMA_BLOCK_TYPES, newSchemaBlock } from '@/features/blog/structured-data/catalog';
import { schemaBlockSchema, type SchemaBlock, type SchemaBlockType } from '@/features/blog/structured-data/schema';
import { buildPageJsonLd } from '@/features/seo/build';
import { checkJsonLd, formatJsonLd } from '@/features/seo/jsonld';
import { PLACEMENTS, PLACEMENT_META, newSchemaId, type PageSchemaItem, type Placement } from '@/features/seo/schema';
import { Segmented, StudioDialog } from '../controls';

type Mode = 'json' | 'form';

const FORM_TYPES = SCHEMA_BLOCK_TYPES.filter((t) => t !== 'custom');
const STARTER = '{\n  "@context": "https://schema.org",\n  "@type": "",\n  "name": ""\n}';
const RICH_RESULTS = 'https://search.google.com/test/rich-results';
const SCHEMA_VALIDATOR = 'https://validator.schema.org/';

interface StudioSchemaDialogProps {
  initial: PageSchemaItem | null;
  path: string;
  busy: boolean;
  onSave: (item: PageSchemaItem) => void;
  onClose: () => void;
}

export function StudioSchemaDialog({ initial, path, busy, onSave, onClose }: StudioSchemaDialogProps) {
  const startsCustom = !initial || initial.block.type === 'custom';
  const [mode, setMode] = useState<Mode>(startsCustom ? 'json' : 'form');
  const [label, setLabel] = useState(initial?.label ?? '');
  const [placement, setPlacement] = useState<Placement>(initial?.placement ?? 'head');
  const [json, setJson] = useState(initial?.block.type === 'custom' ? initial.block.json : STARTER);
  const [formBlock, setFormBlock] = useState<SchemaBlock>(
    initial && initial.block.type !== 'custom' ? initial.block : newSchemaBlock('faq')
  );
  const [showPreview, setShowPreview] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const check = useMemo(() => checkJsonLd(json), [json]);
  const formResult = useMemo(() => schemaBlockSchema.safeParse(formBlock), [formBlock]);

  const block: SchemaBlock | null =
    mode === 'json' ? (check.ok ? { type: 'custom', json: check.cleaned } : null) : formResult.success ? formResult.data : null;
  const formError = !formResult.success ? formResult.error.issues[0] : null;

  const preview = useMemo(() => {
    if (!showPreview || !block) return '';
    return buildPageJsonLd([block], path)
      .map((d) => `<script type="application/ld+json">\n${JSON.stringify(d, null, 2)}\n</script>`)
      .join('\n\n');
  }, [showPreview, block, path]);

  const format = () => {
    const pretty = formatJsonLd(json);
    if (pretty) setJson(pretty);
  };

  const save = () => {
    setSubmitted(true);
    if (!block) return;
    onSave({ id: initial?.id ?? newSchemaId(), label: label.trim(), placement, enabled: initial?.enabled ?? true, block });
  };

  return (
    <StudioDialog
      title={initial ? 'Edit schema' : 'Add schema'}
      onClose={onClose}
      size='lg'
      footer={
        <>
          <button type='button' className='cms-btn' onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type='button' className='cms-btn cms-btn--brand' onClick={save} disabled={busy || (submitted && !block)}>
            {busy ? 'Saving…' : initial ? 'Save changes' : 'Add schema'}
          </button>
        </>
      }
    >
      <div className='cms-schema__mode'>
        <Segmented
          label='How to add the schema'
          options={[
            { value: 'json', label: 'Paste JSON-LD' },
            { value: 'form', label: 'Use a form' },
          ]}
          value={mode}
          onChange={setMode}
        />
      </div>

      <label className='cms-studio__field'>
        <span className='cms-studio__field-head'>
          Name in this list
          <span>Optional, only you see it</span>
        </span>
        <input
          className='cms-studio__input'
          value={label}
          maxLength={120}
          onChange={(e) => setLabel(e.target.value)}
          placeholder='e.g. Home FAQ or Desert safari product'
        />
      </label>

      {mode === 'json' ? (
        <div className='cms-schema__json'>
          <div className='cms-studio__field-head'>
            <span>JSON-LD</span>
            <button type='button' className='cms-btn cms-btn--ghost' onClick={format} disabled={!check.ok}>
              <Wand2 size={13} aria-hidden />
              Format
            </button>
          </div>
          <textarea
            className='cms-schema__code'
            rows={14}
            spellCheck={false}
            value={json}
            onChange={(e) => setJson(e.target.value)}
            aria-label='JSON-LD code'
          />
          <p className='cms-schema__help'>
            Paste the JSON only, starting with <code>{'{'}</code>. A full <code>{'<script type="application/ld+json">'}</code> tag is
            removed for you. One object, a list of objects, or an <code>@graph</code> all work.
          </p>
          <div className={`cms-schema__check${check.ok ? ' is-ok' : ' is-bad'}`} role='status'>
            {check.ok ? <CheckCircle2 size={15} aria-hidden /> : <XCircle size={15} aria-hidden />}
            <div>
              <b>{check.ok ? 'Valid JSON-LD' : 'Not valid yet'}</b>
              {check.error && <span>{check.error}</span>}
              {check.types.length > 0 && (
                <span className='cms-schema__types'>
                  {check.types.map((t) => (
                    <code key={t}>{t}</code>
                  ))}
                </span>
              )}
            </div>
          </div>
          {check.warnings.map((w) => (
            <p key={w} className='cms-schema__warn'>
              <AlertTriangle size={13} aria-hidden />
              {w}
            </p>
          ))}
        </div>
      ) : (
        <div className='cms-schema__form'>
          <label className='cms-studio__field'>
            <span className='cms-studio__field-head'>Schema type</span>
            <select
              className='cms-studio__input'
              value={formBlock.type}
              onChange={(e) => setFormBlock(newSchemaBlock(e.target.value as SchemaBlockType))}
            >
              {FORM_TYPES.map((t) => (
                <option key={t} value={t}>
                  {SCHEMA_BLOCK_META[t].label} ({SCHEMA_BLOCK_META[t].schemaType})
                </option>
              ))}
            </select>
            <span className='cms-schema__help'>{SCHEMA_BLOCK_META[formBlock.type].hint}</span>
          </label>
          {SCHEMA_BLOCK_META[formBlock.type].googleNote && (
            <p className='cms-schema__warn'>
              <AlertTriangle size={13} aria-hidden />
              {SCHEMA_BLOCK_META[formBlock.type].googleNote}
            </p>
          )}
          <div className='dashboard_root cms-schema__paper'>
            <div className='dk-schema'>
              <BlockFields block={formBlock} onChange={setFormBlock} id='sm-block' />
            </div>
          </div>
          {submitted && formError && (
            <p className='cms-schema__error'>{`${formError.path.join(' › ')}: ${formError.message}`}</p>
          )}
        </div>
      )}

      <fieldset className='cms-schema__place'>
        <legend className='cms-studio__field-head'>Where on the page</legend>
        {PLACEMENTS.map((p) => (
          <label key={p} className={`cms-schema__place-opt${placement === p ? ' is-on' : ''}`}>
            <input type='radio' name='cms-schema-placement' value={p} checked={placement === p} onChange={() => setPlacement(p)} />
            <span>
              <b>{PLACEMENT_META[p].label}</b>
              <small>{PLACEMENT_META[p].hint}</small>
            </span>
          </label>
        ))}
      </fieldset>

      <div className='cms-schema__tools'>
        <button
          type='button'
          className='cms-btn cms-btn--ghost'
          onClick={() => setShowPreview((v) => !v)}
          disabled={!block}
          aria-expanded={showPreview}
        >
          <Code2 size={13} aria-hidden />
          {showPreview ? 'Hide' : 'Preview'} the code added to the page
        </button>
        <span className='cms-schema__links'>
          Test after saving:
          <a href={RICH_RESULTS} target='_blank' rel='noopener noreferrer'>
            Rich Results Test <ExternalLink size={11} aria-hidden />
          </a>
          <a href={SCHEMA_VALIDATOR} target='_blank' rel='noopener noreferrer'>
            Schema validator <ExternalLink size={11} aria-hidden />
          </a>
        </span>
      </div>
      {showPreview && preview && <pre className='cms-schema__preview'>{preview}</pre>}
    </StudioDialog>
  );
}
