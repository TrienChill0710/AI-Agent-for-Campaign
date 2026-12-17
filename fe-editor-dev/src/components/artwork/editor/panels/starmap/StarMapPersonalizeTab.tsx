'use client';

import type React from 'react';
import { useRef, useState } from 'react';
import { Check, Plus, SquarePen } from 'lucide-react';
import Divider from '@/components/common/Divider';
import { PersonalizeTabBody } from '@/components/artwork/editor/panels/shared/personalize/PersonalizeSection';
import PersonalizeHeader from '@/components/artwork/editor/panels/shared/personalize/PersonalizeHeader';
import toast from '@/components/system/Toast/Toast';
import { RASTER_EXTENSIONS } from '@/constants/upload.constant';
import { normaliseImageFile } from '@/lib/artwork/imageSource';
import { uploadFile } from '@/lib/services/upload.service';
import {
  acceptFor,
  uploadRejectionMessage,
  validateUploadFile,
} from '@/utils/uploadValidation.util';
import {
  addStarMapCustomTheme,
  patchStarMapPersonalize,
  toggleStarMapStyle,
} from '@makeit-pod/core/artwork/layers/starmap/commands';
import {
  listStarMapThemes,
  type ResolvedStarMapTheme,
} from '@makeit-pod/core/artwork/layers/starmap/engine/themes';
import StarMapEditStyleFlyout from './StarMapEditStyleFlyout';
import StarMapThemeThumb from './StarMapThemeThumb';
import { useStarMapStyleStore, useStarMapThemeFor } from './starMapStyleStore';
import { useStarMapUpdate } from './useStarMapUpdate';

const SKY_IMAGE = { extensions: RASTER_EXTENSIONS };

function ThemeCard({
  theme,
  selected,
  editing,
  onToggle,
  onEdit,
}: {
  theme: ResolvedStarMapTheme;
  selected: boolean;
  editing: boolean;
  onToggle: () => void;
  onEdit: (card: HTMLElement) => void;
}): React.ReactElement {
  const cardRef = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={cardRef}
      className={`group relative flex h-22.5 w-17.5 flex-col gap-2 rounded-xl border p-1.75 transition-colors hover:bg-(--background-neutral-light) ${
        selected
          ? 'border-(--border-primary-light-selected)'
          : editing
            ? 'border-(--content-neutral-light)'
            : 'border-(--border-neutral-light) hover:border-(--content-neutral-light)'
      } ${editing ? 'bg-(--background-neutral-light)' : ''}`}
    >
      <button
        type='button'
        aria-label={theme.name}
        aria-pressed={selected}
        onClick={onToggle}
        className='absolute inset-0 cursor-pointer rounded-xl outline-none'
      />
      <StarMapThemeThumb theme={theme} className='pointer-events-none size-13.5 rounded-lg' />
      <div className='flex items-center gap-2'>
        <span className='t10-medium pointer-events-none min-w-0 flex-1 truncate text-(--content-neutral-strong)'>
          {theme.name}
        </span>
        <button
          type='button'
          aria-label={`Edit ${theme.name} style`}
          onClick={() => cardRef.current && onEdit(cardRef.current)}
          className={`relative size-3 shrink-0 cursor-pointer text-(--background-primary-default) ${
            editing ? 'flex' : 'hidden group-hover:flex'
          }`}
        >
          <SquarePen size={12} />
        </button>
      </div>
      {selected ? (
        <span className='pointer-events-none absolute top-3 right-3 flex size-4.5 items-center justify-center rounded-md bg-(--background-primary-default) text-white'>
          <Check size={12} strokeWidth={3} />
        </span>
      ) : null}
    </div>
  );
}

export default function StarMapPersonalizeTab(): React.ReactElement | null {
  const { layer, update } = useStarMapUpdate();
  const editingThemeId = useStarMapThemeFor(layer?.id, 'editingThemeId');
  const editTheme = useStarMapStyleStore((state) => state.edit);
  const editTriggerRef = useRef<HTMLElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  if (!layer) return null;
  const { dateLocationEnabled, styleEnabled, styles } = layer.starMap.personalize;
  const themes = listStarMapThemes(layer.starMap.personalize);

  const addTheme = async (file: File) => {
    const rejection = await validateUploadFile('image', file, SKY_IMAGE);
    if (rejection) {
      toast.danger(
        'Could not add your theme',
        uploadRejectionMessage('image', rejection, SKY_IMAGE),
      );
      return;
    }
    setIsUploading(true);
    try {
      const { file: upright, size } = await normaliseImageFile(file);
      if (!size) throw new Error('This image could not be read.');
      const { fileUrl } = await uploadFile('image', upright, { variant: 'original' });
      // PO (2026-11-24): an uploaded theme is named Untitled, not after its file.
      update((l) => addStarMapCustomTheme(l, { src: fileUrl, ...size }));
    } catch (error) {
      toast.danger(
        'Could not add your theme',
        error instanceof Error ? error.message : 'Please try another image.',
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <PersonalizeTabBody>
      <div className='px-4 pb-4.75'>
        <PersonalizeHeader
          title='Date and Location'
          description='Buyers can choose their own starmap to display on artwork'
          isSelected={dateLocationEnabled}
          onChange={(value) =>
            update((l) => patchStarMapPersonalize(l, { dateLocationEnabled: value }))
          }
        />
      </div>
      <Divider />
      <div className='px-4 pt-5 pb-4'>
        <PersonalizeHeader
          title='Style'
          description='Buyers can select style from files you choose below.'
          isSelected={styleEnabled}
          onChange={(value) => update((l) => patchStarMapPersonalize(l, { styleEnabled: value }))}
        />
      </div>
      {styleEnabled ? (
        <div className='grid grid-cols-3 gap-2 px-4'>
          {themes.map((theme) => (
            <ThemeCard
              key={theme.id}
              theme={theme}
              selected={styles.includes(theme.id)}
              editing={editingThemeId === theme.id}
              onToggle={() => update((l) => toggleStarMapStyle(l, theme.id))}
              onEdit={(card) => {
                editTriggerRef.current = card;
                editTheme(layer.id, theme.id);
              }}
            />
          ))}
          <button
            type='button'
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className='flex h-22.5 w-17.5 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-(--border-primary-light) p-1.75 text-(--background-primary-default) outline-none disabled:cursor-wait disabled:opacity-60'
          >
            <span className='t10-medium text-center'>Add your own theme</span>
            <Plus size={16} strokeWidth={2} className='m-1' />
          </button>
          <input
            ref={fileInputRef}
            type='file'
            accept={acceptFor('image', SKY_IMAGE)}
            className='hidden'
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void addTheme(file);
            }}
          />
        </div>
      ) : null}
      {editingThemeId ? (
        <StarMapEditStyleFlyout
          key={editingThemeId}
          themeId={editingThemeId}
          triggerRef={editTriggerRef}
        />
      ) : null}
    </PersonalizeTabBody>
  );
}
