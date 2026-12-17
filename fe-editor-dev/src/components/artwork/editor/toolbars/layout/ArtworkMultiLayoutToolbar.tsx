'use client';

import { LayoutDashboard, LayoutGrid, Trash } from 'lucide-react';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import ArrangeHorizontalIcon from '@/assets/icons/artwork/arrange-horizontal.svg';
import ArrangeVerticalIcon from '@/assets/icons/artwork/arrange-vertical.svg';
import { ToolbarButton } from '@/components/editor/toolbar/ToolbarButton';
import { useMenuFlip } from '@/hooks/editor/useMenuFlip';
import ArtworkLayoutMoreMenu from '@/components/artwork/editor/toolbars/layout/ArtworkLayoutMoreMenu';
import ToolbarSurface from '@/components/artwork/editor/toolbars/shared/ToolbarSurface';
import type { ArtworkLayoutArrangeMode } from '@/stores/artworkEditorStore';

type ArtworkMultiLayoutToolbarProps = {
  disableDelete: boolean;
  onArrange: (mode: ArtworkLayoutArrangeMode) => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
  onMore?: () => void;
  onCopy?: () => void;
  onPaste?: () => void;
  canPaste?: boolean;
  onToggleHidden?: () => void;
  onToggleLocked?: () => void;
  isHidden?: boolean;
  isLocked?: boolean;
};

const ARRANGE_OPTIONS: Array<{
  label: string;
  mode: ArtworkLayoutArrangeMode;
  icon: React.ReactNode;
}> = [
  { label: 'Horizontal', mode: 'horizontal', icon: <ArrangeHorizontalIcon /> },
  { label: 'Vertical', mode: 'vertical', icon: <ArrangeVerticalIcon /> },
  { label: 'Grid', mode: 'grid', icon: <LayoutGrid size={16} /> },
];

export default function ArtworkMultiLayoutToolbar({
  disableDelete,
  onArrange,
  onDuplicate,
  onDelete,
  onMore,
  onCopy,
  onPaste,
  canPaste,
  onToggleHidden,
  onToggleLocked,
  isHidden,
  isLocked,
}: ArtworkMultiLayoutToolbarProps) {
  const [isArrangeMenuOpen, setIsArrangeMenuOpen] = useState(false);
  const arrangeMenuRef = useRef<HTMLDivElement>(null);
  const { menuRef: arrangeMenuFlipRef, flipVertical } = useMenuFlip(isArrangeMenuOpen);
  useEffect(() => {
    if (!isArrangeMenuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!arrangeMenuRef.current?.contains(event.target as Node)) {
        setIsArrangeMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      setIsArrangeMenuOpen(false);
    };

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isArrangeMenuOpen]);

  return (
    <ToolbarSurface className='h-12 px-2'>
      <div className='flex h-full items-center gap-2'>
        <div className='relative' ref={arrangeMenuRef}>
          <ToolbarButton
            icon={LayoutDashboard}
            label='Arrange'
            selected={isArrangeMenuOpen}
            onClick={() => setIsArrangeMenuOpen((prev) => !prev)}
            ariaLabel='Arrange layouts'
          />

          {isArrangeMenuOpen ? (
            <div
              ref={arrangeMenuFlipRef}
              role='menu'
              className={`absolute left-0 z-40 flex w-35.5 flex-col gap-1 rounded-xl bg-(--background-white-default) p-1 shadow-(--effect-elevation-bottom-100) ${flipVertical ? 'bottom-12' : 'top-12'}`}
            >
              {ARRANGE_OPTIONS.map((option) => (
                <button
                  key={option.mode}
                  type='button'
                  role='menuitem'
                  className='t12-medium flex h-8 w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-(--content-neutral-medium) transition-colors hover:bg-(--background-neutral-light)'
                  onClick={() => {
                    onArrange(option.mode);
                    setIsArrangeMenuOpen(false);
                  }}
                >
                  {option.icon}
                  {option.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className='h-6 w-px bg-(--border-neutral-light)' />

        <div className='flex items-center gap-1'>
          <ToolbarButton
            icon={Trash}
            onClick={onDelete}
            danger
            disabled={disableDelete}
            ariaLabel='Delete selected layouts'
          />
          <ArtworkLayoutMoreMenu
            disableDelete={disableDelete}
            onDuplicate={onDuplicate}
            onDelete={onDelete}
            onMore={onMore}
            onCopy={onCopy}
            onPaste={onPaste}
            canPaste={canPaste}
            onToggleHidden={onToggleHidden}
            onToggleLocked={onToggleLocked}
            isHidden={isHidden}
            isLocked={isLocked}
          />
        </div>
      </div>
    </ToolbarSurface>
  );
}
