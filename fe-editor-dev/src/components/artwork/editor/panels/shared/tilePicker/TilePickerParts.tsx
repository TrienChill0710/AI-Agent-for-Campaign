'use client';

import type React from 'react';
import { ArrowLeft, X } from 'lucide-react';

const HEADER_BUTTON_CLASS =
  'flex size-6 cursor-pointer items-center justify-center rounded-lg text-(--content-neutral-medium) hover:bg-(--background-neutral-light)';

/** A tile the pickers (e.g. icon, dot, corner) can list: a stable key and an accessible name. */
export interface PickerTile {
  key: string;
  name: string;
}

/**
 * An extra list between "Recently used" and "All …" (e.g. Word Cloud "Uploaded patterns"), with
 * its own "View all" page. Its tiles are not options of the field: choosing one calls `onChoose`.
 */
export interface TilePickerExtraSection {
  title: string;
  viewAllTitle?: string;
  icon: React.ReactNode;
  tiles: PickerTile[];
  /** Key of the tile the field currently uses, if any. */
  selectedKey: string | null;
  emptyText: string;
  onChoose: (key: string) => void;
  renderTile: (key: string) => React.ReactNode;
  /** Shown under the list on both pages (e.g. an upload button). */
  action?: React.ReactNode;
}

/** Picker header ("Choose …"), or "← Title" on a drill-in view; × closes the picker. */
export function TilePickerHeader({
  title,
  onBack,
  onClose,
  tall = false,
}: {
  title: string;
  onBack?: () => void;
  onClose: () => void;
  tall?: boolean;
}): React.ReactElement {
  return (
    <div
      className={`flex shrink-0 items-center justify-between gap-2 border-b border-(--border-neutral-light) px-4 ${tall ? 'h-16' : 'py-4'}`}
    >
      <TilePickerTitle title={title} onBack={onBack} />
      <button type='button' aria-label='Close' onClick={onClose} className={HEADER_BUTTON_CLASS}>
        <X size={16} />
      </button>
    </div>
  );
}

/** Title with an optional back arrow (also used inside the library chooser's header). */
export function TilePickerTitle({
  title,
  onBack,
}: {
  title: string;
  onBack?: () => void;
}): React.ReactElement {
  return (
    <div className='flex min-w-0 items-center gap-2'>
      {onBack ? (
        <button type='button' aria-label='Back' onClick={onBack} className={HEADER_BUTTON_CLASS}>
          <ArrowLeft size={16} />
        </button>
      ) : null}
      <span className='t12-semibold truncate text-(--content-neutral-medium)'>{title}</span>
    </div>
  );
}

/** Section title row of a main view: icon, title and an optional "View all". */
export function TilePickerSectionHeader({
  icon,
  title,
  onViewAll,
}: {
  icon: React.ReactNode;
  title: string;
  onViewAll?: () => void;
}): React.ReactElement {
  return (
    <div className='flex items-center justify-between gap-2'>
      <span className='t12-semibold flex items-center gap-2 text-(--content-neutral-strong)'>
        {icon}
        {title}
      </span>
      {onViewAll ? (
        <button
          type='button'
          onClick={onViewAll}
          className='t12-medium cursor-pointer text-(--content-neutral-medium) hover:text-(--content-neutral-strong)'
        >
          View all
        </button>
      ) : null}
    </div>
  );
}

/** Grid of tiles; `large` is the 2-column "All …" preview of the design. */
export function TilePickerTileGrid<T extends PickerTile>({
  items,
  selectedKey,
  large = false,
  emptyText,
  onChoose,
  renderTile,
}: {
  items: T[];
  selectedKey: string | null;
  large?: boolean;
  emptyText: string;
  onChoose: (item: T) => void;
  renderTile: (item: T, large: boolean) => React.ReactNode;
}): React.ReactElement {
  if (items.length === 0) {
    return <p className='t12-regular py-2 text-(--content-neutral-light)'>{emptyText}</p>;
  }
  return (
    <div className={`grid gap-3 ${large ? 'grid-cols-2' : 'grid-cols-3'}`}>
      {items.map((item) => (
        <button
          key={item.key}
          type='button'
          title={item.name}
          aria-label={item.name}
          aria-pressed={item.key === selectedKey}
          onClick={() => onChoose(item)}
          className={`flex aspect-square w-full cursor-pointer items-center justify-center rounded-xl border bg-(--background-neutral-light) transition-colors hover:bg-(--background-neutral-medium) ${
            large ? 'p-4' : 'p-3'
          } ${
            item.key === selectedKey
              ? 'border-(--border-primary-light-selected)'
              : 'border-transparent'
          }`}
        >
          {renderTile(item, large)}
        </button>
      ))}
    </div>
  );
}
