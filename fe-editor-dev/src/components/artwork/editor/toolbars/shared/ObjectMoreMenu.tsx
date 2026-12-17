'use client';

import type React from 'react';
import { useRef, useState } from 'react';
import { MoreVertical } from 'lucide-react';
import { ActionMenu, type ActionMenuItemData } from '@/components/editor/toolbar/ActionMenu';
import { ToolbarButton } from '@/components/editor/toolbar/ToolbarButton';
import { useMenuFlip } from '@/hooks/editor/useMenuFlip';

export interface ObjectMoreMenuActions {
  onCopy?: () => void;
  onPaste?: () => void;
  canPaste?: boolean;
  onCopyProperties?: () => void;
  onPasteProperties?: () => void;
  canPasteProperties?: boolean;
  onDuplicate?: () => void;
  onAddToMask?: () => void;
  onDelete?: () => void;
  onBringToFront?: () => void;
  onBringForward?: () => void;
  onSendBackward?: () => void;
  onSendToBack?: () => void;
  onToggleHidden?: () => void;
  onToggleLocked?: () => void;
  isHidden?: boolean;
  isLocked?: boolean;
}

export default function ObjectMoreMenu(actions: ObjectMoreMenuActions): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const triggerWrapRef = useRef<HTMLDivElement>(null);
  const { menuRef, flipVertical } = useMenuFlip(isOpen);
  const close = () => setIsOpen(false);

  const bind = (
    handler?: () => void,
    disabled?: boolean,
  ): Pick<ActionMenuItemData, 'onClick' | 'disabled'> => ({
    onClick: handler
      ? () => {
          handler();
          close();
        }
      : undefined,
    disabled: disabled ?? !handler,
  });

  const sections: ActionMenuItemData[][] = [
    [
      { label: 'Copy', shortcut: '⌘C', ...bind(actions.onCopy) },
      { label: 'Paste', shortcut: '⌘V', ...bind(actions.onPaste, !actions.canPaste) },
      { label: 'Copy properties', shortcut: '⌘C', ...bind(actions.onCopyProperties) },
      {
        label: 'Paste properties',
        shortcut: '⌘V',
        ...bind(actions.onPasteProperties, !actions.canPasteProperties),
      },
      { label: 'Duplicate', shortcut: '⌘D', ...bind(actions.onDuplicate) },
      { label: 'Add to mask', ...bind(actions.onAddToMask) },
      { label: 'Delete', shortcut: '⌫', danger: true, ...bind(actions.onDelete) },
    ],
    [
      { label: 'Bring to Front', shortcut: '⌘⌥]', ...bind(actions.onBringToFront) },
      { label: 'Bring Forward', shortcut: '⌘]', ...bind(actions.onBringForward) },
      { label: 'Send Backward', shortcut: '⌘[', ...bind(actions.onSendBackward) },
      { label: 'Send to Back', shortcut: '⌘⌥[', ...bind(actions.onSendToBack) },
    ],
    [
      {
        label: actions.isHidden ? 'Show' : 'Hide',
        shortcut: '⌘⇧H',
        ...bind(actions.onToggleHidden),
      },
      {
        label: actions.isLocked ? 'Unlock' : 'Lock',
        shortcut: '⌘⌥L',
        ...bind(actions.onToggleLocked),
      },
    ],
  ];

  return (
    <div className='relative'>
      <div ref={triggerWrapRef}>
        <ToolbarButton
          icon={MoreVertical}
          ariaLabel='More'
          iconSize={20}
          active={isOpen}
          onClick={() => setIsOpen((prev) => !prev)}
        />
      </div>
      {isOpen && (
        <div
          ref={menuRef}
          className={`absolute right-0 z-50 ${flipVertical ? 'bottom-full mb-2' : 'top-full mt-2'}`}
        >
          <ActionMenu className='w-56' onClose={close} triggerRef={triggerWrapRef}>
            {sections.map((items, sectionIndex) => (
              <div key={items[0]?.label ?? sectionIndex}>
                {sectionIndex > 0 ? <ActionMenu.Divider /> : null}
                <ActionMenu.Section>
                  {items.map((item) => (
                    <ActionMenu.Item key={item.label} item={item} />
                  ))}
                </ActionMenu.Section>
              </div>
            ))}
          </ActionMenu>
        </div>
      )}
    </div>
  );
}
