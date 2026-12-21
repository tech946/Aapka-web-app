'use client';

import type { CSSProperties } from 'react';
import './cms-studio.css';

interface BoneProps {
  w?: number | string;
  h?: number | string;
  light?: boolean;
  round?: boolean;
  style?: CSSProperties;
}

export function Bone({ w = '100%', h = 12, light, round, style }: BoneProps) {
  return (
    <span
      className={`cms-skel${light ? ' cms-skel--light' : ''}${round ? ' cms-skel--round' : ''}`}
      style={{ width: w, height: h, ...style }}
      aria-hidden
    />
  );
}

export function CanvasPageSkeleton() {
  return (
    <div className='cms-skel-page' aria-hidden>
      <div className='cms-skel-page__nav'>
        <Bone light w={96} h={20} />
        <div className='cms-skel-page__links'>
          <Bone light w={56} />
          <Bone light w={56} />
          <Bone light w={56} />
          <Bone light w={88} h={28} round />
        </div>
      </div>
      <div className='cms-skel-page__hero'>
        <Bone light w='55%' h={36} />
        <Bone light w='40%' h={14} />
        <Bone light w={160} h={40} round />
      </div>
      <div className='cms-skel-page__cards'>
        {[0, 1, 2].map((i) => (
          <div key={i} className='cms-skel-page__card'>
            <Bone light h={120} />
            <Bone light w='70%' />
            <Bone light w='45%' />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ListSkeleton({ rows = 10 }: { rows?: number }) {
  return (
    <div className='cms-skel-list' aria-busy='true' aria-label='Loading'>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className='cms-skel-list__row'>
          <Bone w={13} h={13} />
          <Bone w={`${45 + ((i * 17) % 45)}%`} />
        </div>
      ))}
    </div>
  );
}

function PanelSkeleton() {
  return (
    <aside className='cms-studio__panel cms-skel-panel' aria-hidden>
      <div className='cms-studio__tabs cms-skel-panel__tabs'>
        <Bone w={34} />
        <Bone w={50} />
      </div>
      {[0, 1, 2].map((s) => (
        <div key={s} className='cms-skel-panel__section'>
          <Bone w={90} h={14} />
          {[0, 1].map((r) => (
            <div key={r} className='cms-skel-panel__field'>
              <Bone w={70} h={10} />
              <Bone h={s === 0 && r === 1 ? 72 : 28} />
            </div>
          ))}
        </div>
      ))}
    </aside>
  );
}

export function EditorSkeleton() {
  return (
    <div className='cms-skel-editor' aria-busy='true' aria-label='Loading post'>
      <div className='cms-skel-editor__canvas'>
        <div className='cms-skel-editor__paper'>
          <Bone light w='65%' h={34} />
          <Bone light w={240} h={22} />
          <Bone light h={36} style={{ marginTop: 24 }} />
          <Bone light h={260} />
          <Bone light w='30%' style={{ marginTop: 16 }} />
          <Bone light h={72} />
        </div>
      </div>
      <PanelSkeleton />
    </div>
  );
}

export function StudioSkeleton() {
  return (
    <div className='desert-ember cms-studio' aria-busy='true' aria-label='Loading the CMS'>
      <header className='cms-studio__topbar'>
        <div className='cms-studio__topbar-start'>
          <span className='cms-studio__brand'>
            <Bone w={28} h={16} />
            <Bone w={96} h={14} />
          </span>
        </div>
        <div className='cms-studio__topbar-center'>
          <Bone w={150} h={22} />
          <Bone w={60} h={12} />
        </div>
        <div className='cms-studio__topbar-end'>
          <Bone w={92} h={32} round />
        </div>
      </header>
      <div className='cms-studio__body'>
        <main className='cms-studio__main'>
          <div className='cms-studio__workspace'>
            <div className='cms-studio__stage'>
              <div className='cms-studio__canvas'>
                <div className='cms-studio__frame'>
                  <CanvasPageSkeleton />
                </div>
              </div>
            </div>
            <PanelSkeleton />
          </div>
        </main>
      </div>
    </div>
  );
}
