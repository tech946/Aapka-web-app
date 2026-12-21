'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAccess } from '@/hooks/use-access';
import { useAreaPathname } from '@/hooks/use-area-pathname';
import { cmsPublicHref, type AccessArea } from '@/lib/access';
import { DashboardLoader } from './DashboardLoader';

interface AccessGuardProps {
  area?: AccessArea;
  loader?: ReactNode;
  children: ReactNode;
}

export function AccessGuard({ area = 'dashboard', loader, children }: AccessGuardProps) {
  const pathname = useAreaPathname();
  const router = useRouter();
  const { loading, canVisit, landingPath, cmsLandingPath } = useAccess();
  const allowed = canVisit(pathname);
  const fallback = cmsPublicHref(area === 'cms' ? cmsLandingPath : landingPath);

  useEffect(() => {
    if (!loading && !allowed) router.replace(fallback);
  }, [loading, allowed, fallback, router]);

  if (loading || !allowed) return <>{loader ?? <DashboardLoader />}</>;
  return <>{children}</>;
}
