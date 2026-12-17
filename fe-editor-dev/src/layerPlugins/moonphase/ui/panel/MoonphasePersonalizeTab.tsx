'use client';

import type React from 'react';
import { useRef, useState } from 'react';
import Divider from '@/components/common/Divider';
import PersonalizeHeader from '@/components/artwork/editor/panels/shared/personalize/PersonalizeHeader';
import { PersonalizeTabBody } from '@/components/artwork/editor/panels/shared/personalize/PersonalizeSection';
import {
  addMoonphaseCustomStyle,
  appendCustomPhases,
  moveCustomPhase,
  patchMoonphasePersonalize,
  removeCustomPhase,
  renameCustomStyle,
  toggleMoonphaseStyle,
  updateMoonphaseCustomStyle,
} from '../../data/commands';
import { UNTITLED_STYLE_NAME } from '../../data/defaults';
import { MOON_PHASE_COUNT } from '../../data/engine/moonphase-date';
import { listMoonStyles } from '../../data/styles';
import { useMoonphaseLayerActions } from '../useMoonphaseLayerActions';
import MoonStyleCard from './MoonStyleCard';
import MoonStylePhasesPopover from './MoonStylePhasesPopover';
import { MOONPHASE_UPLOAD_ACCEPT, useMoonphaseUploads } from './useMoonphaseUploads';

export const MOONPHASE_DATE_COPY = {
  title: 'Date',
  description: 'Buyers can choose their own date to display the moonphase on artwork',
} as const;

const newStyleId = () =>
  `custom-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export default function MoonphasePersonalizeTab(): React.ReactElement | null {
  const { layer, apply } = useMoonphaseLayerActions();
  const { isUploading, uploadPhotos } = useMoonphaseUploads();
  const [openStyleId, setOpenStyleId] = useState<string | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  if (!layer) return null;

  const { moonphase } = layer;
  const { personalize } = moonphase;
  const styles = listMoonStyles(moonphase);
  const openStyle = styles.find((style) => style.id === openStyleId);
  const openCustom = moonphase.customStyles.find((style) => style.id === openStyleId);

  const updateOpenCustom = (update: Parameters<typeof updateMoonphaseCustomStyle>[2]) => {
    if (openStyleId) apply((current) => updateMoonphaseCustomStyle(current, openStyleId, update));
  };

  const addStyle = async (files: File[]) => {
    const images = await uploadPhotos(files, MOON_PHASE_COUNT);
    if (!images.length) return;
    const id = newStyleId();
    apply((current) => addMoonphaseCustomStyle(current, { id, name: UNTITLED_STYLE_NAME, images }));
    triggerRef.current = addButtonRef.current;
    setOpenStyleId(id);
  };

  const addPhases = async (files: File[]) => {
    const room = MOON_PHASE_COUNT - (openCustom?.images.length ?? MOON_PHASE_COUNT);
    const images = await uploadPhotos(files, room);
    if (images.length) updateOpenCustom((style) => appendCustomPhases(style, images));
  };

  return (
    <PersonalizeTabBody>
      <div className='px-4 pb-4.75'>
        <PersonalizeHeader
          {...MOONPHASE_DATE_COPY}
          isSelected={personalize.dateEnabled}
          onChange={(dateEnabled) =>
            apply((current) => patchMoonphasePersonalize(current, { dateEnabled }))
          }
        />
      </div>
      <Divider />
      <div className='px-4 pt-5 pb-4'>
        <PersonalizeHeader
          title='Style'
          description='Buyers can select style from files you choose below.'
          isSelected={personalize.styleEnabled}
          onChange={(styleEnabled) =>
            apply((current) => patchMoonphasePersonalize(current, { styleEnabled }))
          }
        />
      </div>
      {personalize.styleEnabled ? (
        <div className='flex flex-col gap-3 px-4 pb-5'>
          {styles.map((style) => (
            <MoonStyleCard
              key={style.id}
              style={style}
              isSelected={personalize.styles.includes(style.id)}
              isOpen={openStyleId === style.id}
              onToggle={() => apply((current) => toggleMoonphaseStyle(current, style.id))}
              onOpen={(card) => {
                triggerRef.current = card;
                setOpenStyleId(style.id);
              }}
            />
          ))}
          <button
            ref={addButtonRef}
            type='button'
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className='t12-semibold flex h-9 w-full cursor-pointer items-center justify-center rounded-xl bg-(--background-neutral-light) text-(--content-neutral-strong) transition-colors hover:bg-(--background-neutral-subtle) disabled:cursor-wait disabled:opacity-60'
          >
            Add your moonphase
          </button>
          <input
            ref={fileInputRef}
            type='file'
            multiple
            accept={MOONPHASE_UPLOAD_ACCEPT}
            className='hidden'
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = '';
              if (files.length) void addStyle(files);
            }}
          />
        </div>
      ) : null}
      {openStyle ? (
        <MoonStylePhasesPopover
          key={openStyle.id}
          style={openStyle}
          custom={openCustom}
          triggerRef={triggerRef}
          isUploading={isUploading}
          onClose={() => setOpenStyleId(null)}
          onRename={(name) => updateOpenCustom((style) => renameCustomStyle(style, name))}
          onRemove={(index) => updateOpenCustom((style) => removeCustomPhase(style, index))}
          onMove={(from, to) => updateOpenCustom((style) => moveCustomPhase(style, from, to))}
          onUpload={(files) => void addPhases(files)}
        />
      ) : null}
    </PersonalizeTabBody>
  );
}
