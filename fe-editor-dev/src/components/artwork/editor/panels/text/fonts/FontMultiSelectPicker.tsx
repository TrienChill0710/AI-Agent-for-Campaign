'use client';

import { Trash2, Upload, X } from 'lucide-react';
import type React from 'react';
import { useMemo, useRef } from 'react';
import { ScrollFade } from '@/components/artwork/editor/panels/shared';
import Checkbox from '@/components/system/Checkbox/Checkbox';
import IconButton from '@/components/system/IconButton/IconButton';
import Popover from '@/components/system/Popover/Popover';
import SearchField from '@/components/system/SearchField/SearchField';
import { ensureCssFontFace } from '@/lib/artwork/textEngine/fonts/fontLoader';
import {
  fontsourceCatalogProvider,
  registerCatalogFont,
} from '@/lib/artwork/textEngine/fonts/providers/fontCatalogProvider';
import { ACCEPTED_FONT_ACCEPT_ATTR } from '@/lib/artwork/textEngine/fonts/providers/fontBackend';
import type { FontEntry } from '@makeit-pod/core/artwork/engines/font/types';
import { useScrollFade } from '@/hooks/useScrollFade.hook';
import { getFontEntry, registerFonts } from '@/stores/artwork/fontRegistryStore';
import { useFontDelete } from './useFontDelete';
import { type FontPickerItem, useFontPickerData } from './useFontPickerData';
import { useFontPickerPopover } from './useFontPickerPopover';
import { useFontPreview } from './useFontPreview';
import FontListSkeleton from './FontListSkeleton';
import { showTitleWhenTruncated } from '@/utils/truncatedTitle.util';
import { useFontUpload } from './useFontUpload';

const ROW_CLASS =
  'w-full cursor-pointer flex-row-reverse rounded-lg p-2 transition-colors hover:bg-(--background-neutral-light) [&>span:last-child]:min-w-0 [&>span:last-child]:flex-1';

const ROW_GAP = { gap: 'var(--padding-and-gap-12)' } as const;

function stopPropagation(event: React.SyntheticEvent): void {
  event.stopPropagation();
}

function FontCheckboxRow({
  item,
  selected,
  locked,
  onToggle,
  onDelete,
}: {
  item: FontPickerItem;
  selected: boolean;
  locked: boolean;
  onToggle: (item: FontPickerItem, next: boolean) => void;
  onDelete: (item: FontPickerItem) => void;
}): React.ReactElement {
  const { ref, previewStyle } = useFontPreview<HTMLDivElement>(item);

  return (
    <div ref={ref} className='group'>
      <Checkbox
        aria-label={item.family}
        isSelected={selected}
        isReadOnly={locked}
        onChange={(next) => onToggle(item, next)}
        className={ROW_CLASS}
        style={ROW_GAP}
      >
        <span className='flex items-center gap-2'>
          <span
            className={`t12-regular min-w-0 flex-1 truncate ${
              selected ? 'text-(--content-neutral-strong)' : 'text-(--content-neutral-medium)'
            }`}
            style={previewStyle}
            onMouseEnter={showTitleWhenTruncated}
          >
            {item.family}
          </span>
          {item.uploaded ? (
            <span
              className='flex shrink-0'
              onPointerDown={stopPropagation}
              onPointerUp={stopPropagation}
              onMouseDown={stopPropagation}
              onMouseUp={stopPropagation}
              onClick={stopPropagation}
              onKeyDown={stopPropagation}
            >
              <IconButton
                size='24'
                icon={<Trash2 />}
                aria-label={`Delete ${item.family}`}
                className='rounded-lg! opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100'
                onPress={() => onDelete(item)}
              />
            </span>
          ) : null}
        </span>
      </Checkbox>
    </div>
  );
}

export type FontMultiSelectPickerTriggerProps = {
  ref: (node: HTMLElement | null) => void;
  isOpen: boolean;
  toggle: () => void;
};

export default function FontMultiSelectPicker({
  values,
  weight,
  lockedValues,
  onChange,
  renderTrigger,
}: {
  values: string[];
  weight: number;
  lockedValues?: string[];
  onChange: (families: string[]) => void;
  renderTrigger: (props: FontMultiSelectPickerTriggerProps) => React.ReactNode;
}): React.ReactElement {
  const { open, setOpen, toggle, close, offset, triggerRef, setTriggerRef, contentRef } =
    useFontPickerPopover();
  const { query, setQuery, items, allItems, hasMore, sentinelRef } = useFontPickerData({ open });
  const listRef = useRef<HTMLDivElement>(null);
  const { showFade, updateFade } = useScrollFade(listRef);
  const { isUploading, inputRef, openFilePicker, handleFileChange } = useFontUpload((fonts) => {
    const merged = new Set(values);
    for (const font of fonts) merged.add(font.family);
    if (merged.size !== values.length) onChange([...merged]);
  });
  const { requestDelete } = useFontDelete(close);

  const selectedSet = useMemo(() => new Set(values), [values]);
  const lockedSet = useMemo(() => new Set(lockedValues), [lockedValues]);
  const selectedCount = useMemo(
    () => allItems.reduce((count, item) => (selectedSet.has(item.family) ? count + 1 : count), 0),
    [allItems, selectedSet],
  );
  const allSelected = allItems.length > 0 && selectedCount === allItems.length;

  const handleToggle = (item: FontPickerItem, next: boolean) => {
    if (!next) {
      if (lockedSet.has(item.family)) return;
      onChange(values.filter((family) => family !== item.family));
      return;
    }
    if (item.catalog) registerCatalogFont(item.catalog);
    void ensureCssFontFace(item.family, weight).catch(() => {});
    if (values.includes(item.family)) return;
    onChange([...values, item.family]);
  };

  const handleToggleAll = (next: boolean) => {
    if (!next) {
      const filtered = new Set(allItems.map((item) => item.family));
      onChange(values.filter((family) => !filtered.has(family) || lockedSet.has(family)));
      return;
    }
    const pending: FontEntry[] = [];
    for (const item of allItems) {
      if (!item.catalog || getFontEntry(item.family)) continue;
      pending.push(fontsourceCatalogProvider.toFontEntry(item.catalog));
    }
    if (pending.length > 0) registerFonts(pending);
    const merged = new Set(values);
    for (const item of allItems) merged.add(item.family);
    onChange([...merged]);
  };

  return (
    <>
      {renderTrigger({ ref: setTriggerRef, isOpen: open, toggle })}

      {offset != null && (
        <Popover
          isOpen={open}
          isNonModal
          triggerRef={triggerRef}
          placement='left top'
          offset={offset}
          containerPadding={16}
          className='overflow-hidden rounded-2xl'
          onOpenChange={(next) => {
            if (!next) setOpen(false);
          }}
        >
          <div
            ref={contentRef}
            data-panel
            className='panel-width-260 flex flex-col'
            style={{ height: 461, maxHeight: 'inherit' }}
          >
            <div className='flex items-center gap-4 px-4 pt-5'>
              <span className='t12-semibold flex-1 truncate text-(--content-neutral-medium)'>
                Fonts
              </span>
              <div className='flex shrink-0 items-center gap-1'>
                <IconButton
                  icon={<Upload />}
                  size='24'
                  aria-label='Upload font'
                  isDisabled={isUploading}
                  onPress={openFilePicker}
                  className='rounded-lg!'
                />
                <IconButton
                  icon={<X />}
                  size='24'
                  aria-label='Close font picker'
                  onPress={close}
                  className='rounded-lg!'
                />
              </div>
            </div>

            <div className='flex flex-col gap-2 border-y border-(--border-neutral-light) px-4 pb-2 pt-3'>
              <SearchField
                aria-label='Search font'
                placeholder='Search font'
                value={query}
                onChange={setQuery}
              />

              <Checkbox
                aria-label='Select all fonts'
                isSelected={allSelected}
                isIndeterminate={!allSelected && selectedCount > 0}
                isDisabled={allItems.length === 0}
                onChange={handleToggleAll}
                className={ROW_CLASS}
                style={ROW_GAP}
              >
                <span className='t12-medium block truncate text-(--content-neutral-medium)'>
                  Select all
                </span>
              </Checkbox>
            </div>

            <div className='relative min-h-0 flex-1'>
              <div
                ref={listRef}
                onScroll={updateFade}
                className='relative h-full overflow-y-auto px-4 py-1'
              >
                {isUploading ? (
                  <FontListSkeleton />
                ) : items.length === 0 ? (
                  <p className='t12-regular py-6 text-center text-(--content-neutral-medium)'>
                    No fonts found
                  </p>
                ) : (
                  items.map((item) => (
                    <FontCheckboxRow
                      key={item.family}
                      item={item}
                      selected={selectedSet.has(item.family)}
                      locked={lockedSet.has(item.family)}
                      onToggle={handleToggle}
                      onDelete={(font) => requestDelete(font.family)}
                    />
                  ))
                )}
                {hasMore ? <div ref={sentinelRef} className='h-4 w-full shrink-0' /> : null}
              </div>
              <ScrollFade visible={showFade} />
            </div>

            <input
              ref={inputRef}
              type='file'
              accept={ACCEPTED_FONT_ACCEPT_ATTR}
              multiple
              hidden
              onChange={handleFileChange}
            />
          </div>
        </Popover>
      )}
    </>
  );
}
