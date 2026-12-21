'use client';

import { DashboardSession } from '@/components/dashboard/DashboardSession';
import { StudioSkeleton } from '@/features/cms-studio/Skeletons';
import '@/app/(dashboard)/dashboard/dashboard.css';
import '@/app/(dashboard)/dashboard/crm-shell.css';
import '@/app/(dashboard)/dashboard/crm-pages.css';
import '@/app/(dashboard)/dashboard/dashboard-kit.css';

export default function CmsDashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardSession area='cms' loader={<StudioSkeleton />}>
      {children}
    </DashboardSession>
  );
}
