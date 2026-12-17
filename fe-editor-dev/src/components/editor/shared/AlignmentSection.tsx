'use client';

import type React from 'react';
import { Button } from 'react-aria-components';
import AlignBottomIcon from '@/assets/icons/align-bottom.svg';
import AlignCenterHIcon from '@/assets/icons/align-center-h.svg';
import AlignCenterVIcon from '@/assets/icons/align-center-v.svg';
import AlignLeftIcon from '@/assets/icons/align-left.svg';
import AlignRightIcon from '@/assets/icons/align-right.svg';
import AlignTopIcon from '@/assets/icons/align-top.svg';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import type { AlignmentType } from '@makeit-pod/core/shared/geometry/alignment';

interface AlignmentButtonProps {
  icon: React.FC<React.SVGProps<SVGSVGElement>>;
  onPress?: () => void;
  tooltip?: string;
}

const AlignmentButton: React.FC<AlignmentButtonProps> = ({ icon: Icon, onPress, tooltip }) => {
  const button = (
    <Button
      onPress={onPress}
      aria-label={tooltip}
      className='w-9 h-9 flex items-center justify-center rounded-lg hover:bg-(--background-neutral-light) transition-colors cursor-pointer outline-none'
    >
      <Icon className='w-5 h-5 text-(--content-primary-default)' />
    </Button>
  );

  if (tooltip) {
    return (
      <Tooltip content={tooltip} offset={6}>
        {button}
      </Tooltip>
    );
  }

  return button;
};

interface AlignmentSectionProps {
  onAlign?: (type: AlignmentType) => void;
  showTitle?: boolean;
  layout?: 'row' | 'grid' | 'spread';
  icons?: Partial<Record<AlignmentType, React.FC<React.SVGProps<SVGSVGElement>>>>;
}

export const AlignmentSection: React.FC<AlignmentSectionProps> = ({
  onAlign,
  showTitle = true,
  layout = 'row',
  icons,
}) => {
  const alignments: {
    type: AlignmentType;
    icon: React.FC<React.SVGProps<SVGSVGElement>>;
    tooltip: string;
  }[] = [
    { type: 'left', icon: AlignLeftIcon, tooltip: 'Align left' },
    {
      type: 'center-h',
      icon: AlignCenterHIcon,
      tooltip: 'Align center horizontally',
    },
    { type: 'right', icon: AlignRightIcon, tooltip: 'Align right' },
    { type: 'top', icon: AlignTopIcon, tooltip: 'Align top' },
    {
      type: 'center-v',
      icon: AlignCenterVIcon,
      tooltip: 'Align center vertically',
    },
    { type: 'bottom', icon: AlignBottomIcon, tooltip: 'Align bottom' },
  ];

  return (
    <div className='flex flex-col gap-4'>
      {showTitle && (
        <p className='font-semibold text-xs text-(--content-neutral-medium) leading-4 px-2'>
          Alignment
        </p>
      )}
      <div
        className={
          layout === 'grid'
            ? 'grid grid-cols-3 gap-1.5 justify-items-center'
            : layout === 'spread'
              ? 'flex items-center justify-between'
              : 'flex gap-1.5 items-center'
        }
      >
        {alignments.map(({ type, icon, tooltip }) => (
          <AlignmentButton
            key={type}
            icon={icons?.[type] ?? icon}
            tooltip={tooltip}
            onPress={() => onAlign?.(type)}
          />
        ))}
      </div>
    </div>
  );
};
