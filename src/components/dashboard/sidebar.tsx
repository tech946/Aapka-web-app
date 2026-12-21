'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { PriceMasterModal } from '@/app/(dashboard)/dashboard/price-master/PriceMasterClient';
import { PlatformFeeModal } from '@/app/(dashboard)/dashboard/platform-fee/PlatformFeeClient';
import { useAccess } from '@/hooks/use-access';
import { usePackageCategories } from '@/hooks/use-marketing-queries';
import { useAreaPathname } from '@/hooks/use-area-pathname';
import { cmsPublicHref } from '@/lib/access';
import { useSidebarLayoutStore } from '@/store/sidebar-layout-store';
import { SidebarDropdown } from './SidebarDropdown';
import { buildNav, visibleNav, type NavItem, type NavSection } from './nav-config';

interface SidebarFrameProps {
  sections: NavSection[];
  homeHref: string;
  brandName: string;
  loadingChildren?: boolean;
  onModal?: (modal: NavItem['modal']) => void;
  children?: ReactNode;
}

function SidebarFrame({ sections, homeHref, brandName, loadingChildren, onModal, children }: SidebarFrameProps) {
  const pathname = useAreaPathname();
  const isCollapsed = useSidebarLayoutStore((s) => s.isCollapsed);
  const hydrateCollapsed = useSidebarLayoutStore((s) => s.hydrateCollapsed);

  useEffect(() => {
    hydrateCollapsed();
  }, [hydrateCollapsed]);

  useEffect(() => {
    document.documentElement.style.setProperty('--sidebar-width', isCollapsed ? '64px' : '232px');
  }, [isCollapsed]);

  return (
    <div className={`sidebar${isCollapsed ? ' collapsed' : ''}`} data-collapsed={isCollapsed}>
      <div className='sidebar_header'>
        <Link href={cmsPublicHref(homeHref)} className='sidebar_brand' title={brandName}>
          <img
            src='/brand/aapka-sun-mark.png'
            alt=''
            className='sidebar_brand_mark'
            width={40}
            height={20}
            draggable={false}
            aria-hidden
          />
          <span className='sidebar_brand_name'>{brandName}</span>
        </Link>
      </div>

      <nav className='sidebar_menu' aria-label='Main navigation'>
        {sections.map((section, sIdx) => (
          <div
            key={section.label || 'overview'}
            className={`sidebar_section ${sIdx === 0 ? 'sidebar_section--first' : ''}`}
            role='group'
            aria-label={section.label || 'Overview'}
          >
            {section.label && (
              <div className='sidebar_section_title' aria-hidden={isCollapsed}>
                <span>{section.label}</span>
              </div>
            )}

            {section.items.map((item) => {
              const Icon = item.icon;
              const icon = <Icon className='sidebar_icon_line' strokeWidth={1.75} aria-hidden />;

              if (item.children) {
                return (
                  <SidebarDropdown
                    key={item.label}
                    item={item}
                    icon={icon}
                    isCollapsed={isCollapsed}
                    emptyLabel={item.navigateParent && loadingChildren ? 'Loading…' : undefined}
                  />
                );
              }

              if (item.modal && onModal) {
                return (
                  <button
                    key={item.label}
                    type='button'
                    className='sidebar_item'
                    title={isCollapsed ? item.label : undefined}
                    onClick={() => onModal(item.modal)}
                  >
                    <span className='sidebar_item_icon'>{icon}</span>
                    <span className='sidebar_item_label'>{item.label}</span>
                  </button>
                );
              }

              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.label}
                  href={cmsPublicHref(item.href!)}
                  className={`sidebar_item ${isActive ? 'active' : ''}`}
                  title={isCollapsed ? item.label : undefined}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span className='sidebar_item_icon'>{icon}</span>
                  <span className='sidebar_item_label'>{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      {children}
    </div>
  );
}

function DashboardSidebar() {
  const { permissions, landingPath } = useAccess();
  const { data: rawCategories = [], isLoading: loadingCategories } = usePackageCategories(100);
  const [modal, setModal] = useState<NavItem['modal'] | null>(null);

  const categories = useMemo(
    () =>
      (rawCategories as Array<Record<string, unknown>>)
        .map((c) => ({ id: String(c.id ?? c.category_id ?? ''), name: String(c.name ?? '') }))
        .filter((c) => c.id && c.name),
    [rawCategories],
  );
  const sections = useMemo(() => visibleNav(buildNav(categories), permissions), [categories, permissions]);

  return (
    <SidebarFrame
      sections={sections}
      homeHref={landingPath}
      brandName='Aapka Tourism'
      loadingChildren={loadingCategories}
      onModal={setModal}
    >
      <PriceMasterModal isOpen={modal === 'price-master'} onClose={() => setModal(null)} />
      <PlatformFeeModal isOpen={modal === 'platform-fee'} onClose={() => setModal(null)} />
    </SidebarFrame>
  );
}

export { DashboardSidebar as Sidebar };
