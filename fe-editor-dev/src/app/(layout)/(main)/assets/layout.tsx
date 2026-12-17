'use client';

import { type ReactNode, useEffect } from 'react';
import { useSidebarStore } from '@/stores/sidebarStore';

export default function AssetsLayout({ children }: { readonly children: ReactNode }) {
  useEffect(() => () => useSidebarStore.getState().setAssetsSidebarExpanded(false), []);

  return children;
}
