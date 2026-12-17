'use client';

import React, { useEffect, useRef } from 'react';
import { ActionMenu } from '@/components/editor/toolbar/ActionMenu';

interface ContextMenuItem {
  label: string;
  shortcut?: string;
  onClick?: () => void;
  danger?: boolean;
  disabled?: boolean;
}

interface ContextMenuSection {
  items: ContextMenuItem[];
}

export interface ContextMenuProps {
  isOpen: boolean;
  onClose: () => void;
  /** Position for cursor-placed menus (right-click). If undefined, uses relative positioning (dropdown). */
  position?: { x: number; y: number };
  // Group 1 — Clipboard & Manage
  onCopy?: () => void;
  onPaste?: () => void;
  onCopyProperties?: () => void;
  onPasteProperties?: () => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
  // Group 2 — Layer Ordering
  onBringToFront?: () => void;
  onBringForward?: () => void;
  onSendBackward?: () => void;
  onSendToBack?: () => void;
  // Group 3 — Visibility & Lock
  onToggleVisibility?: () => void;
  onToggleLock?: () => void;
  // Group 4 — View Controls
  onFitToScreen?: () => void;
  // Disabled states
  isClipboardEmpty?: boolean;
  isPropertiesClipboardEmpty?: boolean;
  isTopLayer?: boolean;
  isBottomLayer?: boolean;
  isBackgroundLayer?: boolean;
  /** Disable Delete while a transform mode (skew/perspective/warp) is active. */
  isTransformMode?: boolean;
  // Toggle labels
  isVisible?: boolean;
  isLocked?: boolean;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  isOpen,
  onClose,
  position,
  onCopy,
  onPaste,
  onCopyProperties,
  onPasteProperties,
  onDuplicate,
  onDelete,
  onBringToFront,
  onBringForward,
  onSendBackward,
  onSendToBack,
  onToggleVisibility,
  onToggleLock,
  onFitToScreen,
  isClipboardEmpty = false,
  isPropertiesClipboardEmpty = true,
  isTopLayer = false,
  isBottomLayer = false,
  isBackgroundLayer = false,
  isTransformMode = false,
  isVisible = true,
  isLocked = false,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, onClose]);

  // Adjust position so menu stays within viewport
  useEffect(() => {
    if (!isOpen || !position || !menuRef.current) return;
    const el = menuRef.current;
    const rect = el.getBoundingClientRect();
    const margin = 8;
    const maxLeft = window.innerWidth - rect.width - margin;
    const maxTop = window.innerHeight - rect.height - margin;

    let left = position.x;
    if (left > maxLeft) left = position.x - rect.width;
    let top = position.y;
    if (top > maxTop) top = position.y - rect.height;

    el.style.left = `${Math.max(margin, Math.min(left, maxLeft))}px`;
    el.style.top = `${Math.max(margin, Math.min(top, maxTop))}px`;
  }, [isOpen, position]);

  if (!isOpen) return null;

  const sections: ContextMenuSection[] = [
    // Group 1 — Clipboard & Manage
    {
      items: [
        { label: 'Copy', shortcut: '⌘C', onClick: onCopy },
        {
          label: 'Paste',
          shortcut: '⌘V',
          onClick: onPaste,
          disabled: isClipboardEmpty,
        },
        { label: 'Copy properties', onClick: onCopyProperties },
        {
          label: 'Paste properties',
          onClick: onPasteProperties,
          disabled: isPropertiesClipboardEmpty,
        },
        { label: 'Duplicate', shortcut: '⌘D', onClick: onDuplicate },
        {
          label: 'Delete',
          onClick: onDelete,
          danger: true,
          disabled: isBackgroundLayer || isTransformMode,
        },
      ],
    },
    // Group 2 — Layer Ordering
    {
      items: [
        {
          label: 'Bring to Front',
          shortcut: '⌘⌥]',
          onClick: onBringToFront,
          disabled: isTopLayer || isBackgroundLayer,
        },
        {
          label: 'Bring Forward',
          shortcut: '⌘]',
          onClick: onBringForward,
          disabled: isTopLayer || isBackgroundLayer,
        },
        {
          label: 'Send Backward',
          shortcut: '⌘[',
          onClick: onSendBackward,
          disabled: isBottomLayer || isBackgroundLayer,
        },
        {
          label: 'Send to Back',
          shortcut: '⌘⌥[',
          onClick: onSendToBack,
          disabled: isBottomLayer || isBackgroundLayer,
        },
      ],
    },
    // Group 3 — Visibility & Lock
    {
      items: [
        {
          label: isVisible ? 'Hide' : 'Show',
          shortcut: '⌘⌥H',
          onClick: onToggleVisibility,
          disabled: isBackgroundLayer,
        },
        {
          label: isLocked ? 'Unlock' : 'Lock',
          shortcut: '⌘⌥L',
          onClick: onToggleLock,
          disabled: isBackgroundLayer,
        },
      ],
    },
  ];

  // Group 4 — View Controls (only when fit-to-screen callback provided)
  if (onFitToScreen) {
    sections.push({
      items: [{ label: 'Fit to screen', onClick: onFitToScreen }],
    });
  }

  const menuStyle: React.CSSProperties = position
    ? {
        position: 'fixed',
        left: position.x,
        top: position.y,
        zIndex: 50,
      }
    : {
        position: 'absolute',
        top: '100%',
        right: 0,
        marginTop: 4,
        zIndex: 50,
      };

  return (
    <>
      <div
        className='fixed inset-0 z-40'
        onClick={onClose}
        onContextMenu={(e) => {
          e.preventDefault();
          onClose();
        }}
      />
      <div ref={menuRef} style={menuStyle}>
        <ActionMenu className='w-49.5 py-1' onClose={onClose}>
          {sections
            .filter((s) => s.items.length > 0)
            .map((section, sIdx) => (
              <React.Fragment key={sIdx}>
                {sIdx > 0 && <ActionMenu.Divider />}
                <ActionMenu.Section>
                  {section.items.map((item) => (
                    <ActionMenu.Item key={item.label} item={item} onSelect={onClose} />
                  ))}
                </ActionMenu.Section>
              </React.Fragment>
            ))}
        </ActionMenu>
      </div>
    </>
  );
};
