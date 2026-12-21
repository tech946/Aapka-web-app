'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useUserRoles } from '@/hooks/use-roles';
import { AREA_LOGIN, cmsPublicHref, type AccessArea } from '@/lib/access';
import { AccessGuard } from './AccessGuard';
import { DashboardLoader } from './DashboardLoader';

interface DashboardSessionProps {
  area?: AccessArea;
  loader?: ReactNode;
  children: ReactNode;
}

export function DashboardSession({ area = 'dashboard', loader, children }: DashboardSessionProps) {
  const router = useRouter();
  const { user, loading } = useUserRoles();
  const hadLoading = useRef(false);

  useEffect(() => {
    if (loading) hadLoading.current = true;
  }, [loading]);

  useEffect(() => {
    if (!hadLoading.current || loading || user !== null) return;
    router.replace(cmsPublicHref(AREA_LOGIN[area]));
  }, [loading, user, router, area]);

  if (loading || user === null) return <>{loader ?? <DashboardLoader />}</>;
  return (
    <AccessGuard area={area} loader={loader}>
      {children}
    </AccessGuard>
  );
}
