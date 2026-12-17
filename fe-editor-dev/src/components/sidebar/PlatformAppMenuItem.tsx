'use client';

import { usePlatformAppIcon } from '@/hooks/usePlatformAppIcon';
import { usePlatformAppLaunch } from '@/hooks/usePlatformAppLaunch';
import type { LaunchablePlatformAppResponseDto } from '@/lib/api/types.gen';
import MenuItem from './MenuItem';

interface PlatformAppMenuItemProps {
  app: LaunchablePlatformAppResponseDto;
  collapsed?: boolean;
}

/** Sidebar row that opens a partner app (e.g. Upsell) in a new tab, signed in to the current shop. */
export default function PlatformAppMenuItem({ app, collapsed }: PlatformAppMenuItemProps) {
  const { launch } = usePlatformAppLaunch(app.id, app.name);
  const icon = usePlatformAppIcon(app.logoUrl);

  return <MenuItem collapsed={collapsed} label={app.name} icon={icon} href='#' onClick={launch} />;
}
