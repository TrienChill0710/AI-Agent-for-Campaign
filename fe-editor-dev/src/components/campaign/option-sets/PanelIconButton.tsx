'use client';

import type { LucideIcon } from 'lucide-react';
import IconButton from '@/components/system/IconButton/IconButton';
import Tooltip from '@/components/system/Tooltip/Tooltip';

interface PanelIconButtonProps {
  Icon: LucideIcon;
  label: string;
  tooltip?: string;
  onPress?: () => void;
}

export default function PanelIconButton({ Icon, label, tooltip, onPress }: PanelIconButtonProps) {
  const button = (
    <IconButton
      size='24'
      icon={<Icon size={16} aria-hidden='true' />}
      aria-label={label}
      onPress={onPress}
    />
  );

  return tooltip ? (
    <Tooltip content={tooltip} offset={6}>
      {button}
    </Tooltip>
  ) : (
    button
  );
}
