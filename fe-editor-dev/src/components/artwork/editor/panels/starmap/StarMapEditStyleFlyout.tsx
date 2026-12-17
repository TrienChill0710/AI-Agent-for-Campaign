'use client';

import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { PanelPopover } from '@/components/editor/panels/PanelPopover';
import {
  applyStarMapTheme,
  resolveStarMapTheme,
} from '@makeit-pod/core/artwork/layers/starmap/engine/themes';
import type { StarMapThemeColorKey } from '@makeit-pod/core/artwork/layers/starmap/engine/types';
import type { ArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/schema';
import {
  patchStarMapPersonalize,
  patchStarMapThemeColors,
} from '@makeit-pod/core/artwork/layers/starmap/commands';
import StarMapColorField from './StarMapColorField';
import StarMapPreviewImage from './StarMapPreviewImage';
import { useStarMapStyleStore } from './starMapStyleStore';
import { useStarMapUpdate } from './useStarMapUpdate';

const FLYOUT_GAP = 12;
const PREVIEW_STAR_MAP_SIZE = 104;
const PREVIEW_RADIUS = 9.23;
const PREVIEW_BACKGROUND = '#E4E4E4';

const ROWS: Array<{ key: StarMapThemeColorKey; label: string }> = [
  { key: 'background', label: 'Sky background' },
  { key: 'stars', label: 'Star' },
  { key: 'milkyWay', label: 'Milky way' },
  { key: 'constellation', label: 'Constellations' },
  { key: 'graticule', label: 'Graticule' },
  { key: 'atmosphere', label: 'Atmosphere' },
];

/** The backend keeps a swatch label up to 255 characters. */
const THEME_NAME_MAX_LENGTH = 255;
function renameUploadedTheme(
  layer: ArtworkStarMapLayer,
  themeId: string,
  name: string,
): ArtworkStarMapLayer {
  const { customThemes } = layer.starMap.personalize;
  return patchStarMapPersonalize(layer, {
    customThemes: customThemes.map((theme) => (theme.id === themeId ? { ...theme, name } : theme)),
  });
}

const TITLE_CLASS = 't12-semibold min-w-0 flex-1 truncate text-(--content-neutral-medium)';

function ThemeNameInput({
  name,
  onRename,
}: {
  name: string;
  onRename: (name: string) => void;
}): React.ReactElement {
  const [draft, setDraftState] = useState<string | null>(null);
  const draftRef = useRef<string | null>(null);
  const renameRef = useRef(onRename);
  renameRef.current = onRename;
  const setDraft = (value: string | null) => {
    draftRef.current = value;
    setDraftState(value);
  };
  const commit = () => {
    const value = draftRef.current;
    setDraft(null);
    if (value !== null) renameRef.current(value);
  };
  useEffect(
    () => () => {
      if (draftRef.current !== null) renameRef.current(draftRef.current);
    },
    [],
  );
  return (
    <input
      aria-label='Theme name'
      value={draft ?? name}
      maxLength={THEME_NAME_MAX_LENGTH}
      onFocus={() => setDraft(name)}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === 'Escape') setDraft(null);
        if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur();
      }}
      className={`${TITLE_CLASS} cursor-text bg-transparent caret-(--content-neutral-strong) outline-none`}
    />
  );
}

export default function StarMapEditStyleFlyout({
  themeId,
  triggerRef,
}: {
  themeId: string;
  triggerRef: React.RefObject<HTMLElement | null>;
}): React.ReactElement | null {
  const { layer, update } = useStarMapUpdate();
  const flyoutRef = useRef<HTMLElement>(null);
  const closeEdit = useStarMapStyleStore((state) => state.closeEdit);
  const personalize = layer?.starMap.personalize;
  const theme = useMemo(
    () => (personalize ? resolveStarMapTheme(personalize, themeId) : undefined),
    [personalize, themeId],
  );
  const previewLayer = useMemo(
    () => (layer && theme ? applyStarMapTheme(layer, theme) : null),
    [layer, theme],
  );
  if (!layer || !theme || !previewLayer) return null;
  const isUploaded = layer.starMap.personalize.customThemes.some((t) => t.id === themeId);

  const colorOf = (key: StarMapThemeColorKey) =>
    key === 'background' ? (theme.background ?? '#FFFFFF') : theme[key];

  return (
    <PanelPopover
      isOpen
      triggerRef={triggerRef}
      onClose={closeEdit}
      panelGap={FLYOUT_GAP}
      alignToPanelTop
    >
      <section
        ref={flyoutRef}
        data-panel
        aria-label={`Edit ${theme.name} style`}
        className='editor-side-panel-height flex w-65 flex-col overflow-hidden rounded-2xl bg-(--background-common-surface)'
      >
        <div className='flex h-16 shrink-0 items-center justify-between gap-4 border-b border-(--border-neutral-light) px-4'>
          {isUploaded ? (
            <ThemeNameInput
              name={theme.name}
              onRename={(name) => {
                const next = name.trim().slice(0, THEME_NAME_MAX_LENGTH);
                if (next && next !== theme.name) {
                  update((l) => renameUploadedTheme(l, themeId, next));
                }
              }}
            />
          ) : (
            <p className={TITLE_CLASS}>{theme.name}</p>
          )}
          <button
            type='button'
            aria-label='Close edit style'
            onClick={closeEdit}
            className='flex size-6 cursor-pointer items-center justify-center rounded p-1 text-(--content-neutral-medium) transition-colors hover:bg-(--background-neutral-subtle)'
          >
            <X size={16} />
          </button>
        </div>
        <div className='px-4 py-5'>
          <div
            className='flex h-37.5 items-center justify-center'
            style={{ borderRadius: PREVIEW_RADIUS, backgroundColor: PREVIEW_BACKGROUND }}
          >
            <StarMapPreviewImage layer={previewLayer} size={PREVIEW_STAR_MAP_SIZE} />
          </div>
        </div>
        <div className='flex flex-col gap-3 pb-5'>
          {ROWS.map((row) => (
            <div key={row.key} className='flex h-9 items-center gap-2 px-4'>
              <span className='t12-semibold w-23.5 shrink-0 whitespace-nowrap text-(--content-neutral-medium)'>
                {row.label}
              </span>
              {row.key === 'background' && theme.image ? (
                <div className='t12-regular flex h-9 w-31.5 shrink-0 items-center gap-2 rounded-xl border border-(--border-neutral-light) px-2.75 text-(--content-neutral-strong)'>
                  {/* biome-ignore lint/performance/noImgElement: the uploaded sky image at swatch size */}
                  <img
                    src={theme.image.src}
                    alt=''
                    className='size-5 rounded-full border border-black/10 object-cover'
                  />
                  <span>Image</span>
                </div>
              ) : (
                <StarMapColorField
                  label={`${theme.name} ${row.label}`}
                  beside={flyoutRef}
                  hex={colorOf(row.key)}
                  className='w-31.5 shrink-0'
                  onChange={(color) =>
                    update((l) => patchStarMapThemeColors(l, themeId, { [row.key]: color.hex }))
                  }
                />
              )}
            </div>
          ))}
        </div>
      </section>
    </PanelPopover>
  );
}
