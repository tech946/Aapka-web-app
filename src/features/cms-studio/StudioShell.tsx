'use client';

import { StudioEditPost } from './blog/StudioEditPost';
import { StudioCanvas } from './StudioCanvas';
import { StudioProvider, useStudio } from './StudioProvider';
import { StudioSidebar } from './StudioSidebar';
import { StudioTopBar } from './StudioTopBar';
import './cms-studio.css';

function StudioWorkspace() {
  const { postId } = useStudio();

  if (postId) return <StudioEditPost key={postId} id={postId} />;

  return (
    <div className='cms-studio__workspace'>
      <div className='cms-studio__stage'>
        <StudioCanvas />
      </div>
      <StudioSidebar />
    </div>
  );
}

export function StudioEditor() {
  return (
    <StudioProvider>
      <div className='desert-ember cms-studio'>
        <StudioTopBar />
        <div className='cms-studio__body'>
          <main className='cms-studio__main'>
            <StudioWorkspace />
          </main>
        </div>
      </div>
    </StudioProvider>
  );
}
