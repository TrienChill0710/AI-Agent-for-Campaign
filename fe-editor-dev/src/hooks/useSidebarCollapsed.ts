'use client';

import { usePathname } from 'next/navigation';
import { useSidebarStore } from '@/stores/sidebarStore';

const isAssetsPath = (pathname: string) =>
  pathname === '/assets' || pathname.startsWith('/assets/');

export function useSidebarCollapsed() {
  const isOnAssets = isAssetsPath(usePathname() ?? '');
  const appCollapsed = useSidebarStore((state) => state.sidebarCollapsed);
  const assetsExpanded = useSidebarStore((state) => state.assetsSidebarExpanded);
  const toggleApp = useSidebarStore((state) => state.toggleSidebarCollapsed);
  const setAssetsExpanded = useSidebarStore((state) => state.setAssetsSidebarExpanded);

  return {
    isOnAssets,
    isCollapsed: isOnAssets ? !assetsExpanded : appCollapsed,
    toggle: () => (isOnAssets ? setAssetsExpanded(!assetsExpanded) : toggleApp()),
  };
}
