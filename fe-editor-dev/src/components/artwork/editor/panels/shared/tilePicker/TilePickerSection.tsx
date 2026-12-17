'use client';

import type React from 'react';
import { useRef } from 'react';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import PanelInlineError from '../PanelInlineError';
import { stopCanvasPointerDown } from '../stopCanvasPointerDown';
import StyleTilePicker from './StyleTilePicker';
import type { TilePickerExtraSection } from './TilePickerParts';
import TilePickerTrigger from './TilePickerTrigger';

export interface TilePickerOption<T extends string> {
  value: T;
  label: string;
}

/**
 * A panel section whose field opens the docked tile picker (recently used + every option),
 * as Shape / Style / Highlight / Direction do. `beforeField` / `children` hold what sits
 * above / below the field (e.g. a Single | Mix switch and its colour). Open state is owned by
 * the caller so only one picker is open at a time; `storageKey` keeps its recently used list.
 */
export default function TilePickerSection<T extends string>({
  title,
  pickerTitle,
  allTitle,
  storageKey,
  options,
  value,
  onChange,
  renderTile,
  isPickerOpen,
  onPickerOpenChange,
  error,
  fallbackLabel,
  extraSection,
  beforeField,
  children,
}: {
  title: string;
  pickerTitle: string;
  allTitle: string;
  storageKey: string;
  options: TilePickerOption<T>[];
  value: T;
  onChange: (value: T) => void;
  renderTile: (value: T) => React.ReactNode;
  isPickerOpen: boolean;
  onPickerOpenChange: (open: boolean) => void;
  /** Inline failure of changing this field (the previous value stays applied). */
  error?: string | null;
  /** Trigger label for a value none of the options has (e.g. a shape only a template sets). */
  fallbackLabel?: string;
  /** A list between "Recently used" and "All …" in the picker (see `TilePickerExtraSection`). */
  extraSection?: TilePickerExtraSection;
  beforeField?: React.ReactNode;
  children?: React.ReactNode;
}): React.ReactElement {
  const fieldRef = useRef<HTMLButtonElement>(null);
  const label = options.find((option) => option.value === value)?.label ?? fallbackLabel ?? value;

  return (
    <PanelSection title={title}>
      <div className='flex flex-col gap-2' onPointerDown={stopCanvasPointerDown}>
        {beforeField}
        <TilePickerTrigger
          ref={fieldRef}
          ariaLabel={`${title} style`}
          label={label}
          isOpen={isPickerOpen}
          onToggle={() => onPickerOpenChange(!isPickerOpen)}
        />
        <PanelInlineError message={error ?? null} />
        {children}
        <StyleTilePicker
          isOpen={isPickerOpen}
          triggerRef={fieldRef}
          title={pickerTitle}
          allTitle={allTitle}
          storageKey={storageKey}
          options={options}
          value={value}
          onChange={onChange}
          onClose={() => onPickerOpenChange(false)}
          renderTile={renderTile}
          extraSection={extraSection}
        />
      </div>
    </PanelSection>
  );
}
