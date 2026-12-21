'use client';

import { X } from 'lucide-react';
import { errorMessage } from '@/lib/api/client';
import { useBlogPost } from '@/features/blog/hooks';
import { EditorSkeleton } from '../Skeletons';
import { NEW_POST, useStudio } from '../StudioProvider';
import { StudioPostEditor } from './StudioPostEditor';
import './studio-blog.css';

function ExistingPost({ id }: { id: string }) {
  const { closePost } = useStudio();
  const { data: post, isLoading, error } = useBlogPost(id);

  if (post) return <StudioPostEditor key={`${post.id}-${post.updatedAt}`} post={post} />;
  if (isLoading) return <EditorSkeleton />;

  return (
    <div className='cms-blog'>
      <div className='cms-blog__empty'>
        <p>{errorMessage(error, 'Post not found.')}</p>
        <button type='button' className='cms-btn' onClick={closePost}>
          <X size={14} aria-hidden />
          Close
        </button>
      </div>
    </div>
  );
}

export function StudioEditPost({ id }: { id: string }) {
  if (id === NEW_POST) return <StudioPostEditor key={NEW_POST} />;
  return <ExistingPost id={id} />;
}
