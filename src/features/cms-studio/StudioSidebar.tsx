'use client';

import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, FileText, Search } from 'lucide-react';
import { useAccess } from '@/hooks/use-access';
import { PERMISSIONS } from '@/lib/access';
import { errorMessage } from '@/lib/api/client';
import { useBlogPosts } from '@/features/blog/hooks';
import { useSeoCatalog } from '@/features/seo/hooks';
import { BlogPostsList } from './blog/BlogPostsList';
import { toStudioPage } from './resolve-page';
import { PageDetailView } from './seo/PageSeoPanel';
import { ListSkeleton } from './Skeletons';
import { useStudio } from './StudioProvider';
import { PAGE_GROUP_ORDER } from './studio-data';

function PagesListView() {
  const { page, selectPage } = useStudio();
  const { data, isLoading, error } = useSeoCatalog();
  const [query, setQuery] = useState('');
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => new Set([page.group, 'Main pages']));
  const searching = query.trim() !== '';

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const items = data?.items ?? [];
    const filtered = q ? items.filter((i) => `${i.label} ${i.path}`.toLowerCase().includes(q)) : items;
    return PAGE_GROUP_ORDER.map((group) => ({ group, items: filtered.filter((i) => i.group === group) })).filter(
      (g) => g.items.length > 0
    );
  }, [data, query]);

  const toggleGroup = (group: string) =>
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(group)) next.delete(group);
      else next.add(group);
      return next;
    });

  return (
    <>
      <label className='cms-studio__flyout-search'>
        <Search size={14} aria-hidden />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder='Search pages' aria-label='Search pages' />
      </label>
      <div className='cms-studio__flyout-body' role='list' aria-label='Website pages'>
        {isLoading && <ListSkeleton rows={12} />}
        {error && <p className='cms-studio__flyout-empty'>{errorMessage(error)}</p>}
        {!isLoading && !error && groups.length === 0 && (
          <p className='cms-studio__flyout-empty'>No pages match “{query}”.</p>
        )}
        {groups.map(({ group, items }) => {
          const expanded = searching || openGroups.has(group);
          const edited = items.filter((i) => i.customized).length;
          return (
            <div key={group} className='cms-studio__flyout-group'>
              <button
                type='button'
                className={`cms-studio__group-head${expanded ? ' is-open' : ''}`}
                onClick={() => toggleGroup(group)}
                aria-expanded={expanded}
              >
                <ChevronDown size={12} className='cms-studio__group-chev' aria-hidden />
                <span className='cms-studio__group-name'>{group}</span>
                {edited > 0 && <span className='cms-studio__group-edited'>{edited} edited</span>}
                <span className='cms-studio__group-count'>{items.length}</span>
              </button>
              {expanded &&
                items.map((item) => {
                  const current = item.key === page.key;
                  return (
                    <button
                      key={item.key}
                      type='button'
                      role='listitem'
                      className={`cms-studio__page-row${current ? ' is-active' : ''}`}
                      onClick={() => selectPage(toStudioPage(item))}
                      title={`${item.label} · ${item.path}`}
                    >
                      <FileText size={14} strokeWidth={1.75} aria-hidden />
                      <span className='cms-studio__page-name'>{item.label}</span>
                      {item.customized && (
                        <span className='cms-studio__page-tag'>{item.blockCount ? `${item.blockCount} schema` : 'SEO'}</span>
                      )}
                      <ChevronRight size={14} className='cms-pages__go' aria-hidden />
                    </button>
                  );
                })}
            </div>
          );
        })}
      </div>
    </>
  );
}

function BlogsCount() {
  const { data } = useBlogPosts({ page: 1, pageSize: 1 });
  return data ? <span className='cms-pages__count'>{data.total}</span> : null;
}

function ListView() {
  const { can } = useAccess();
  const { sidebarTab, setSidebarTab } = useStudio();
  const { data: catalog } = useSeoCatalog();
  const canBlogs = can(PERMISSIONS.BLOG_READ);
  const tab = canBlogs ? sidebarTab : 'pages';

  return (
    <>
      <div className='cms-studio__tabs cms-pages__tabs' role='tablist' aria-label='Content type'>
        <button
          type='button'
          role='tab'
          aria-selected={tab === 'pages'}
          className={tab === 'pages' ? 'cms-studio__tab is-active' : 'cms-studio__tab'}
          onClick={() => setSidebarTab('pages')}
        >
          Pages
          {catalog && <span className='cms-pages__count'>{catalog.items.length}</span>}
        </button>
        {canBlogs && (
          <button
            type='button'
            role='tab'
            aria-selected={tab === 'blogs'}
            className={tab === 'blogs' ? 'cms-studio__tab is-active' : 'cms-studio__tab'}
            onClick={() => setSidebarTab('blogs')}
          >
            Blogs
            <BlogsCount />
          </button>
        )}
      </div>
      {tab === 'pages' ? <PagesListView /> : <BlogPostsList />}
    </>
  );
}

export function StudioSidebar() {
  const { sidebar } = useStudio();
  return (
    <aside className='cms-studio__panel' aria-label={sidebar === 'pages' ? 'Pages and blogs' : 'Page SEO and schema'}>
      {sidebar === 'pages' ? <ListView /> : <PageDetailView />}
    </aside>
  );
}
