'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, FileText, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAccess } from '@/hooks/use-access';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { PERMISSIONS, mainSiteHref } from '@/lib/access';
import { errorMessage } from '@/lib/api/client';
import { formatDate } from '@/lib/format';
import { BLOG_STATUSES, BLOG_STATUS_META, type BlogStatus } from '@/features/blog/constants';
import { useBlogPosts, useDeletePost } from '@/features/blog/hooks';
import type { BlogPostSummary } from '@/features/blog/types';
import { Segmented, StudioDialog } from '../controls';
import { ListSkeleton } from '../Skeletons';
import { useStudio } from '../StudioProvider';
import { AddBlogDialog } from './AddBlogDialog';
import { StatusPill } from './StatusPill';
import './studio-blog.css';

type StatusFilter = BlogStatus | 'all';

const PAGE_SIZE = 25;

const STATUS_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'All' },
  ...BLOG_STATUSES.map((s) => ({ value: s as StatusFilter, label: BLOG_STATUS_META[s].label })),
];

export function BlogPostsList() {
  const { can } = useAccess();
  const { postId, openPost, closePost } = useStudio();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<BlogPostSummary | null>(null);
  const debouncedSearch = useDebouncedValue(search);
  const deletePost = useDeletePost();

  const { data, isLoading, error } = useBlogPosts({
    search: debouncedSearch,
    status: status === 'all' ? undefined : status,
    page,
    pageSize: PAGE_SIZE,
  });

  const posts = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = Boolean(debouncedSearch || status !== 'all');

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await deletePost.mutateAsync(deleting.id);
      if (postId === deleting.id) closePost();
      toast.success('Post deleted.');
      setDeleting(null);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <>
      <div className='cms-flyout__tools'>
        {can(PERMISSIONS.BLOG_WRITE) && (
          <button type='button' className='cms-btn cms-btn--brand cms-flyout__new' onClick={() => setAdding(true)}>
            <Plus size={14} strokeWidth={2.25} aria-hidden />
            Add blog
          </button>
        )}
        <label className='cms-studio__flyout-search cms-flyout__search'>
          <Search size={14} aria-hidden />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder='Search posts'
            aria-label='Search posts'
          />
        </label>
        <Segmented
          label='Status'
          options={STATUS_OPTIONS}
          value={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        />
      </div>

      <div className='cms-studio__flyout-body'>
        {isLoading ? (
          <ListSkeleton rows={8} />
        ) : error ? (
          <p className='cms-studio__flyout-empty'>{errorMessage(error)}</p>
        ) : posts.length === 0 ? (
          <p className='cms-studio__flyout-empty'>{filtered ? 'No posts match.' : 'No posts yet. Add the first one.'}</p>
        ) : (
          posts.map((p) => (
            <div key={p.id} className={`cms-flyout__post${postId === p.id ? ' is-active' : ''}`}>
              <button type='button' className='cms-flyout__post-main' onClick={() => openPost(p.id)} title={p.title}>
                {p.coverImageUrl ? (
                  <img src={p.coverImageUrl} alt='' />
                ) : (
                  <span className='cms-flyout__thumb'>
                    <FileText size={14} strokeWidth={1.5} aria-hidden />
                  </span>
                )}
                <span className='cms-flyout__post-text'>
                  <span className='cms-flyout__post-title'>{p.title}</span>
                  <span className='cms-flyout__post-meta'>
                    <StatusPill status={p.status} />
                    <span>{formatDate(p.updatedAt)}</span>
                  </span>
                </span>
              </button>
              <span className='cms-flyout__post-actions'>
                {p.status === 'published' && (
                  <a
                    className='cms-studio__icon-btn'
                    href={mainSiteHref(`/blogs/${p.slug}`)}
                    target='_blank'
                    rel='noopener noreferrer'
                    title='View on site'
                  >
                    <ExternalLink size={14} aria-hidden />
                  </a>
                )}
                {can(PERMISSIONS.BLOG_DELETE) && (
                  <button type='button' className='cms-studio__icon-btn' title='Delete' onClick={() => setDeleting(p)}>
                    <Trash2 size={14} aria-hidden />
                  </button>
                )}
              </span>
            </div>
          ))
        )}
      </div>

      {totalPages > 1 && (
        <div className='cms-flyout__pager'>
          <button
            type='button'
            className='cms-studio__icon-btn'
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            aria-label='Previous page'
          >
            <ChevronLeft size={14} aria-hidden />
          </button>
          <span>
            {page} / {totalPages}
          </span>
          <button
            type='button'
            className='cms-studio__icon-btn'
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
            aria-label='Next page'
          >
            <ChevronRight size={14} aria-hidden />
          </button>
        </div>
      )}

      {adding && (
        <AddBlogDialog
          onClose={() => setAdding(false)}
          onCreated={(id) => {
            setAdding(false);
            openPost(id);
          }}
        />
      )}

      {deleting && (
        <StudioDialog
          title='Delete post'
          onClose={() => setDeleting(null)}
          footer={
            <>
              <button type='button' className='cms-btn' onClick={() => setDeleting(null)} disabled={deletePost.isPending}>
                Cancel
              </button>
              <button type='button' className='cms-btn cms-btn--danger' onClick={confirmDelete} disabled={deletePost.isPending}>
                {deletePost.isPending ? 'Deleting…' : 'Delete'}
              </button>
            </>
          }
        >
          <p>
            <strong>{deleting.title}</strong> will be deleted permanently
            {deleting.status === 'published' ? ' and removed from the website' : ''}.
          </p>
        </StudioDialog>
      )}
    </>
  );
}
