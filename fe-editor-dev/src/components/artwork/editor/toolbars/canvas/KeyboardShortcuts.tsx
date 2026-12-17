'use client';

import {
  ArrowDown,
  ArrowUp,
  BoxSelect,
  BringToFront,
  CircleX,
  ClipboardPaste,
  Copy,
  CopyPlus,
  Expand,
  Focus,
  Group,
  Hand,
  LockKeyhole,
  Minus,
  MousePointer2,
  Move,
  Redo2,
  Scissors,
  SendToBack,
  Shrink,
  SquareMousePointer,
  Undo2,
  Ungroup,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Fragment, useEffect, useState } from 'react';
import type { ComponentType } from 'react';
import SegmentedTab from '@/components/system/SegmentedTab/SegmentedTab';

function useIsMac(): boolean {
  const [isMac, setIsMac] = useState(false);
  useEffect(() => {
    const platform = (navigator as any).userAgentData?.platform ?? navigator.platform ?? '';
    setIsMac(/Mac|iPod|iPhone|iPad/.test(platform));
  }, []);
  return isMac;
}

function getKeySymbols(isMac: boolean): Record<string, string> {
  return {
    command: isMac ? '⌘' : 'Ctrl',
    ctrl: isMac ? '⌃' : 'Ctrl',
    control: isMac ? '⌃' : 'Ctrl',
    alt: isMac ? '⌥' : 'Alt',
    option: isMac ? '⌥' : 'Alt',
    shift: '⇧',
    delete: '⌫',
    del: 'Del',
    escape: 'esc',
    esc: 'esc',
    space: 'space',
    enter: '↵',
  };
}

interface Shortcut {
  icon: ComponentType<{ size?: number; className?: string }>;
  label: string;
  keys: string[];
  altKeys?: string[];
}

const ESSENTIALS_LEFT: Shortcut[] = [
  { icon: Undo2, label: 'Undo', keys: ['command', 'Z'] },
  { icon: Redo2, label: 'Redo', keys: ['command', 'shift', 'Z'] },
  { icon: Copy, label: 'Copy', keys: ['command', 'C'] },
  { icon: ClipboardPaste, label: 'Paste', keys: ['command', 'V'] },
];

const ESSENTIALS_RIGHT: Shortcut[] = [
  { icon: CopyPlus, label: 'Duplicate', keys: ['command', 'D'] },
  { icon: CircleX, label: 'Delete', keys: ['delete'] },
  { icon: Scissors, label: 'Cut', keys: ['command', 'X'] },
];

const NAVIGATION_LEFT: Shortcut[] = [
  { icon: Move, label: 'Pan', keys: ['space', 'drag'], altKeys: ['two-finger drag'] },
  { icon: Hand, label: 'Hand tool', keys: ['H'] },
  { icon: Expand, label: 'Zoom', keys: ['command', 'mouse scroll'], altKeys: ['pinch'] },
  { icon: ZoomIn, label: 'Zoom in', keys: ['command', '+'] },
];

const NAVIGATION_RIGHT: Shortcut[] = [
  { icon: ZoomOut, label: 'Zoom out', keys: ['command', '-'] },
  { icon: ZoomIn, label: 'Zoom to 100%', keys: ['command', '0'] },
  { icon: Shrink, label: 'Zoom to fit', keys: ['command', '1'] },
  { icon: Focus, label: 'Zoom to selection', keys: ['command', '2'] },
];

const SELECTION_LEFT: Shortcut[] = [
  { icon: MousePointer2, label: 'Move / Select tool', keys: ['V'] },
  { icon: SquareMousePointer, label: 'Select all', keys: ['command', 'A'] },
  { icon: BoxSelect, label: 'Multi select', keys: ['shift', 'click'], altKeys: ['drag to select'] },
  { icon: Minus, label: 'Deselect', keys: ['esc'] },
];

const SELECTION_RIGHT: Shortcut[] = [
  { icon: Move, label: 'Move 1 px', keys: ['arrows'] },
  { icon: ClipboardPaste, label: 'Move 10 px', keys: ['shift', 'arrows'] },
  { icon: CopyPlus, label: 'Keep proportions', keys: ['shift', 'resize'] },
];

const LAYERS_LEFT: Shortcut[] = [
  { icon: Group, label: 'Group', keys: ['command', 'G'] },
  { icon: Ungroup, label: 'Ungroup', keys: ['command', 'shift', 'G'] },
  { icon: ArrowUp, label: 'Bring forward', keys: ['command', ']'] },
  { icon: ArrowDown, label: 'Send backward', keys: ['command', '['] },
  { icon: LockKeyhole, label: 'Lock / Unlock', keys: ['command', 'shift', 'L'] },
];

const LAYERS_RIGHT: Shortcut[] = [
  { icon: BringToFront, label: 'Bring to front', keys: [']'] },
  { icon: SendToBack, label: 'Send to back', keys: ['['] },
  { icon: ClipboardPaste, label: 'Flip horizontal', keys: ['shift', 'H'] },
  { icon: CopyPlus, label: 'Flip vertical', keys: ['shift', 'V'] },
];

const TAB_CONTENT: Record<string, { left: Shortcut[]; right: Shortcut[] }> = {
  essentials: { left: ESSENTIALS_LEFT, right: ESSENTIALS_RIGHT },
  navigation: { left: NAVIGATION_LEFT, right: NAVIGATION_RIGHT },
  selection: { left: SELECTION_LEFT, right: SELECTION_RIGHT },
  layers: { left: LAYERS_LEFT, right: LAYERS_RIGHT },
};

const TABS = [
  { id: 'essentials', label: 'Essentials' },
  { id: 'navigation', label: 'Navigation' },
  { id: 'selection', label: 'Selection' },
  { id: 'layers', label: 'Layers' },
];

function ShortcutKey({ keyName }: { keyName: string }) {
  const isMac = useIsMac();
  const symbols = getKeySymbols(isMac);
  const symbol = symbols[keyName.toLowerCase()] ?? keyName;
  return (
    <kbd
      className='flex items-center justify-center rounded-lg border border-(--border-neutral-light) px-2 py-1 text-(--content-neutral-strong)'
      style={{ font: '500 12px/16px "DM Mono", sans-serif' }}
    >
      {symbol}
    </kbd>
  );
}

function ShortcutItem({ icon: Icon, label, keys, altKeys }: Shortcut) {
  return (
    <div className='flex items-center justify-between'>
      <div className='flex items-center gap-2.5'>
        <Icon size={16} className='text-(--content-neutral-medium)' />
        <span className='text-xs font-medium text-(--content-neutral-medium)'>{label}</span>
      </div>
      <div className='flex items-center justify-end gap-2'>
        <div className='flex items-center gap-1'>
          {keys.map((key, i) => (
            <ShortcutKey key={`${key}-${i}`} keyName={key} />
          ))}
        </div>
        {altKeys && (
          <>
            <span className='text-[10px] font-medium leading-3 text-(--content-neutral-medium) design-allow-arbitrary:10px'>
              or
            </span>
            <div className='flex items-center gap-1'>
              {altKeys.map((key, i) => (
                <ShortcutKey key={`${key}-${i}`} keyName={key} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ShortcutColumn({ shortcuts }: { shortcuts: Shortcut[] }) {
  return (
    <div className='flex flex-1 flex-col gap-4'>
      {shortcuts.map((shortcut, i) => (
        <Fragment key={shortcut.label}>
          <ShortcutItem {...shortcut} />
          {i < shortcuts.length - 1 && <div className='h-px bg-(--border-neutral-light)' />}
        </Fragment>
      ))}
    </div>
  );
}

interface KeyboardShortcutsProps {
  onClose: () => void;
}

export default function KeyboardShortcuts({ onClose }: KeyboardShortcutsProps) {
  const [selectedTab, setSelectedTab] = useState('essentials');
  const content = TAB_CONTENT[selectedTab];

  return (
    <div
      className='flex w-205.5 flex-col'
      style={{ width: '822px', maxWidth: 'calc(100vw - 32px)' }}
    >
      <div className='flex items-center justify-between border-b border-(--border-neutral-light) px-4 py-3'>
        <div className='h-9 w-9' />
        <SegmentedTab
          items={TABS}
          size='small'
          selectedKey={selectedTab}
          onSelectionChange={setSelectedTab}
        />
        <button
          type='button'
          onClick={onClose}
          aria-label='Close'
          className='flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-(--content-neutral-medium) transition-colors hover:bg-(--background-neutral-light)'
        >
          <X size={20} />
        </button>
      </div>
      <div className='flex gap-10 p-6'>
        <ShortcutColumn shortcuts={content.left} />
        <ShortcutColumn shortcuts={content.right} />
      </div>
    </div>
  );
}
