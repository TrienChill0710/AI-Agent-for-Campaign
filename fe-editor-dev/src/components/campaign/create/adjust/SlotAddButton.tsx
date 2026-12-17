'use client';

import { Loader2 } from 'lucide-react';
import { useMemo, useRef } from 'react';
import { Button as RACButton } from 'react-aria-components';
import PlusIcon from '@/assets/icons/plus.svg';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import type { CampaignSlotArea } from '@/lib/campaign/campaignSlotAreas';
import {
  slotBounds,
  slotCenter,
  slotCorners,
  slotMinSide,
  slotPatternBox,
} from '@/lib/campaign/slotQuad';
import styles from './AdjustPosition.module.css';
import PrintAreaPattern from './PrintAreaPattern';

const CIRCLE_SIZE = 40;
const CIRCLE_MIN_SLOT_SIDE = 56;
const TOOLTIP_OFFSET = 12;

export const SLOT_ADD_LABEL = 'Add artwork';

export const slotAddLabel = (name: string, isUnavailable: boolean) =>
  isUnavailable ? `Artwork unavailable. Add artwork to ${name}` : `${SLOT_ADD_LABEL} to ${name}`;

export const SLOT_LOADING_LABEL = 'Loading artwork';

export function AddCircleIcon({ isLoading = false }: { isLoading?: boolean }) {
  return isLoading ? (
    <Loader2 size={24} aria-hidden='true' className='animate-spin motion-reduce:animate-none' />
  ) : (
    <PlusIcon width={24} height={24} viewBox='0 0 20 20' aria-hidden='true' />
  );
}

interface SlotAddButtonProps {
  slot: CampaignSlotArea;
  name: string;
  isUnavailable: boolean;
  isOpen: boolean;
  isLoading?: boolean;
  onOpen: (slotKey: string) => void;
}

export default function SlotAddButton({
  slot,
  name,
  isUnavailable,
  isOpen,
  isLoading = false,
  onOpen,
}: SlotAddButtonProps) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const circleRef = useRef<HTMLSpanElement>(null);
  const geometry = useMemo(() => {
    const center = slotCenter(slot);
    return {
      pattern: slotPatternBox(slot),
      bounds: slotBounds(slot),
      clipPath: `polygon(${slotCorners(slot)
        .map(({ x, y }) => `${x}px ${y}px`)
        .join(', ')})`,
      center,
      hasCircle: slotMinSide(slot) >= CIRCLE_MIN_SLOT_SIDE,
    };
  }, [slot]);

  const label = isLoading ? SLOT_LOADING_LABEL : slotAddLabel(name, isUnavailable);

  return (
    <Tooltip
      content={SLOT_ADD_LABEL}
      placement='top'
      offset={TOOLTIP_OFFSET}
      className={styles.tooltip}
      isDisabled={isOpen || isLoading}
      triggerRef={geometry.hasCircle ? circleRef : anchorRef}
    >
      <RACButton
        aria-label={label}
        aria-haspopup='dialog'
        aria-expanded={isOpen}
        aria-busy={isLoading}
        isDisabled={isLoading}
        className={styles.slotButton}
        style={{ clipPath: geometry.clipPath }}
        onPress={() => onOpen(slot.key)}
      >
        <span className={styles.quad} style={geometry.pattern}>
          <PrintAreaPattern />
        </span>
        <span
          ref={anchorRef}
          aria-hidden='true'
          className='pointer-events-none absolute'
          style={geometry.bounds}
        />
        {geometry.hasCircle && (
          <span
            ref={circleRef}
            className={styles.circle}
            style={{
              left: geometry.center.x - CIRCLE_SIZE / 2,
              top: geometry.center.y - CIRCLE_SIZE / 2,
            }}
          >
            <AddCircleIcon isLoading={isLoading} />
          </span>
        )}
      </RACButton>
    </Tooltip>
  );
}
