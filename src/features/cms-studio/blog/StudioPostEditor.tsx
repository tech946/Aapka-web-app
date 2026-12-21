'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Braces, ExternalLink, ImagePlus, Lock, RefreshCw, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAccess } from '@/hooks/use-access';
import { useUnsavedChangesWarning } from '@/hooks/use-unsaved-changes';
import { PERMISSIONS, mainSiteHref } from '@/lib/access';
import { errorMessage } from '@/lib/api/client';
import { fieldErrors, type FieldErrors } from '@/lib/forms';
import { formatDateTime } from '@/lib/format';
import { slugify } from '@/lib/slug';
import { cleanupUploads, pickImageFile, uploadImage } from '@/lib/upload-client';
import { BLOG_UPLOAD_FOLDER, SEO_DESCRIPTION_MAX, SEO_TITLE_MAX, type BlogStatus } from '@/features/blog/constants';
import { useBlogTerms, useSavePost } from '@/features/blog/hooks';
import {
  EMPTY_POST_FORM,
  postToForm,
  saveActionsFor,
  schemaErrorMessage,
  schemaPreviewContext,
  withoutSchemaErrors,
  type PostFormValues,
  type SaveAction,
} from '@/features/blog/post-form';
import { blogPostInputSchema } from '@/features/blog/schemas';
import { SchemaEditor } from '@/features/blog/components/SchemaEditor';
import type { BlogPost } from '@/features/blog/types';
import { Counter, Row, Section, StudioDialog, Toggle } from '../controls';
import { useStudio } from '../StudioProvider';
import { ARTICLE_TYPE_META } from '@/features/blog/structured-data/catalog';
import { BlockEditor } from './BlockEditor';
import { QuickAddTerm } from './QuickAddTerm';
import { StatusPill } from './StatusPill';
import './studio-blog.css';

interface CoverImageFieldProps {
  value: string;
  onChange: (url: string) => void;
  onUploaded: (url: string) => void;
  onBusyChange: (busy: boolean) => void;
}

function CoverImageField({ value, onChange, onUploaded, onBusyChange }: CoverImageFieldProps) {
  const [uploading, setUploading] = useState(false);

  const upload = async () => {
    const file = await pickImageFile();
    if (!file) return;
    setUploading(true);
    onBusyChange(true);
    try {
      const url = await uploadImage(file, BLOG_UPLOAD_FOLDER);
      onUploaded(url);
      onChange(url);
    } catch (err) {
      toast.error(errorMessage(err, 'Image upload failed.'));
    } finally {
      setUploading(false);
      onBusyChange(false);
    }
  };

  return (
    <div className='cms-blog__cover'>
      <button type='button' className='cms-blog__cover-preview' onClick={upload} disabled={uploading}>
        {value ? (
          <img src={value} alt='' />
        ) : (
          <span className='cms-blog__cover-empty'>
            <ImagePlus size={18} strokeWidth={1.5} aria-hidden />
            {uploading ? 'Uploading…' : 'Upload cover image'}
          </span>
        )}
      </button>
      <div className='cms-blog__cover-row'>
        <input
          type='url'
          className='cms-studio__input'
          value={value}
          placeholder='…or paste an image URL'
          onChange={(e) => onChange(e.target.value)}
          aria-label='Cover image URL'
        />
        {value && (
          <>
            <button type='button' className='cms-studio__icon-btn' onClick={upload} disabled={uploading} title='Replace image'>
              <RefreshCw size={13} aria-hidden />
            </button>
            <button type='button' className='cms-studio__icon-btn' onClick={() => onChange('')} title='Remove image'>
              <Trash2 size={13} aria-hidden />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function TitleField({ value, onChange, hasError }: { value: string; onChange: (value: string) => void; hasError: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={1}
      className={`cms-blog__title-input${hasError ? ' has-error' : ''}`}
      placeholder='Add title'
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\n/g, ' '))}
      aria-label='Title'
    />
  );
}

function FieldError({ message }: { message?: string }) {
  return message ? <p className='cms-blog__field-error'>{message}</p> : null;
}

export function StudioPostEditor({ post }: { post?: BlogPost }) {
  const { openPost, closePost } = useStudio();
  const [confirmClose, setConfirmClose] = useState(false);
  const [schemaOpen, setSchemaOpen] = useState(false);
  const [bodyUploading, setBodyUploading] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const sessionUploads = useRef(new Set<string>());
  const imageBusy = bodyUploading || coverUploading;

  useEffect(() => {
    const uploads = sessionUploads.current;
    return () => cleanupUploads([...uploads]);
  }, []);
  const { can } = useAccess();
  const savePost = useSavePost();
  const { data: categories = [] } = useBlogTerms('categories');
  const { data: tags = [] } = useBlogTerms('tags');

  const initial = useMemo(() => (post ? postToForm(post) : EMPTY_POST_FORM), [post]);
  const [values, setValues] = useState<PostFormValues>(initial);
  const [slugTouched, setSlugTouched] = useState(Boolean(post));
  const [errors, setErrors] = useState<FieldErrors>({});

  const dirty = JSON.stringify(values) !== JSON.stringify(initial);
  useUnsavedChangesWarning(dirty && !savePost.isPending);

  const canPublish = can(PERMISSIONS.BLOG_PUBLISH);
  const canAddTerms = can(PERMISSIONS.BLOG_TAXONOMY);
  const status = post?.status ?? null;
  const actions = saveActionsFor(status, canPublish);
  const locked = actions.length === 0;
  const slugPreview = values.slug || slugify(values.title) || 'your-post';

  const set = <K extends keyof PostFormValues>(key: K, value: PostFormValues[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors(({ [key]: _, ...rest }) => rest);
  };

  const setTitle = (title: string) => {
    setValues((v) => ({ ...v, title, slug: slugTouched ? v.slug : slugify(title) }));
    setErrors(({ title: _, ...rest }) => rest);
  };

  const toggleTag = (id: string) =>
    set('tagIds', values.tagIds.includes(id) ? values.tagIds.filter((t) => t !== id) : [...values.tagIds, id]);

  const save = async (action: SaveAction) => {
    const parsed = blogPostInputSchema.safeParse({ ...values, status: action.status });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      toast.error('Please fix the highlighted fields.');
      return;
    }
    try {
      const saved = await savePost.mutateAsync({ id: post?.id, input: parsed.data });
      toast.success(successMessage(action.status, status));
      if (!post) openPost(saved.id);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not save the post.'));
    }
  };

  const seoTitle = values.seoTitle || values.title || 'Post title';
  const seoDescription = values.seoDescription || values.excerpt || 'The excerpt is used when the meta description is empty.';
  const schemaError = schemaErrorMessage(errors);

  return (
    <div className='cms-blog'>
      <div className='cms-blog__bar'>
        <div className='cms-blog__bar-start'>
          <button type='button' className='cms-btn cms-btn--ghost' onClick={() => (dirty ? setConfirmClose(true) : closePost())}>
            <X size={14} aria-hidden />
            Close
          </button>
          <span className='cms-blog__bar-divider' />
          <span className='cms-blog__bar-heading'>{values.title || (post ? 'Untitled post' : 'New post')}</span>
          {status && <StatusPill status={status} />}
        </div>
        <div className='cms-blog__bar-end'>
          {dirty && <span className='cms-blog__unsaved'>Unsaved changes</span>}
          {status === 'published' && post && (
            <a href={mainSiteHref(`/blogs/${post.slug}`)} target='_blank' rel='noopener noreferrer' className='cms-btn'>
              <ExternalLink size={13} aria-hidden />
              View
            </a>
          )}
          {actions.map((action) => (
            <button
              key={action.label}
              type='button'
              className={`cms-btn${action.primary ? ' cms-btn--brand' : ''}`}
              onClick={() => save(action)}
              disabled={savePost.isPending || imageBusy}
              title={imageBusy ? 'Wait for the image to finish uploading' : undefined}
            >
              {savePost.isPending && savePost.variables?.input.status === action.status ? 'Saving…' : action.label}
            </button>
          ))}
        </div>
      </div>

      {locked && (
        <div className='cms-blog__notice'>
          <Lock size={13} aria-hidden />
          This post is live on the website. Only a DM Admin or Super Admin can change it.
        </div>
      )}

      <div className='cms-blog__editor'>
        <div className='cms-blog__canvas'>
          <fieldset className='cms-blog__writer' disabled={locked}>
            <TitleField value={values.title} onChange={setTitle} hasError={Boolean(errors.title)} />
            <FieldError message={errors.title} />
            <BlockEditor
              key={post?.id ?? 'new'}
              value={values.contentHtml}
              onChange={(html) => set('contentHtml', html)}
              onUploaded={(url) => sessionUploads.current.add(url)}
              onBusyChange={setBodyUploading}
              uploadFolder={BLOG_UPLOAD_FOLDER}
              readOnly={locked}
            />
            <FieldError message={errors.contentHtml} />
          </fieldset>
        </div>

        <aside className='cms-studio__panel cms-blog__panel' aria-label='Post settings'>
          <div className='cms-studio__tabs'>
            <span className='cms-studio__tab is-active'>Post settings</span>
          </div>
          <fieldset className='cms-studio__panel-scroll cms-blog__panel-fields' disabled={locked}>
            <Section title='Status'>
              <Row label='Current'>{status ? <StatusPill status={status} /> : <span className='cms-blog__muted'>Not saved yet</span>}</Row>
              {post?.publishedAt && <Row label='Published'>{formatDateTime(post.publishedAt)}</Row>}
              {post && <Row label='Saved'>{formatDateTime(post.updatedAt)}</Row>}
              <div className='cms-blog__switch-row'>
                <span>Featured on blog home</span>
                <Toggle checked={values.isFeatured} onChange={(on) => set('isFeatured', on)} label='Featured on blog home' />
              </div>
              {!canPublish && status !== 'published' && (
                <p className='cms-blog__muted'>You can save drafts. A DM Admin publishes them.</p>
              )}
            </Section>

            <Section title='Permalink'>
              <label className='cms-studio__field'>
                <span className='cms-studio__field-head cms-studio__field-head--wrap'>
                  Slug
                  <span className='cms-studio__field-url'>aapkatourism.com/blogs/{slugPreview}</span>
                </span>
                <input
                  className='cms-studio__input'
                  value={values.slug}
                  placeholder={slugPreview}
                  onChange={(e) => {
                    setSlugTouched(true);
                    set('slug', e.target.value);
                  }}
                />
              </label>
              <FieldError message={errors.slug} />
            </Section>

            <Section title='Excerpt'>
              <label className='cms-studio__field'>
                <span className='cms-studio__field-head'>
                  Short summary
                  <Counter value={values.excerpt} max={500} />
                </span>
                <textarea
                  className='cms-studio__input cms-studio__textarea'
                  rows={4}
                  maxLength={500}
                  value={values.excerpt}
                  placeholder='Shown on blog cards'
                  onChange={(e) => set('excerpt', e.target.value)}
                />
              </label>
              <FieldError message={errors.excerpt} />
            </Section>

            <Section title='Cover image'>
              <CoverImageField
                value={values.coverImageUrl}
                onChange={(url) => set('coverImageUrl', url)}
                onUploaded={(url) => sessionUploads.current.add(url)}
                onBusyChange={setCoverUploading}
              />
              <label className='cms-studio__field'>
                <span className='cms-studio__field-head'>Alt text</span>
                <input
                  className='cms-studio__input'
                  value={values.coverImageAlt}
                  onChange={(e) => set('coverImageAlt', e.target.value)}
                />
              </label>
              <FieldError message={errors.coverImageAlt} />
            </Section>

            <Section title='Category'>
              <select
                className='cms-studio__input'
                value={values.categoryId ?? ''}
                onChange={(e) => set('categoryId', e.target.value || null)}
                aria-label='Category'
              >
                <option value=''>No category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {canAddTerms && (
                <QuickAddTerm kind='categories' placeholder='New category name' onCreated={(term) => set('categoryId', term.id)} />
              )}
            </Section>

            <Section title='Tags'>
              {tags.length === 0 ? (
                <p className='cms-blog__muted'>{canAddTerms ? 'No tags yet. Add the first one below.' : 'No tags yet.'}</p>
              ) : (
                <div className='cms-blog__chips'>
                  {tags.map((tag) => {
                    const on = values.tagIds.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        type='button'
                        className={`cms-blog__chip${on ? ' is-on' : ''}`}
                        aria-pressed={on}
                        onClick={() => toggleTag(tag.id)}
                      >
                        {tag.name}
                      </button>
                    );
                  })}
                </div>
              )}
              {canAddTerms && (
                <QuickAddTerm
                  kind='tags'
                  placeholder='New tag, e.g. Desert safari'
                  onCreated={(term) => set('tagIds', values.tagIds.includes(term.id) ? values.tagIds : [...values.tagIds, term.id])}
                />
              )}
            </Section>

            <Section title='SEO'>
              <label className='cms-studio__field'>
                <span className='cms-studio__field-head'>
                  SEO title
                  <Counter value={values.seoTitle} max={SEO_TITLE_MAX} />
                </span>
                <input
                  className='cms-studio__input'
                  maxLength={SEO_TITLE_MAX}
                  value={values.seoTitle}
                  placeholder='Defaults to the post title'
                  onChange={(e) => set('seoTitle', e.target.value)}
                />
              </label>
              <FieldError message={errors.seoTitle} />
              <label className='cms-studio__field'>
                <span className='cms-studio__field-head'>
                  Meta description
                  <Counter value={values.seoDescription} max={SEO_DESCRIPTION_MAX} />
                </span>
                <textarea
                  className='cms-studio__input cms-studio__textarea'
                  rows={4}
                  maxLength={SEO_DESCRIPTION_MAX}
                  value={values.seoDescription}
                  placeholder='Defaults to the excerpt'
                  onChange={(e) => set('seoDescription', e.target.value)}
                />
              </label>
              <FieldError message={errors.seoDescription} />
              <div className='cms-studio__serp' aria-label='Search preview'>
                <span className='cms-studio__serp-url'>aapkatourism.com/blogs/{slugPreview}</span>
                <span className='cms-studio__serp-title'>{seoTitle}</span>
                <span className='cms-studio__serp-text'>{seoDescription}</span>
              </div>
            </Section>

            <Section title='Structured data'>
              <div className='cms-blog__schema-summary'>
                <Braces size={16} strokeWidth={1.75} aria-hidden />
                <span>
                  <strong>{ARTICLE_TYPE_META[values.schema.articleType].label}</strong> schema is added automatically
                  {values.schema.blocks.length > 0
                    ? `, plus ${values.schema.blocks.length} extra block${values.schema.blocks.length === 1 ? '' : 's'}.`
                    : '.'}
                </span>
              </div>
              <button type='button' className='cms-btn cms-blog__wide' onClick={() => setSchemaOpen(true)}>
                Edit structured data
              </button>
              <FieldError message={schemaError ?? undefined} />
            </Section>
          </fieldset>
        </aside>
      </div>

      {schemaOpen && (
        <StudioDialog
          title='Structured data'
          size='lg'
          onClose={() => setSchemaOpen(false)}
          footer={
            <button type='button' className='cms-btn cms-btn--brand' onClick={() => setSchemaOpen(false)}>
              Done
            </button>
          }
        >
          <p>Changes here are saved with the post when you click Save draft or Publish.</p>
          <fieldset className='dashboard_root cms-blog__schema-paper' disabled={locked}>
            <SchemaEditor
              value={values.schema}
              onChange={(schema) => {
                set('schema', schema);
                setErrors(withoutSchemaErrors);
              }}
              preview={schemaPreviewContext(values, post, categories, tags)}
            />
          </fieldset>
        </StudioDialog>
      )}

      {confirmClose && (
        <StudioDialog
          title='Discard unsaved changes?'
          onClose={() => setConfirmClose(false)}
          footer={
            <>
              <button type='button' className='cms-btn' onClick={() => setConfirmClose(false)}>
                Keep editing
              </button>
              <button type='button' className='cms-btn cms-btn--danger' onClick={closePost}>
                Discard
              </button>
            </>
          }
        >
          <p>Your changes to this post haven’t been saved.</p>
        </StudioDialog>
      )}
    </div>
  );
}

function successMessage(next: BlogStatus, previous: BlogStatus | null): string {
  if (next === 'published') return previous === 'published' ? 'Post updated on the website.' : 'Post published.';
  if (previous === 'published') return 'Post unpublished and saved as a draft.';
  return 'Draft saved.';
}
