'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, Monitor, Smartphone, Tablet } from 'lucide-react';
import { CMS_LOGIN, cmsPublicHref } from '@/lib/access';
import { useUserStore } from '@/store/user-store';
import { useStudio } from './StudioProvider';
import { BREAKPOINTS, CANVAS_ZOOM, type BreakpointId } from './studio-data';

const BREAKPOINT_ICONS: Record<BreakpointId, React.ReactNode> = {
  desktop: <Monitor size={16} strokeWidth={2} aria-hidden />,
  tablet: <Tablet size={16} strokeWidth={2} aria-hidden />,
  mobile: <Smartphone size={16} strokeWidth={2} aria-hidden />,
};

function LogoutButton() {
  const router = useRouter();
  const clearUser = useUserStore((s) => s.clearUser);
  const [loggingOut, setLoggingOut] = useState(false);

  const logOut = async () => {
    setLoggingOut(true);
    try {
      const res = await fetch('/api/logout', { method: 'POST' });
      if (res.ok) {
        clearUser();
        router.push(cmsPublicHref(CMS_LOGIN));
      }
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <button type='button' className='cms-studio__logout' onClick={logOut} disabled={loggingOut}>
      <LogOut size={15} strokeWidth={2} aria-hidden />
      {loggingOut ? 'Logging out…' : 'Log out'}
    </button>
  );
}

export function StudioTopBar() {
  const { postId, breakpoint, setBreakpoint, canvasScale } = useStudio();

  return (
    <header className='cms-studio__topbar'>
      <div className='cms-studio__topbar-start'>
        <span className='cms-studio__brand'>
          <img src='/brand/aapka-sun-mark.png' alt='' width={40} height={20} />
          <span className='cms-studio__brand-name'>Aapka Tourism</span>
          <span className='cms-studio__brand-tag'>CMS</span>
        </span>
      </div>

      {!postId && (
        <div className='cms-studio__topbar-center'>
          <div className='cms-studio__breakpoints' role='group' aria-label='Breakpoint'>
            {BREAKPOINTS.map((bp) => (
              <button
                key={bp.id}
                type='button'
                className={`cms-studio__breakpoint${breakpoint.id === bp.id ? ' is-active' : ''}`}
                onClick={() => setBreakpoint(bp)}
                aria-pressed={breakpoint.id === bp.id}
                title={bp.label}
              >
                {BREAKPOINT_ICONS[bp.id]}
                <span className='cms-studio__breakpoint-label'>{bp.short}</span>
              </button>
            ))}
          </div>
          <span className='cms-studio__width'>
            {breakpoint.width}
            <span>PX</span>
          </span>
          <span className='cms-studio__zoom' title={
              breakpoint.id === 'desktop'
                ? 'Desktop fills the full canvas width'
                : `Shown at up to ${Math.round(CANVAS_ZOOM * 100)}%, smaller when the canvas is narrower`
            }>
            {Math.round(canvasScale * 100)}%
          </span>
        </div>
      )}

      <div className='cms-studio__topbar-end'>
        <LogoutButton />
      </div>
    </header>
  );
}
