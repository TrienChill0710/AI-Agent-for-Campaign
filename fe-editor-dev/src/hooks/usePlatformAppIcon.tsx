'use client';

import { LayoutGrid } from 'lucide-react';
import { useMemo } from 'react';
import type { IconProps } from '@/interfaces/sidebar.interface';

/** Sidebar icon of a platform app: its registered logo, or a generic app icon when it has none. */
export function usePlatformAppIcon(logoUrl: string | null) {
  return useMemo(() => {
    if (!logoUrl) return LayoutGrid;

    const AppLogo = ({ size }: IconProps) => (
      // biome-ignore lint/performance/noImgElement: a partner's logo URL from any host, at icon size
      <img src={logoUrl} alt='' width={size} height={size} className='rounded object-contain' />
    );
    return AppLogo;
  }, [logoUrl]);
}
