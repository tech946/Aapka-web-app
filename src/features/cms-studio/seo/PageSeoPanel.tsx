'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowLeft, Braces, Pencil, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAccess } from '@/hooks/use-access';
import { PERMISSIONS } from '@/lib/access';
import { errorMessage } from '@/lib/api/client';
import { useDeleteSeo, useSaveSeo, useSeoCatalog, useSeoEntry } from '@/features/seo/hooks';
import { blockTypes, placementTag, schemaTitle } from '@/features/seo/jsonld';
import { META_DESCRIPTION_MAX, META_TITLE_MAX, pageSeoInputSchema, type PageSchemaItem } from '@/features/seo/schema';
import { Counter, Section, StudioDialog, Toggle } from '../controls';
import { ListSkeleton } from '../Skeletons';
import { useStudio } from '../StudioProvider';
import type { StudioPage } from '../studio-data';
import { StudioSchemaDialog } from './StudioSchemaDialog';
import './page-seo.css';

type PanelTab = 'seo' | 'schema';

function PageSeoEditor({ page, canWrite, tab }: { page: StudioPage; canWrite: boolean; tab: PanelTab }) {
  const { data: entry, isLoading } = useSeoEntry(page.key);
  const save = useSaveSeo();
  const remove = useDeleteSeo();
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [editing, setEditing] = useState<{ item: PageSchemaItem | null } | null>(null);
  const [deleting, setDeleting] = useState<PageSchemaItem | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setMetaTitle(entry?.metaTitle ?? '');
    setMetaDescription(entry?.metaDescription ?? '');
  }, [entry, page.key]);

  const schemas = entry?.schemas ?? [];
  const saved = Boolean(entry && (entry.metaTitle || entry.metaDescription || entry.schemas.length));
  const metaDirty = metaTitle !== (entry?.metaTitle ?? '') || metaDescription !== (entry?.metaDescription ?? '');
  const busy = save.isPending || isLoading;

  const persist = async (next: { metaTitle?: string; metaDescription?: string; schemas?: PageSchemaItem[] }, success: string) => {
    const parsed = pageSeoInputSchema.safeParse({
      key: page.key,
      path: page.path,
      label: page.label,
      metaTitle: next.metaTitle ?? entry?.metaTitle ?? '',
      metaDescription: next.metaDescription ?? entry?.metaDescription ?? '',
      schemas: next.schemas ?? schemas,
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      toast.error(issue ? `${issue.path.join(' › ') || 'Form'}: ${issue.message}` : 'Please check the form.');
      return false;
    }
    try {
      await save.mutateAsync(parsed.data);
      toast.success(success);
      return true;
    } catch (err) {
      toast.error(errorMessage(err));
      return false;
    }
  };

  const saveSchema = async (item: PageSchemaItem) => {
    const exists = schemas.some((s) => s.id === item.id);
    const next = exists ? schemas.map((s) => (s.id === item.id ? item : s)) : [...schemas, item];
    if (await persist({ schemas: next }, exists ? 'Schema updated.' : 'Schema added to the page.')) setEditing(null);
  };

  const toggleSchema = (item: PageSchemaItem) =>
    persist(
      { schemas: schemas.map((s) => (s.id === item.id ? { ...s, enabled: !s.enabled } : s)) },
      item.enabled ? 'Schema turned off.' : 'Schema turned on.'
    );

  const deleteSchema = async () => {
    if (!deleting) return;
    if (await persist({ schemas: schemas.filter((s) => s.id !== deleting.id) }, 'Schema deleted.')) setDeleting(null);
  };

  const onReset = async () => {
    try {
      await remove.mutateAsync(page.key);
      setConfirmReset(false);
      toast.success('Everything saved for this page was cleared.');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <>
      {tab === 'seo' ? (
        <>
          <Section title='Search result'>
            <fieldset className='cms-pseo__fields' disabled={!canWrite || isLoading}>
              <label className='cms-studio__field'>
                <span className='cms-studio__field-head'>
                  Meta title
                  <Counter value={metaTitle} max={META_TITLE_MAX} />
                </span>
                <input
                  className='cms-studio__input'
                  maxLength={META_TITLE_MAX}
                  value={metaTitle}
                  placeholder={page.label}
                  onChange={(e) => setMetaTitle(e.target.value)}
                />
              </label>
              <label className='cms-studio__field'>
                <span className='cms-studio__field-head'>
                  Meta description
                  <Counter value={metaDescription} max={META_DESCRIPTION_MAX} />
                </span>
                <textarea
                  className='cms-studio__input cms-studio__textarea'
                  rows={5}
                  maxLength={META_DESCRIPTION_MAX}
                  value={metaDescription}
                  placeholder='The page’s own description is used'
                  onChange={(e) => setMetaDescription(e.target.value)}
                />
              </label>
            </fieldset>
            <p className='cms-pseo__hint'>Leave a field empty to keep the page’s built-in text.</p>
            <button
              type='button'
              className='cms-btn cms-btn--brand cms-pseo__wide'
              onClick={() => persist({ metaTitle, metaDescription }, 'Meta title and description saved.')}
              disabled={!canWrite || busy || !metaDirty}
            >
              <Save size={13} aria-hidden />
              {save.isPending ? 'Saving…' : 'Save meta'}
            </button>
          </Section>

          {canWrite && saved && (
            <div className='cms-pseo__reset'>
              <button type='button' className='cms-btn cms-btn--ghost' onClick={() => setConfirmReset(true)} disabled={remove.isPending}>
                <RotateCcw size={13} aria-hidden />
                Clear everything saved for this page
              </button>
            </div>
          )}
        </>
      ) : (
        <Section title='Structured data'>
          <p className='cms-pseo__hint'>Travel Agency and Website schema are already on every page.</p>
          {isLoading ? (
            <ListSkeleton rows={3} />
          ) : schemas.length === 0 ? (
            <div className='cms-pseo__empty'>
              <Braces size={20} strokeWidth={1.25} aria-hidden />
              <span>No schema on this page yet.</span>
            </div>
          ) : (
            <ul className='cms-pseo__schemas'>
              {schemas.map((item) => (
                <li key={item.id} className={`cms-pseo__schema${item.enabled ? '' : ' is-off'}`}>
                  <div className='cms-pseo__schema-top'>
                    <span className='cms-pseo__schema-title'>{schemaTitle(item)}</span>
                    <Toggle
                      checked={item.enabled}
                      onChange={() => toggleSchema(item)}
                      disabled={!canWrite || busy}
                      label={`${schemaTitle(item)} on the page`}
                    />
                  </div>
                  <div className='cms-pseo__schema-bottom'>
                    <span className='cms-pseo__schema-meta'>
                      {blockTypes(item.block).map((t) => (
                        <code key={t}>{t}</code>
                      ))}
                      <span>{placementTag(item)}</span>
                    </span>
                    <span className='cms-pseo__schema-actions'>
                      <button
                        type='button'
                        className='cms-studio__icon-btn'
                        title='Edit'
                        onClick={() => setEditing({ item })}
                        disabled={!canWrite}
                      >
                        <Pencil size={13} aria-hidden />
                      </button>
                      <button
                        type='button'
                        className='cms-studio__icon-btn'
                        title='Delete'
                        onClick={() => setDeleting(item)}
                        disabled={!canWrite}
                      >
                        <Trash2 size={13} aria-hidden />
                      </button>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <button
            type='button'
            className='cms-btn cms-pseo__wide'
            onClick={() => setEditing({ item: null })}
            disabled={!canWrite || busy}
          >
            <Plus size={13} aria-hidden />
            Add schema
          </button>
        </Section>
      )}

      {editing && (
        <StudioSchemaDialog
          initial={editing.item}
          path={page.path}
          busy={save.isPending}
          onSave={saveSchema}
          onClose={() => setEditing(null)}
        />
      )}

      {deleting && (
        <StudioDialog
          title='Delete this schema?'
          onClose={() => setDeleting(null)}
          footer={
            <>
              <button type='button' className='cms-btn' onClick={() => setDeleting(null)} disabled={save.isPending}>
                Cancel
              </button>
              <button type='button' className='cms-btn cms-btn--danger' onClick={deleteSchema} disabled={save.isPending}>
                {save.isPending ? 'Deleting…' : 'Delete'}
              </button>
            </>
          }
        >
          <p>
            “{schemaTitle(deleting)}” is removed from {page.path}. This cannot be undone.
          </p>
        </StudioDialog>
      )}

      {confirmReset && (
        <StudioDialog
          title='Clear everything for this page?'
          onClose={() => setConfirmReset(false)}
          footer={
            <>
              <button type='button' className='cms-btn' onClick={() => setConfirmReset(false)} disabled={remove.isPending}>
                Cancel
              </button>
              <button type='button' className='cms-btn cms-btn--danger' onClick={onReset} disabled={remove.isPending}>
                {remove.isPending ? 'Clearing…' : 'Clear all'}
              </button>
            </>
          }
        >
          <p>
            The meta title, description and every schema saved for this page are removed. The page goes back to its built-in
            title and description.
          </p>
        </StudioDialog>
      )}
    </>
  );
}

export function PageDetailView() {
  const { can } = useAccess();
  const { page, showPagesList } = useStudio();
  const { data: catalog } = useSeoCatalog();
  const [tab, setTab] = useState<PanelTab>('seo');
  const canRead = can(PERMISSIONS.CMS_READ);
  const canWrite = can(PERMISSIONS.CMS_WRITE) && Boolean(catalog?.tableReady);
  const hasSeo = page.key !== '';
  const pageUrl = `aapkatourism.com${page.path === '/' ? '' : page.path}`;

  return (
    <>
      <div className='cms-pseo__head'>
        <h2 className='cms-pseo__title'>
          <button type='button' className='cms-pseo__back' onClick={showPagesList} aria-label='Back to all pages' title='All pages'>
            <ArrowLeft size={16} strokeWidth={2} aria-hidden />
          </button>
          {page.label}
        </h2>
        <span className='cms-pseo__page-path' title={pageUrl}>
          {pageUrl}
        </span>
      </div>

      {hasSeo && canRead && (
        <div className='cms-studio__tabs' role='tablist'>
          {(['seo', 'schema'] as const).map((t) => (
            <button
              key={t}
              type='button'
              role='tab'
              aria-selected={tab === t}
              className={`cms-studio__tab${tab === t ? ' is-active' : ''}`}
              onClick={() => setTab(t)}
            >
              {t === 'seo' ? 'SEO' : 'Schema'}
            </button>
          ))}
        </div>
      )}

      <div className='cms-studio__panel-scroll'>
        {catalog && !catalog.tableReady && hasSeo && (
          <p className='cms-pseo__alert'>
            <AlertTriangle size={13} aria-hidden />
            The page_seo table is not set up yet. Run docs/page-seo.sql in Supabase.
          </p>
        )}
        {!hasSeo ? (
          <p className='cms-pseo__hint cms-pseo__pad'>
            This page has no page SEO settings here. Blog posts keep their own SEO inside each post.
          </p>
        ) : canRead ? (
          <PageSeoEditor key={page.key} page={page} canWrite={canWrite} tab={tab} />
        ) : (
          <p className='cms-pseo__hint cms-pseo__pad'>Your role can’t edit page SEO.</p>
        )}
      </div>
    </>
  );
}
