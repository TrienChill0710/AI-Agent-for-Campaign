'use client';

import { Check, ChevronDown, Trash2, Type, Upload, X } from 'lucide-react';
import type React from 'react';
import { useRef, useState } from 'react';
import { PanelPopover } from '@/components/editor/panels/PanelPopover';
import { getFontEntry, registerFont } from '@/stores/artwork/fontRegistryStore';
import { useRecentFontsStore } from '@/stores/artwork/recentFontsStore';
import FontPickerPanel from './fonts/FontPickerPanel';
import IconButton from '@/components/system/IconButton/IconButton';
import Popover from '@/components/system/Popover/Popover';
import SearchField from '@/components/system/SearchField/SearchField';
import Select, { SelectItem, SelectSection } from '@/components/system/Select/Select';
import { getFontFamilyLabel } from '@/constants/artwork.constants';
import { ensureCssFontFace } from '@/lib/artwork/textEngine/fonts/fontLoader';
import { registerCatalogFont } from '@/lib/artwork/textEngine/fonts/providers/fontCatalogProvider';
import { ACCEPTED_FONT_ACCEPT_ATTR } from '@/lib/artwork/textEngine/fonts/providers/fontBackend';
import styles from './FontFamilyPicker.module.css';
import {
  type FontPickerCategory,
  type FontPickerItem,
  useFontPickerData,
} from './fonts/useFontPickerData';
import FontListSkeleton from './fonts/FontListSkeleton';
import { showTitleWhenTruncated } from '@/utils/truncatedTitle.util';
import { useFontDelete } from './fonts/useFontDelete';
import { useFontPickerPopover } from './fonts/useFontPickerPopover';
import { useFontPreview } from './fonts/useFontPreview';
import { useFontUpload } from './fonts/useFontUpload';

const FONT_CATEGORY_OPTIONS: Array<{
  value: FontPickerCategory;
  label: string;
  labelClassName?: string;
}> = [
  { value: 'serif', label: 'Serif', labelClassName: styles.categorySerif },
  { value: 'sans-serif', label: 'San Serif' },
  { value: 'handwriting', label: 'Hand written', labelClassName: styles.categoryHandwriting },
  { value: 'display', label: 'Decoration', labelClassName: styles.categoryDisplay },
];

function FontRow({
  item,
  selected,
  onSelect,
  onDelete,
}: {
  item: FontPickerItem;
  selected: boolean;
  onSelect: (item: FontPickerItem) => void;
  onDelete: (item: FontPickerItem) => void;
}): React.ReactElement {
  const { ref, previewStyle } = useFontPreview<HTMLDivElement>(item);

  return (
    <div
      ref={ref}
      className={`group flex h-8 w-full items-center gap-2 rounded-lg pr-3 transition-colors hover:bg-(--background-neutral-light) ${
        selected ? 'text-(--content-primary-default)' : 'text-(--content-neutral-medium)'
      }`}
    >
      <button
        type='button'
        onClick={() => onSelect(item)}
        className='flex h-full min-w-0 flex-1 cursor-pointer items-center py-2 pl-3 text-left'
        style={previewStyle}
      >
        <span className='flex-1 truncate text-xs' onMouseEnter={showTitleWhenTruncated}>
          {item.family}
        </span>
      </button>
      {item.uploaded ? (
        <IconButton
          size='24'
          icon={<Trash2 />}
          aria-label={`Delete ${item.family}`}
          className='rounded-lg! shrink-0 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100'
          onPress={() => onDelete(item)}
        />
      ) : null}
      {selected ? <Check size={16} className='shrink-0' /> : null}
    </div>
  );
}

export type FontFamilyPickerTriggerProps = {
  ref: (node: HTMLElement | null) => void;
  isOpen: boolean;
  toggle: () => void;
};

export default function FontFamilyPicker({
  value,
  weight,
  mixed = false,
  onChange,
  renderTrigger,
  popoverClassName,
  large = false,
}: {
  value: string;
  weight: number;
  mixed?: boolean;
  onChange: (family: string, preferredWeight?: number) => void;
  renderTrigger?: (props: FontFamilyPickerTriggerProps) => React.ReactNode;
  popoverClassName?: string;
  large?: boolean;
}): React.ReactElement {
  const [category, setCategory] = useState<FontPickerCategory>('all');
  const { open, setOpen, toggle, close, offset, triggerRef, setTriggerRef, contentRef } =
    useFontPickerPopover();
  const { query, setQuery, items, hasMore, sentinelRef } = useFontPickerData({ open, category });
  const listRef = useRef<HTMLDivElement>(null);
  const { isUploading, inputRef, openFilePicker, handleFileChange } = useFontUpload(
    (fonts) => {
      const [applied] = fonts;
      onChange(applied.family, applied.isVariable ? undefined : applied.weights[0]);
      setQuery('');
      setCategory('all');
      listRef.current?.scrollTo({ top: 0 });
    },
    { applyToSelectionAtPick: true },
  );
  const { requestDelete } = useFontDelete(close);

  const pushRecentFont = useRecentFontsStore((state) => state.push);

  const handleSelect = (item: FontPickerItem) => {
    if (item.catalog) registerCatalogFont(item.catalog);
    void ensureCssFontFace(item.family, weight).catch(() => {});
    onChange(item.family);
    close();
  };

  const handlePanelSelect = (item: FontPickerItem, nextWeight?: number) => {
    if (item.catalog) registerCatalogFont(item.catalog);
    if (item.entry && !getFontEntry(item.family)) registerFont(item.entry);
    const resolvedWeight =
      nextWeight ?? (item.weights.length > 0 ? Math.min(...item.weights) : undefined);
    void ensureCssFontFace(item.family, resolvedWeight ?? weight).catch(() => {});
    onChange(item.family, resolvedWeight);
    pushRecentFont(item.family);
  };

  return (
    <>
      {renderTrigger ? (
        renderTrigger({ ref: setTriggerRef, isOpen: open, toggle })
      ) : (
        <button
          ref={setTriggerRef}
          type='button'
          aria-label='Font family'
          aria-expanded={open}
          onClick={toggle}
          className={`flex ${large ? 'h-12' : 'h-11'} w-full items-center gap-2 rounded-xl border px-3 text-(--content-neutral-strong) transition-colors cursor-pointer ${
            open
              ? 'border-(--border-primary-light-selected)'
              : 'border-(--border-neutral-light) hover:border-(--border-primary-light-hover)'
          }`}
        >
          {large ? null : <Type className='h-3 w-3 shrink-0 text-(--content-neutral-medium)' />}
          <span
            className={`flex-1 truncate text-left ${large ? 't24-medium' : 'text-sm'} ${mixed ? 'text-(--content-neutral-medium)' : ''}`}
          >
            {mixed ? 'Mixed' : getFontFamilyLabel(value)}
          </span>
          <ChevronDown size={16} className='shrink-0 text-(--content-neutral-medium)' />
        </button>
      )}

      {large ? (
        <>
          <PanelPopover
            isOpen={open}
            triggerRef={triggerRef}
            onClose={close}
            offsetFromTrigger={0}
            alignToPanelTop
          >
            <div ref={contentRef} className='contents'>
              <FontPickerPanel
                open={open}
                value={value}
                weight={weight}
                mixed={mixed}
                isUploading={isUploading}
                onSelect={handlePanelSelect}
                onDelete={(font) => requestDelete(font.family)}
                onUpload={openFilePicker}
                onClose={close}
              />
            </div>
          </PanelPopover>
          <input
            ref={inputRef}
            type='file'
            accept={ACCEPTED_FONT_ACCEPT_ATTR}
            multiple
            hidden
            onChange={handleFileChange}
          />
        </>
      ) : null}

      {!large && offset != null && (
        <Popover
          isOpen={open}
          isNonModal
          triggerRef={triggerRef}
          placement='left top'
          offset={offset}
          containerPadding={16}
          className={['overflow-hidden rounded-2xl', popoverClassName].filter(Boolean).join(' ')}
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
                  tooltip='Upload font'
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

            <div className='flex flex-col gap-2 px-4 pb-2.5 pt-3'>
              <SearchField
                aria-label='Search font'
                placeholder='Search font'
                value={query}
                onChange={setQuery}
              />

              <Select
                aria-label='Font category'
                selectedKey={category}
                onSelectionChange={(key) => setCategory(key as FontPickerCategory)}
                className={styles.categorySelect}
                triggerClassName={styles.categoryTrigger}
                valueClassName={styles.categoryValue}
                listboxClassName={styles.categoryListbox}
              >
                <SelectSection className={styles.categorySection}>
                  <SelectItem id='all' textValue='All'>
                    All
                  </SelectItem>
                </SelectSection>
                <SelectSection className={styles.categorySection}>
                  <SelectItem
                    id='uploaded'
                    textValue='Font uploaded'
                    className={styles.categoryUploaded}
                  >
                    Font uploaded
                  </SelectItem>
                </SelectSection>
                <SelectSection className={styles.categorySection}>
                  {FONT_CATEGORY_OPTIONS.map((option) => (
                    <SelectItem key={option.value} id={option.value} textValue={option.label}>
                      <span className={option.labelClassName}>{option.label}</span>
                    </SelectItem>
                  ))}
                </SelectSection>
              </Select>
            </div>

            <div ref={listRef} className='min-h-0 flex-1 overflow-y-auto pl-4 pr-2'>
              {isUploading ? (
                <FontListSkeleton />
              ) : items.length === 0 ? (
                <p className='py-6 text-center text-xs text-(--content-neutral-medium)'>
                  No fonts found
                </p>
              ) : (
                items.map((item) => (
                  <FontRow
                    key={item.family}
                    item={item}
                    selected={!mixed && item.family === value}
                    onSelect={handleSelect}
                    onDelete={(font) => requestDelete(font.family)}
                  />
                ))
              )}
              {hasMore ? <div ref={sentinelRef} className='h-4 w-full shrink-0' /> : null}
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
