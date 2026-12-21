'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { errorMessage } from '@/lib/api/client';
import { fieldErrors, type FieldErrors } from '@/lib/forms';
import { slugify } from '@/lib/slug';
import { TAXONOMY_META, type TaxonomyKind } from '@/features/blog/constants';
import { useSaveTerm } from '@/features/blog/hooks';
import { blogTermInputSchema } from '@/features/blog/schemas';
import type { BlogTerm } from '@/features/blog/types';
import { StudioDialog } from '../controls';

export function TermDialog({ kind, term, onClose }: { kind: TaxonomyKind; term?: BlogTerm; onClose: () => void }) {
  const meta = TAXONOMY_META[kind];
  const saveTerm = useSaveTerm(kind);
  const [name, setName] = useState(term?.name ?? '');
  const [slug, setSlug] = useState(term?.slug ?? '');
  const [description, setDescription] = useState(term?.description ?? '');
  const [errors, setErrors] = useState<FieldErrors>({});

  const submit = async () => {
    const parsed = blogTermInputSchema.safeParse({ name, slug, description });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    try {
      await saveTerm.mutateAsync({ id: term?.id, input: parsed.data });
      toast.success(`${meta.singular} ${term ? 'updated' : 'added'}.`);
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <StudioDialog
      title={`${term ? 'Edit' : 'Add'} ${meta.singular.toLowerCase()}`}
      onClose={onClose}
      footer={
        <>
          <button type='button' className='cms-btn' onClick={onClose}>
            Cancel
          </button>
          <button type='button' className='cms-btn cms-btn--brand' onClick={submit} disabled={saveTerm.isPending}>
            {saveTerm.isPending ? 'Saving…' : 'Save'}
          </button>
        </>
      }
    >
      <label className='cms-studio__field'>
        <span className='cms-studio__field-head'>Name</span>
        <input className='cms-studio__input' value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        {errors.name && <span className='cms-studio__field-error'>{errors.name}</span>}
      </label>
      <label className='cms-studio__field'>
        <span className='cms-studio__field-head'>
          Slug
          <span>Leave empty for “{slugify(name) || '…'}”</span>
        </span>
        <input className='cms-studio__input' value={slug} onChange={(e) => setSlug(e.target.value)} />
        {errors.slug && <span className='cms-studio__field-error'>{errors.slug}</span>}
      </label>
      <label className='cms-studio__field'>
        <span className='cms-studio__field-head'>Description</span>
        <textarea
          className='cms-studio__input cms-studio__textarea'
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        {errors.description && <span className='cms-studio__field-error'>{errors.description}</span>}
      </label>
    </StudioDialog>
  );
}
