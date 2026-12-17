'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ActionMenu } from '@/components/editor/toolbar/ActionMenu';
import { useMenuFlip } from '@/hooks/editor/useMenuFlip';
import {
  isArtworkObjectLayer,
  isLayerMaskGroup,
} from '@makeit-pod/core/artwork/layers/object/schema';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { findNode } from '@makeit-pod/core/artwork/engines/scene/tree';
import { isNodeHidden, isNodeLocked } from '@makeit-pod/core/artwork/engines/scene/visibility';
import {
  useArtworkEditorActions,
  useArtworkEditorClipboardState,
  useArtworkEditorStore,
} from '@/stores/artworkEditorStore';

interface ContextMenuState {
  x: number;
  y: number;
  layoutId: string;
  layerId: string;
}

export default function ArtworkLayerContextMenu() {
  const [menu, setMenu] = useState<ContextMenuState | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const { menuRef, rect, flipVertical, flipHorizontal } = useMenuFlip(menu !== null);
  const { canPasteLayer } = useArtworkEditorClipboardState();
  const {
    copyLayer,
    pasteLayer,
    duplicateLayer,
    removeLayer,
    reorderLayer,
    toggleLayerLocked,
    toggleLayerHidden,
    releaseMask,
  } = useArtworkEditorActions();
  const layoutItems = useArtworkEditorStore((s) => s.layoutItems);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    const handleContextMenu = (event: Event) => {
      const { x, y, layoutId, layerId } = (
        event as CustomEvent<{
          x: number;
          y: number;
          layoutId: string;
          layerId: string;
        }>
      ).detail;
      setMenu({ x, y, layoutId, layerId });
    };

    window.addEventListener('artwork-layer-context-menu', handleContextMenu);
    return () => window.removeEventListener('artwork-layer-context-menu', handleContextMenu);
  }, []);

  const closeMenu = () => setMenu(null);

  const handleReorder = (mode: 'front' | 'forward' | 'backward' | 'back') => () => {
    if (menu) {
      reorderLayer(menu.layoutId, menu.layerId, mode);
    }
    closeMenu();
  };

  if (!menu) return null;

  // US-12H: right-click trên Mask group header → Context Menu có action "Release Mask"
  const menuLayer = (() => {
    const layout = layoutItems.find((l) => String(l.id) === String(menu.layoutId));
    if (!layout) return null;
    const selectable = (layout.layers ?? []).filter(isSelectableArtworkLayer);
    return findNode(selectable, menu.layerId);
  })();
  const isMaskGroupMenu = menuLayer !== null && isLayerMaskGroup(menuLayer);
  // Figma "Object Panel / Hover": the Object context menu adds Copy/Paste properties.
  const isObjectTarget = menuLayer !== null && isArtworkObjectLayer(menuLayer);

  const section1 = [
    {
      label: 'Copy',
      shortcut: '⌘C',
      onClick: () => {
        copyLayer(menu.layoutId, menu.layerId);
        closeMenu();
      },
    },
    {
      label: 'Paste',
      shortcut: '⌘V',
      onClick: () => {
        // Paste vào đúng layout vừa chuột phải (menu.layoutId) — không phụ thuộc
        // layout active, nên bản paste luôn xuất hiện ngay chỗ user đang nhìn.
        pasteLayer(menu.layoutId);
        closeMenu();
      },
      disabled: !canPasteLayer,
    },
    ...(isObjectTarget
      ? [
          { label: 'Copy properties', shortcut: '⌘C', disabled: true },
          { label: 'Paste properties', shortcut: '⌘V', disabled: true },
        ]
      : []),
    {
      label: 'Duplicate',
      shortcut: '⌘D',
      onClick: () => {
        duplicateLayer(menu.layoutId, menu.layerId);
        closeMenu();
      },
    },
    {
      label: 'Delete',
      shortcut: '⌫',
      onClick: () => {
        removeLayer(menu.layoutId, menu.layerId);
        closeMenu();
      },
    },
  ];

  const section2 = [
    {
      label: 'Bring to Front',
      shortcut: '⌘⌥]',
      onClick: handleReorder('front'),
    },
    {
      label: 'Bring Forward',
      shortcut: '⌘]',
      onClick: handleReorder('forward'),
    },
    {
      label: 'Send Backward',
      shortcut: '⌘[',
      onClick: handleReorder('backward'),
    },
    { label: 'Send to Back', shortcut: '⌘⌥[', onClick: handleReorder('back') },
  ];

  const section3 = [
    {
      label: isNodeHidden(menuLayer) ? 'Show' : 'Hide',
      shortcut: '⌘⌥H',
      onClick: () => {
        toggleLayerHidden(menu.layoutId, menu.layerId);
        closeMenu();
      },
    },
    {
      label: isNodeLocked(menuLayer) ? 'Unlock' : 'Lock',
      shortcut: '⌘⌥L',
      onClick: () => {
        toggleLayerLocked(menu.layoutId, menu.layerId);
        closeMenu();
      },
    },
  ];

  const menuContent = (
    <ActionMenu className='w-50' onClose={closeMenu}>
      {isMaskGroupMenu ? (
        <>
          <ActionMenu.Section>
            <ActionMenu.Item
              item={{
                label: 'Release Mask',
                onClick: () => {
                  if (menu) {
                    releaseMask(menu.layoutId, menu.layerId);
                    useArtworkEditorStore.getState().commitCanvas();
                  }
                  closeMenu();
                },
              }}
              onSelect={closeMenu}
            />
          </ActionMenu.Section>
          <ActionMenu.Divider />
        </>
      ) : null}
      <ActionMenu.Section>
        {section1.map((item) => (
          <ActionMenu.Item key={item.label} item={item} onSelect={closeMenu} />
        ))}
      </ActionMenu.Section>
      <ActionMenu.Divider />
      <ActionMenu.Section>
        {section2.map((item) => (
          <ActionMenu.Item key={item.label} item={item} onSelect={closeMenu} />
        ))}
      </ActionMenu.Section>
      <ActionMenu.Divider />
      <ActionMenu.Section>
        {section3.map((item) => (
          <ActionMenu.Item key={item.label} item={item} onSelect={closeMenu} />
        ))}
      </ActionMenu.Section>
    </ActionMenu>
  );

  return isMounted
    ? createPortal(
        <div
          ref={menuRef}
          className='fixed z-50'
          style={{
            left: flipHorizontal ? menu.x - rect.width : menu.x,
            top: flipVertical ? menu.y - rect.height : menu.y,
          }}
        >
          {menuContent}
        </div>,
        document.body,
      )
    : null;
}
