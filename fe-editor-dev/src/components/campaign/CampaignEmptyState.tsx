'use client';

import type { ComponentType, SVGProps } from 'react';
import Button from '@/components/system/Button/Button';
import Text from '@/components/system/Text/Text';

interface CampaignEmptyStateProps {
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function CampaignEmptyState({
  Icon,
  label,
  description,
  actionLabel,
  onAction,
}: CampaignEmptyStateProps) {
  return (
    <div className='flex flex-1 justify-center pt-6'>
      <div className='flex flex-col items-center gap-8'>
        <Icon aria-hidden='true' />
        <div className='flex flex-col items-center gap-2'>
          <Text size='16' weight='medium' color='foreground'>
            {label}
          </Text>
          {description && (
            <Text size='14' weight='regular' color='muted' className='max-w-120 text-center'>
              {description}
            </Text>
          )}
        </div>
        {actionLabel && (
          <Button variant='fill' color='neutral' onPress={onAction}>
            {actionLabel}
          </Button>
        )}
      </div>
    </div>
  );
}
