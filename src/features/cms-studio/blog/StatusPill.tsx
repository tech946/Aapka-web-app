import { BLOG_STATUS_META, type BlogStatus } from '@/features/blog/constants';

export function StatusPill({ status }: { status: BlogStatus }) {
  return <span className={`cms-blog__status cms-blog__status--${status}`}>{BLOG_STATUS_META[status].label}</span>;
}
