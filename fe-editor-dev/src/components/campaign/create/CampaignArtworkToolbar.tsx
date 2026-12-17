'use client';

import AdjustArtworkIcon from '@/assets/icons/campaign/adjust-artwork.svg';
import ChangePageIcon from '@/assets/icons/campaign/change-page.svg';
import { useEffect, useRef } from 'react';
import { Button as RACButton } from 'react-aria-components';
import type { CampaignArtworkTransform } from '@makeit-pod/core/placement/model/placement';
import type { AlignmentType } from '@makeit-pod/core/shared/geometry/alignment';
import ArtworkAdjustPanel from './adjust/ArtworkAdjustPanel';
import { useTransformControls } from './useTransformControls';

const toolbarItemClass =
  'inline-flex h-9 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border-none bg-transparent p-2 t12-semibold text-(--content-neutral-medium) transition-colors outline-none hover:bg-(--background-neutral-light) data-hovered:bg-(--background-neutral-light) data-pressed:bg-(--background-neutral-light) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--border-primary-default)';
const toolbarItemActiveClass = 'bg-(--background-neutral-light) text-(--content-neutral-strong)';

interface CampaignArtworkToolbarProps {
  showApplyForAll: boolean;
  isAdjustOpen: boolean;
  isPickerOpen: boolean;
  transform: CampaignArtworkTransform | null;
  lockAspectRatio: boolean;
  onLockAspectRatioChange: (locked: boolean) => void;
  onTransformChange: (next: CampaignArtworkTransform) => void;
  onToggleAdjust: () => void;
  onCloseAdjust: () => void;
  onChangePage: () => void;
  onAlign: (type: AlignmentType) => void;
  onApplyForAll: () => void;
}

export default function CampaignArtworkToolbar({
  showApplyForAll,
  isAdjustOpen,
  isPickerOpen,
  transform,
  lockAspectRatio,
  onLockAspectRatioChange,
  onTransformChange,
  onToggleAdjust,
  onCloseAdjust,
  onChangePage,
  onAlign,
  onApplyForAll,
}: CampaignArtworkToolbarProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const changePageRef = useRef<HTMLButtonElement>(null);
  const adjustRef = useRef<HTMLButtonElement>(null);
  const wasPickerOpenRef = useRef(false);
  const transformControls = useTransformControls({
    transform,
    lockAspectRatio,
    onLockAspectRatioChange,
    onChange: onTransformChange,
  });

  useEffect(() => {
    if (!isAdjustOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const root = rootRef.current;
      const target = event.target;
      if (!root || !(target instanceof Node) || root.contains(target)) return;
      const focused = document.activeElement;
      if (focused instanceof HTMLElement && root.contains(focused)) focused.blur();
      if (target instanceof Element && target.closest('.ts-thumb')) return;
      const ownerId = root.parentElement?.dataset.previewFor;
      const stagePreview =
        target instanceof Element
          ? target.closest('.konvajs-content')?.closest('[data-mockup-preview]')
          : null;
      if (ownerId && stagePreview?.getAttribute('data-mockup-preview') === ownerId) return;
      onCloseAdjust();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      onCloseAdjust();
      adjustRef.current?.focus({ preventScroll: true });
    };

    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isAdjustOpen, onCloseAdjust]);

  useEffect(() => {
    const wasOpen = wasPickerOpenRef.current;
    wasPickerOpenRef.current = isPickerOpen;
    if (!wasOpen || isPickerOpen) return;
    const active = document.activeElement;
    if (!active || active === document.body) changePageRef.current?.focus({ preventScroll: true });
  }, [isPickerOpen]);

  return (
    <div ref={rootRef} className='relative'>
      <div
        role='toolbar'
        aria-label='Artwork tools'
        className='flex h-12 items-center gap-1 rounded-2xl bg-(--background-common-surface) px-2 shadow-(--effect-elevation-bottom-100)'
      >
        <RACButton
          ref={changePageRef}
          className={toolbarItemClass}
          aria-haspopup='dialog'
          aria-expanded={isPickerOpen}
          onPress={onChangePage}
        >
          <ChangePageIcon className='size-5' aria-hidden='true' />
          <span>Change page</span>
        </RACButton>
        <RACButton
          ref={adjustRef}
          className={`${toolbarItemClass} ${isAdjustOpen ? toolbarItemActiveClass : ''}`}
          aria-expanded={isAdjustOpen}
          onPress={onToggleAdjust}
        >
          <AdjustArtworkIcon className='size-5' aria-hidden='true' />
          <span>Adjust artwork</span>
        </RACButton>
      </div>
      {isAdjustOpen && (
        <div data-adjust-panel className='absolute'>
          <ArtworkAdjustPanel
            controls={transformControls}
            showApplyForAll={showApplyForAll}
            onAlign={onAlign}
            onApplyForAll={onApplyForAll}
          />
        </div>
      )}
    </div>
  );
}
