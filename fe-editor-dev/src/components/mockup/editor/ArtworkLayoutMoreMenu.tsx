'use client';

import { EllipsisVertical } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ActionMenu } from '@/components/editor/toolbar/ActionMenu';
import { ToolbarButton } from '@/components/editor/toolbar/ToolbarButton';
import { useMenuFlip } from '@/hooks/editor/useMenuFlip';

type MenuAction = {
  label: string;
  shortcut: string;
  onClick?: () => void;
  disabled?: boolean;
};

type MenuPlacement = { type: 'button' } | { type: 'context'; x: number; y: number } | null;

interface ArtworkLayoutMoreMenuProps {
  disableDelete: boolean;
  onCreateLayout?: () => void;
  onDelete?: () => void;
  onMore?: () => void;
}

export default function ArtworkLayoutMoreMenu({
  disableDelete,
  onCreateLayout,
  onDelete,
  onMore,
}: ArtworkLayoutMoreMenuProps) {
  const [menuPlacement, setMenuPlacement] = useState<MenuPlacement>(null);
  const [isMounted, setIsMounted] = useState(false);
  const { menuRef: buttonMenuRef, flipVertical: buttonFlip } = useMenuFlip(
    menuPlacement?.type === 'button',
  );
  const {
    menuRef: contextMenuRef,
    rect,
    flipVertical,
    flipHorizontal,
  } = useMenuFlip(menuPlacement?.type === 'context');

  const closeMenu = () => setMenuPlacement(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleDeleteClick = () => {
    if (disableDelete) return;
    onDelete?.();
    closeMenu();
  };

  const menuSections: MenuAction[][] = [
    [
      { label: 'Copy', shortcut: '⌘C' },
      { label: 'Paste', shortcut: '⌘V' },
      { label: 'Copy properties', shortcut: '⌘⌥C' },
      { label: 'Paste properties', shortcut: '⌘⌥V' },
      { label: 'Duplicate', shortcut: '⌘D', onClick: onCreateLayout },
      {
        label: 'Delete',
        shortcut: '⌫',
        onClick: handleDeleteClick,
        disabled: disableDelete,
      },
    ],
    [
      { label: 'Show/Hide', shortcut: '⌘⌥H' },
      { label: 'Lock/Unlock', shortcut: '⌘⌥L' },
    ],
  ];

  useEffect(() => {
    const handleLayoutContextMenu = (event: Event) => {
      const { x, y } = (event as CustomEvent<{ x: number; y: number }>).detail;
      onMore?.();
      setMenuPlacement({ type: 'context', x, y });
    };

    window.addEventListener('artwork-layout-context-menu', handleLayoutContextMenu);
    return () => window.removeEventListener('artwork-layout-context-menu', handleLayoutContextMenu);
  }, [onMore]);

  const menuContent = (
    <ActionMenu className='w-50' onClose={closeMenu}>
      {menuSections.map((section, sectionIndex) => (
        <div key={`section-${sectionIndex}`}>
          {sectionIndex > 0 ? <ActionMenu.Divider /> : null}
          <ActionMenu.Section>
            {section.map((item) => (
              <ActionMenu.Item key={item.label} item={item} onSelect={closeMenu} />
            ))}
          </ActionMenu.Section>
        </div>
      ))}
    </ActionMenu>
  );

  return (
    <div
      className='relative'
      onContextMenu={(event) => {
        event.preventDefault();
        onMore?.();
        setMenuPlacement({ type: 'context', x: event.clientX, y: event.clientY });
      }}
    >
      <ToolbarButton
        icon={EllipsisVertical}
        onClick={() => {
          onMore?.();
          setMenuPlacement((prev) => (prev?.type === 'button' ? null : { type: 'button' }));
        }}
        ariaLabel='More actions'
        iconSize={18}
      />

      {menuPlacement?.type === 'button' ? (
        <div
          ref={buttonMenuRef}
          className={`absolute -right-2 z-40 ${buttonFlip ? 'bottom-12' : 'top-12'}`}
        >
          {menuContent}
        </div>
      ) : null}

      {isMounted && menuPlacement?.type === 'context'
        ? createPortal(
            <div
              ref={contextMenuRef}
              className='fixed z-50'
              style={{
                left: flipHorizontal ? menuPlacement.x - rect.width : menuPlacement.x,
                top: flipVertical ? menuPlacement.y - rect.height : menuPlacement.y,
              }}
            >
              {menuContent}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
