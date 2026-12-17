'use client';

import classNames from 'classnames';
import { Button as RACButton } from 'react-aria-components';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import styles from './AdjustPosition.module.css';
import { AddCircleIcon, SLOT_ADD_LABEL, SLOT_LOADING_LABEL, slotAddLabel } from './SlotAddButton';

const TOOLTIP_OFFSET = 12;

interface CanvasAddButtonProps {
  name: string;
  isUnavailable: boolean;
  isOpen: boolean;
  isLoading?: boolean;
  onOpen: () => void;
}

export default function CanvasAddButton({
  name,
  isUnavailable,
  isOpen,
  isLoading = false,
  onOpen,
}: CanvasAddButtonProps) {
  return (
    <div className={styles.canvasOverlay}>
      <span className='flex w-74 flex-col items-center gap-6'>
        <Tooltip
          content={SLOT_ADD_LABEL}
          placement='top'
          offset={TOOLTIP_OFFSET}
          className={styles.tooltip}
          isDisabled={isOpen || isLoading}
        >
          <RACButton
            aria-label={isLoading ? SLOT_LOADING_LABEL : slotAddLabel(name, isUnavailable)}
            aria-haspopup='dialog'
            aria-expanded={isOpen}
            aria-busy={isLoading}
            isDisabled={isLoading}
            className={classNames(styles.circle, styles.circleStatic, styles.circleButton)}
            onPress={onOpen}
          >
            <AddCircleIcon isLoading={isLoading} />
          </RACButton>
        </Tooltip>
        {!isLoading && (
          <span className='flex w-full flex-col items-center gap-2 text-center'>
            <span className='w-full t16-semibold'>{SLOT_ADD_LABEL}</span>
            <span className='w-full t12-regular'>
              Artwork’s size and position define the print area.
            </span>
          </span>
        )}
      </span>
    </div>
  );
}
