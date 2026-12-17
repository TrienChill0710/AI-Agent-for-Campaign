'use client';

import { useEffect, useRef } from 'react';
import type React from 'react';

export interface ActionMenuItemData {
  label: string;
  shortcut?: string;
  onClick?: () => void;
  danger?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export function ActionMenu({
  children,
  className = '',
  onClose,
  triggerRef,
}: {
  children: React.ReactNode;
  className?: string;
  onClose?: () => void;
  triggerRef?: React.RefObject<HTMLElement | null>;
}) {
  const menuRootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!onClose) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (menuRootRef.current?.contains(target)) return;
      if (triggerRef?.current?.contains(target)) return;
      onClose();
    };

    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('pointerdown', handlePointerDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('pointerdown', handlePointerDown, true);
    };
  }, [onClose, triggerRef]);

  return (
    <div
      ref={menuRootRef}
      className={`max-h-105 overflow-y-auto rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface) shadow-lg ${className}`}
    >
      {children}
    </div>
  );
}

ActionMenu.Section = function Section({ children }: { children: React.ReactNode }) {
  return <div className='flex flex-col gap-0.5 px-1 py-1'>{children}</div>;
};

ActionMenu.Divider = function Divider() {
  return <div className='mx-1 my-1 h-px bg-(--border-neutral-light)' />;
};

ActionMenu.Item = function Item({
  item,
  onSelect,
}: {
  item: ActionMenuItemData;
  onSelect?: () => void;
}) {
  return (
    <button
      type='button'
      onClick={() => {
        if (item.disabled) return;
        item.onClick?.();
        onSelect?.();
      }}
      disabled={item.disabled}
      className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 transition-colors ${
        item.disabled
          ? 'cursor-default opacity-40'
          : item.danger
            ? 'cursor-pointer text-(--content-danger-default) hover:bg-(--background-neutral-light)'
            : 'cursor-pointer text-(--content-neutral-strong) hover:bg-(--background-neutral-light)'
      }`}
    >
      <span className='flex items-center gap-2 text-xs font-normal'>
        {item.icon ? (
          <span className='shrink-0 text-(--content-neutral-medium)'>{item.icon}</span>
        ) : null}
        <span>{item.label}</span>
      </span>
      {item.shortcut ? (
        <span className='shrink-0 text-xs font-normal text-(--content-neutral-medium)'>
          {item.shortcut}
        </span>
      ) : null}
    </button>
  );
};
