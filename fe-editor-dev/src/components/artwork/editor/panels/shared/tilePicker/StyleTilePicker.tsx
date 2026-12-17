'use client';

import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { History, Shapes } from 'lucide-react';
import PlayingCardsFanIcon from '@/assets/icons/playing-cards-fan.svg';
import { PanelPopover } from '@/components/editor/panels/PanelPopover';
import { useRecentChoices } from '@/hooks/editor/useRecentChoices';
import {
  TilePickerHeader,
  TilePickerSectionHeader,
  type PickerTile,
  type TilePickerExtraSection,
  TilePickerTileGrid,
} from './TilePickerParts';

/** Recent tiles the main view shows before "View all" (two rows of three). */
const RECENT_PREVIEW = 6;
const keyOf = (value: string) => value;

/**
 * "Choose …" popover docked left of the property panel, laid out like the icon picker:
 * recently used styles (per `storageKey`, per browser) and every style. Choosing a style
 * applies it and keeps the picker open. `renderTile` draws one style's preview.
 */
export default function StyleTilePicker<T extends string>({
  isOpen,
  triggerRef,
  title,
  allTitle,
  storageKey,
  options,
  value,
  renderTile,
  onChange,
  onClose,
  extraSection,
  patternLayout = false,
  recentEmptyText = 'Styles you choose appear here.',
  footer,
}: {
  isOpen: boolean;
  triggerRef: React.RefObject<HTMLElement | null>;
  title: string;
  allTitle: string;
  storageKey: string;
  options: { value: T; label: string }[];
  value: T | null;
  renderTile: (value: T) => React.ReactNode;
  onChange: (value: T) => void;
  onClose: () => void;
  extraSection?: TilePickerExtraSection;
  patternLayout?: boolean;
  recentEmptyText?: string;
  footer?: React.ReactNode;
}): React.ReactElement {
  const [view, setView] = useState<'root' | 'recent' | 'extra'>('root');
  const tiles = useMemo(
    () =>
      new Map<string, PickerTile>(options.map((o) => [o.value, { key: o.value, name: o.label }])),
    [options],
  );
  // Stored values of a style that no longer exists are dropped.
  const isValid = useMemo(
    () =>
      (item: unknown): item is T =>
        typeof item === 'string' && tiles.has(item),
    [tiles],
  );
  const { recent, push } = useRecentChoices<T>(storageKey, isValid, keyOf);
  const recentTiles = recent.flatMap((style) => tiles.get(style) ?? []);

  useEffect(() => {
    if (!isOpen) setView('root');
  }, [isOpen]);

  // Stays open so styles can be compared one after another; × (or a click elsewhere) closes it.
  const choose = (tile: PickerTile) => {
    onChange(tile.key as T);
    push(tile.key as T);
  };
  const renderPickerTile = (tile: PickerTile) => renderTile(tile.key as T);
  const grid = (items: PickerTile[], large: boolean, emptyText: string) => (
    <TilePickerTileGrid
      items={items}
      selectedKey={value}
      large={large}
      emptyText={emptyText}
      onChoose={choose}
      renderTile={renderPickerTile}
    />
  );
  const emptyRecent = recentEmptyText;
  const extraGrid = (section: TilePickerExtraSection, items: PickerTile[]) => (
    <>
      <TilePickerTileGrid
        items={items}
        selectedKey={section.selectedKey}
        emptyText={section.emptyText}
        onChoose={(tile) => section.onChoose(tile.key)}
        renderTile={(tile) => section.renderTile(tile.key)}
      />
      {section.action}
    </>
  );

  const drillPadding = patternLayout ? 'py-5' : 'py-4';
  const sectionClass = patternLayout
    ? 'flex flex-col gap-4 border-b border-(--border-neutral-light) px-4 py-5 last:border-b-0'
    : 'flex flex-col gap-3';
  const recentNode = (
    <section className={sectionClass}>
      <TilePickerSectionHeader
        icon={<History size={16} />}
        title='Recently used'
        onViewAll={!patternLayout || recentTiles.length ? () => setView('recent') : undefined}
      />
      {grid(recentTiles.slice(0, RECENT_PREVIEW), false, emptyRecent)}
    </section>
  );
  const extraNode = extraSection ? (
    <section className={sectionClass}>
      <TilePickerSectionHeader
        icon={extraSection.icon}
        title={extraSection.title}
        onViewAll={extraSection.tiles.length ? () => setView('extra') : undefined}
      />
      {extraGrid(extraSection, extraSection.tiles.slice(0, RECENT_PREVIEW))}
    </section>
  ) : null;
  const allNode = (
    <section className={sectionClass}>
      <TilePickerSectionHeader
        icon={patternLayout ? <PlayingCardsFanIcon className='size-4' /> : <Shapes size={16} />}
        title={allTitle}
      />
      {grid([...tiles.values()], true, 'No styles.')}
    </section>
  );

  return (
    <PanelPopover isOpen={isOpen} triggerRef={triggerRef} onClose={onClose}>
      <div className='flex h-201 max-h-screen w-65 flex-col' role='dialog' aria-label={title}>
        {view === 'extra' && extraSection ? (
          <>
            <TilePickerHeader
              tall={patternLayout}
              title={extraSection.viewAllTitle ?? extraSection.title}
              onBack={() => setView('root')}
              onClose={onClose}
            />
            <div
              className={`flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 ${drillPadding}`}
            >
              {extraGrid(extraSection, extraSection.tiles)}
            </div>
          </>
        ) : view === 'recent' ? (
          <>
            <TilePickerHeader
              tall={patternLayout}
              title='Recently used'
              onBack={() => setView('root')}
              onClose={onClose}
            />
            <div className={`min-h-0 flex-1 overflow-y-auto px-4 ${drillPadding}`}>
              {grid(recentTiles, false, emptyRecent)}
            </div>
          </>
        ) : (
          <>
            <TilePickerHeader tall={patternLayout} title={title} onClose={onClose} />
            {patternLayout ? (
              <div className='min-h-0 flex-1 overflow-y-auto'>
                {extraNode}
                {recentNode}
                {allNode}
              </div>
            ) : (
              <div className='flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-4 py-4'>
                {recentNode}
                {extraNode}
                {allNode}
              </div>
            )}
            {footer ? (
              <div className='shrink-0 border-t border-(--border-neutral-light) px-4 pt-4 pb-3.75'>
                {footer}
              </div>
            ) : null}
          </>
        )}
      </div>
    </PanelPopover>
  );
}
