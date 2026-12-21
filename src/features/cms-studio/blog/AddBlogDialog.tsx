'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { errorMessage } from '@/lib/api/client';
import { fieldErrors, type FieldErrors } from '@/lib/forms';
import { slugify } from '@/lib/slug';
import { useBlogTerms, useSavePost } from '@/features/blog/hooks';
import { EMPTY_POST_FORM } from '@/features/blog/post-form';
import { blogPostInputSchema } from '@/features/blog/schemas';
import { StudioDialog } from '../controls';

export function AddBlogDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const savePost = useSavePost();
  const { data: categories = [] } = useBlogTerms('categories');
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});

  const changeTitle = (value: string) => {
    setTitle(value);
    if (!slugTouched) setSlug(slugify(value));
    setErrors(({ title: _, ...rest }) => rest);
  };

  const submit = async () => {
    const parsed = blogPostInputSchema.safeParse({
      ...EMPTY_POST_FORM,
      title,
      slug,
      excerpt,
      categoryId: categoryId || null,
      status: 'draft',
    });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    try {
      const saved = await savePost.mutateAsync({ input: parsed.data });
      toast.success('Draft created. Write the post now.');
      onCreated(saved.id);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not create the post.'));
    }
  };

  return (
    <StudioDialog
      title='Add blog post'
      onClose={onClose}
      footer={
        <>
          <button type='button' className='cms-btn' onClick={onClose} disabled={savePost.isPending}>
            Cancel
          </button>
          <button type='button' className='cms-btn cms-btn--brand' onClick={submit} disabled={savePost.isPending}>
            {savePost.isPending ? 'Creating…' : 'Create draft'}
          </button>
        </>
      }
    >
      <label className='cms-studio__field'>
        <span className='cms-studio__field-head'>Title</span>
        <input
          className='cms-studio__input'
          value={title}
          onChange={(e) => changeTitle(e.target.value)}
          placeholder='e.g. 10 things to do in Dubai Marina'
          maxLength={200}
          autoFocus
        />
        {errors.title && <span className='cms-studio__field-error'>{errors.title}</span>}
      </label>

      <label className='cms-studio__field'>
        <span className='cms-studio__field-head cms-studio__field-head--wrap'>
          Slug
          <span className='cms-studio__field-url'>aapkatourism.com/blogs/{slug || slugify(title) || '…'}</span>
        </span>
        <input
          className='cms-studio__input'
          value={slug}
          onChange={(e) => {
            setSlugTouched(true);
            setSlug(e.target.value);
            setErrors(({ slug: _, ...rest }) => rest);
          }}
          placeholder='filled from the title'
        />
        {errors.slug && <span className='cms-studio__field-error'>{errors.slug}</span>}
      </label>

      <label className='cms-studio__field'>
        <span className='cms-studio__field-head'>
          Category
          <span className='cms-studio__counter'>Optional</span>
        </span>
        <select className='cms-studio__input' value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value=''>No category</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>

      <label className='cms-studio__field'>
        <span className='cms-studio__field-head'>
          Short summary
          <span className='cms-studio__counter'>{excerpt.length}/500</span>
        </span>
        <textarea
          className='cms-studio__input cms-studio__textarea'
          rows={3}
          maxLength={500}
          value={excerpt}
          onChange={(e) => setExcerpt(e.target.value)}
          placeholder='Shown on blog cards. You can add it later.'
        />
        {errors.excerpt && <span className='cms-studio__field-error'>{errors.excerpt}</span>}
      </label>
    </StudioDialog>
  );
}
