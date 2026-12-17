'use client';

import classNames from 'classnames';
import { Move, Upload, X } from 'lucide-react';
import { type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from 'react';
import ThumbColor from '@/assets/images/assets/thumb-color.svg';
import ThumbImage from '@/assets/images/assets/thumb-image.svg';
import {
  ColorPickerModal,
  type GradientStopData as GradientStop,
} from '@/components/editor/panels/ColorPickerModal';
import { fontSampleImage, isFontUrl } from '@/components/assets/FontSample';
import ChooseItemModal, { type ThumbnailPickerItem } from '@/components/library/ChooseItemModal';
import type { PickerSource } from '@/hooks/assets/useFirstItemThumbnail';
import Button from '@/components/system/Button/Button';
import Dialog from '@/components/system/Dialog/Dialog';
import toast from '@/components/system/Toast/Toast';
import { checkerboard, PREVIEW_CHECKER } from '@/utils/swatch.util';
import { thumbnailToFile, withAlpha } from '@/utils/thumbnail.util';
import { CONTENT_MISMATCH_MESSAGE, contentMatchesExtension } from '@/utils/uploadValidation.util';

type ThumbnailMode = 'image' | 'color';

export interface ThumbnailValue {
  file: File;
  mode: ThumbnailMode;
  imageUrl?: string;
  color?: string;
  colorOpacity?: number;
  gradient?: { start: GradientStop; end: GradientStop };
  offset: { x: number; y: number };
  zoom: number;
  /** The uncropped picture, so the crop can be reopened; absent for a colour. */
  sourceFile?: File;
  /** The uncropped picture's media when it already has one, so it is not uploaded again. */
  sourceMediaId?: number;
}

/**
 * How a saved thumbnail was cut from its picture. Offsets are shares of the frame,
 * so they hold whatever size the editor draws at.
 */
export interface ThumbnailCrop {
  sourceUrl: string;
  sourceMediaId?: number;
  zoom: number;
  x: number;
  y: number;
}

/** The "Choose {noun}" picker: the items of the collection the asset sits in (spec Frame 5). */
export interface ThumbnailPicker {
  noun: string;
  items?: ThumbnailPickerItem[];
  /** Read when the picker opens, for a collection whose items are not on screen. */
  source?: PickerSource;
  collectionName?: string;
}

interface ChangeThumbnailModalProps {
  isOpen: boolean;
  onClose: () => void;
  name: string;
  imageUrl?: string;
  onSave?: (value: ThumbnailValue) => void;
  isSaving?: boolean;
  /** Without one there is no collection to pick from, so the Choose button is left out. */
  picker?: ThumbnailPicker;
  /** Reopens on the uncropped picture at the saved zoom, so it can be zoomed back out. */
  crop?: ThumbnailCrop;
  /** With no picture yet, the editor opens on this colour, e.g. a swatch's own. */
  defaultColor?: {
    color: string;
    opacity?: number;
    gradient?: { start: GradientStop; end: GradientStop };
  };
  imageBackdrop?: string;
  fileRule?: ThumbnailFileRule;
}

export interface ThumbnailFileRule {
  accept: string;
  isAccepted: (file: File) => boolean;
  maxSize: (file: File) => number;
  invalidMessage: string;
  sizeMessage: string;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const DEFAULT_COLOR = '#6F6FFF';
const DEFAULT_GRADIENT = {
  start: { color: '#6F6FFF', opacity: 100 },
  end: { color: '#EB2F96', opacity: 100 },
};
const sameStop = (a: GradientStop, b: GradientStop) =>
  a.color === b.color && a.opacity === b.opacity;
const PREVIEW_SIZE = 242;
const MB = 1024 * 1024;
const isSvgFile = (file: File) => file.type === 'image/svg+xml' || /\.svg$/i.test(file.name);

const DEFAULT_FILE_RULE: ThumbnailFileRule = {
  accept: 'image/png,image/jpeg,image/svg+xml,.png,.jpg,.jpeg,.svg',
  isAccepted: (file) =>
    isSvgFile(file) ||
    ['image/png', 'image/jpeg'].includes(file.type) ||
    /\.(png|jpe?g)$/i.test(file.name),
  maxSize: (file) => (isSvgFile(file) ? Number.POSITIVE_INFINITY : 50 * MB),
  invalidMessage: 'Unsupported file format. Accepted: PNG, JPG, SVG.',
  sizeMessage: 'File too large. Max size: 50 MB (PNG/JPG). SVG has no size limit.',
};

export const SWATCH_THUMBNAIL_FILE_RULE: ThumbnailFileRule = {
  accept: 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp',
  isAccepted: (file) =>
    ['image/png', 'image/jpeg', 'image/webp'].includes(file.type) ||
    /\.(png|jpe?g|webp)$/i.test(file.name),
  maxSize: () => 10 * MB,
  invalidMessage: 'Unsupported file format. Accepted: PNG, JPG, WEBP.',
  sizeMessage: 'File size exceeds 10MB limit',
};

export const itemThumbnailFileRule = (type?: string) =>
  type === 'pattern' ? SWATCH_THUMBNAIL_FILE_RULE : undefined;

/** The crop to keep with a saved thumbnail, once its uncropped picture has a URL. */
export const thumbnailCrop = (value: ThumbnailValue, sourceUrl: string): ThumbnailCrop => ({
  sourceUrl,
  zoom: value.zoom,
  x: value.offset.x / PREVIEW_SIZE,
  y: value.offset.y / PREVIEW_SIZE,
});

export default function ChangeThumbnailModal({
  isOpen,
  onClose,
  name,
  imageUrl,
  onSave,
  isSaving,
  picker,
  crop,
  defaultColor,
  imageBackdrop,
  fileRule = DEFAULT_FILE_RULE,
}: ChangeThumbnailModalProps) {
  const initialSource = crop?.sourceUrl ?? imageUrl;
  const initialOffset = crop
    ? { x: crop.x * PREVIEW_SIZE, y: crop.y * PREVIEW_SIZE }
    : { x: 0, y: 0 };
  const startsOnColor = !initialSource && Boolean(defaultColor);
  const [mode, setMode] = useState<ThumbnailMode>(startsOnColor ? 'color' : 'image');
  const [source, setSource] = useState<string | undefined>(initialSource);
  const [sourceFile, setSourceFile] = useState<File | undefined>();
  const [sourceMediaId, setSourceMediaId] = useState(crop?.sourceMediaId);
  const [isRendering, setIsRendering] = useState(false);
  const [natural, setNatural] = useState<{ width: number; height: number } | null>(null);
  const [zoom, setZoom] = useState(crop?.zoom ?? MIN_ZOOM);
  const [offset, setOffset] = useState(initialOffset);
  const [hasDragged, setHasDragged] = useState(false);
  const [color, setColor] = useState(defaultColor?.color ?? DEFAULT_COLOR);
  const [colorOpacity, setColorOpacity] = useState(defaultColor?.opacity ?? 100);
  const [colorMode, setColorMode] = useState<'solid' | 'gradient'>(
    defaultColor?.gradient ? 'gradient' : 'solid',
  );
  const initialGradient = defaultColor?.gradient ?? DEFAULT_GRADIENT;
  const [gradient, setGradient] = useState<{ start: GradientStop; end: GradientStop }>(
    initialGradient,
  );
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [sourceChanged, setSourceChanged] = useState(false);

  const objectUrl = useRef<string | undefined>(undefined);

  const dropObjectUrl = () => {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = undefined;
  };

  // Reopening shows the thumbnail as it is now, not last time's unsaved edits.
  const reset = () => {
    dropObjectUrl();
    setMode(startsOnColor ? 'color' : 'image');
    if (defaultColor) {
      setColor(defaultColor.color);
      setColorOpacity(defaultColor.opacity ?? 100);
      setColorMode(defaultColor.gradient ? 'gradient' : 'solid');
      if (defaultColor.gradient) setGradient(defaultColor.gradient);
    }
    setSource(initialSource);
    setSourceFile(undefined);
    setSourceChanged(false);
    setSourceMediaId(crop?.sourceMediaId);
    setZoom(crop?.zoom ?? MIN_ZOOM);
    setOffset(initialOffset);
    // The hint shows on every open, a reopened crop included, until the picture is dragged.
    setHasDragged(false);
    setNatural(null);
  };

  const [wasOpen, setWasOpen] = useState(isOpen);
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (isOpen) reset();
  }

  const [seededFrom, setSeededFrom] = useState(initialSource);
  if (seededFrom !== initialSource) {
    setSeededFrom(initialSource);
    setSource(initialSource);
    setSourceChanged(false);
    setSourceMediaId(crop?.sourceMediaId);
    setZoom(crop?.zoom ?? MIN_ZOOM);
    setOffset(initialOffset);
  }

  // A font file cannot be drawn as a picture, so the editor works on its "Aa" sample.
  useEffect(() => {
    if (!isFontUrl(source)) return;
    let isCurrent = true;
    fontSampleImage(source).then((sample) => {
      if (isCurrent) setSource(sample);
    });
    return () => {
      isCurrent = false;
    };
  }, [source]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const zoomPercent = ((zoom - MIN_ZOOM) / (MAX_ZOOM - MIN_ZOOM)) * 100;

  const initialMode: ThumbnailMode = startsOnColor ? 'color' : 'image';
  const isImageChanged =
    sourceChanged ||
    Math.abs(zoom - (crop?.zoom ?? MIN_ZOOM)) > 0.001 ||
    Math.abs(offset.x - initialOffset.x) > 0.5 ||
    Math.abs(offset.y - initialOffset.y) > 0.5;
  const isColorChanged =
    color !== (defaultColor?.color ?? DEFAULT_COLOR) ||
    colorOpacity !== (defaultColor?.opacity ?? 100) ||
    colorMode !== (defaultColor?.gradient ? 'gradient' : 'solid') ||
    (colorMode === 'gradient' &&
      !(
        sameStop(gradient.start, initialGradient.start) &&
        sameStop(gradient.end, initialGradient.end)
      ));
  const hasChanges = mode !== initialMode || (mode === 'image' ? isImageChanged : isColorChanged);

  const handleZoomPointer = (e: ReactPointerEvent<HTMLDivElement>) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    changeZoom(MIN_ZOOM + ratio * (MAX_ZOOM - MIN_ZOOM));
  };

  // Zooming out shrinks how far the picture may sit off-centre, so the offset is pulled
  // back in rather than left to show an empty edge, e.g. after reopening a saved crop.
  const changeZoom = (next: number) => {
    setZoom(next);
    const bounds = dragBounds(next);
    setOffset((current) => ({
      x: Math.min(bounds.x, Math.max(-bounds.x, current.x)),
      y: Math.min(bounds.y, Math.max(-bounds.y, current.y)),
    }));
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!source) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStart.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
    setHasDragged(true);
  };

  // The image is as big as the picture covering the square, so a drag brings its hidden
  // part into view instead of an empty edge.
  const coverSize = () => {
    if (!natural) return { width: PREVIEW_SIZE, height: PREVIEW_SIZE, objectFit: 'cover' as const };
    const scale = Math.max(PREVIEW_SIZE / natural.width, PREVIEW_SIZE / natural.height);
    return { width: natural.width * scale, height: natural.height * scale };
  };

  /** How far the picture may travel before its edge would show. */
  const dragBounds = (atZoom = zoom) => {
    if (!natural) return { x: 0, y: 0 };
    const fit = Math.max(PREVIEW_SIZE / natural.width, PREVIEW_SIZE / natural.height) * atZoom;
    return {
      x: Math.max(0, (natural.width * fit - PREVIEW_SIZE) / 2),
      y: Math.max(0, (natural.height * fit - PREVIEW_SIZE) / 2),
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const start = dragStart.current;
    if (!start) return;
    const bounds = dragBounds();
    const clamp = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value));
    setOffset({
      x: clamp(start.ox + (e.clientX - start.x), bounds.x),
      y: clamp(start.oy + (e.clientY - start.y), bounds.y),
    });
  };

  const endDrag = () => {
    dragStart.current = null;
  };

  const handleFile = async (file?: File) => {
    if (!file) return;
    if (!fileRule.isAccepted(file)) {
      toast.danger(fileRule.invalidMessage);
      return;
    }
    if (file.size > fileRule.maxSize(file)) {
      toast.danger(fileRule.sizeMessage);
      return;
    }
    if (!(await contentMatchesExtension(file))) {
      toast.danger(CONTENT_MISMATCH_MESSAGE);
      return;
    }

    dropObjectUrl();
    objectUrl.current = URL.createObjectURL(file);
    setSourceFile(file);
    setSourceChanged(true);
    setSourceMediaId(undefined);
    setSource(objectUrl.current);
    setOffset({ x: 0, y: 0 });
    setZoom(MIN_ZOOM);
    setNatural(null);
    // The dialog keeps focus inside, so a blur would hand it straight back to Upload, ring and all.
    previewRef.current?.focus({ preventScroll: true });
  };

  return (
    <>
      <Dialog.Root
        isOpen={isOpen}
        onOpenChange={(open) => !open && onClose()}
        width={548}
        modalClassName='rounded-3xl!'
      >
        <Dialog.Content aria-label='Change thumbnail'>
          <div
            className='contents'
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <div className='flex shrink-0 items-center gap-2.5 p-6'>
              <p className='min-w-0 flex-1 truncate t20-semibold text-(--content-neutral-strong)'>
                {name}&rsquo;s thumbnail
              </p>
              <button
                type='button'
                onClick={onClose}
                aria-label='Close'
                className='flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-(--content-neutral-strong) transition-colors hover:bg-(--background-neutral-light)'
              >
                <X size={16} />
              </button>
            </div>

            {/* Header and Save row stay put; only this middle part scrolls on a short window. */}
            <div className='flex min-h-0 flex-col gap-6 overflow-y-auto px-6 pb-7'>
              <div className='flex gap-4 rounded-2xl bg-(--background-common-canvas) p-4'>
                {(
                  [
                    { key: 'image', label: 'Image thumbnail', Art: ThumbImage },
                    { key: 'color', label: 'Color thumbnail', Art: ThumbColor },
                  ] as const
                ).map(({ key, label, Art }) => (
                  <button
                    key={key}
                    type='button'
                    onClick={() => setMode(key)}
                    aria-pressed={mode === key}
                    className={classNames(
                      'flex h-14 flex-1 items-center justify-between overflow-hidden rounded-xl border px-4 t12-medium text-(--content-neutral-strong) transition-colors',
                      mode !== key
                        ? 'border-(--border-neutral-light) bg-(--background-common-surface)'
                        : key === 'image'
                          ? 'border-(--border-primary-default) bg-(--background-primary-subtle)'
                          : 'border-(--content-info-default) bg-(--background-info-subtle)',
                    )}
                  >
                    {label}
                    <Art className='-mr-4 h-14 w-21 shrink-0' />
                  </button>
                ))}
              </div>

              {mode === 'image' ? (
                <div className='flex flex-col items-center gap-4'>
                  <div
                    ref={previewRef}
                    tabIndex={-1}
                    className='relative size-60.5 cursor-grab overflow-hidden rounded-2xl border border-(--border-primary-default) bg-(--background-common-canvas) outline-none active:cursor-grabbing'
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    style={{ background: imageBackdrop }}
                  >
                    {source && !isFontUrl(source) && (
                      // A plain <img>: it is panned and scaled by transform, which
                      // next/image's own wrapper would fight over.
                      // biome-ignore lint/performance/noImgElement: user-supplied crop surface
                      <img
                        src={source}
                        alt=''
                        draggable={false}
                        onLoad={(e) =>
                          setNatural({
                            width: e.currentTarget.naturalWidth,
                            height: e.currentTarget.naturalHeight,
                          })
                        }
                        className='absolute top-1/2 left-1/2 max-w-none select-none'
                        style={{
                          ...coverSize(),
                          transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
                        }}
                      />
                    )}

                    {source && !hasDragged && (
                      <span
                        className='pointer-events-none absolute top-2 right-2 left-2 flex h-9 items-center gap-2.5 rounded-[10px] border border-(--border-neutral-light) bg-black/20 px-3 t12-semibold text-(--content-others-inverse)' // design-allow-arbitrary: bo goc 10 va nen den 20% theo Figma
                      >
                        <Move size={16} />
                        Drag to reposition the image
                      </span>
                    )}
                  </div>

                  <div className='flex h-8 w-60.5 items-center'>
                    <div
                      ref={trackRef}
                      className='relative h-1 w-full cursor-pointer rounded-full bg-(--background-neutral-light)'
                      onPointerDown={handleZoomPointer}
                      onPointerMove={(e) => e.buttons === 1 && handleZoomPointer(e)}
                    >
                      <span
                        className='pointer-events-none absolute inset-y-0 left-0 rounded-full bg-(--content-primary-default)'
                        style={{ width: `${zoomPercent}%` }}
                      />
                      <span
                        className='-translate-y-1/2 pointer-events-none absolute top-1/2 size-4 rounded-full border-2 border-(--content-primary-default) bg-(--background-common-surface)'
                        style={{ left: `calc(${zoomPercent}% - 8px)` }}
                      />
                      <input
                        type='range'
                        min={MIN_ZOOM}
                        max={MAX_ZOOM}
                        step={0.01}
                        value={zoom}
                        onChange={(e) => changeZoom(Number(e.target.value))}
                        aria-label='Zoom'
                        className='absolute inset-0 h-full w-full cursor-pointer opacity-0'
                      />
                    </div>
                  </div>

                  <div className='flex items-center gap-2'>
                    <input
                      ref={fileInputRef}
                      type='file'
                      accept={fileRule.accept}
                      hidden
                      onChange={(e) => void handleFile(e.target.files?.[0])}
                    />
                    <Button
                      variant='outline'
                      color='neutral'
                      size='medium'
                      icon='left'
                      iconElement={<Upload size={20} />}
                      onPress={() => fileInputRef.current?.click()}
                    >
                      Upload
                    </Button>
                    {picker && (
                      <Button
                        variant='outline'
                        color='neutral'
                        size='medium'
                        onPress={() => setIsPickerOpen(true)}
                      >
                        Choose {picker.noun}
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <div className='flex gap-4'>
                  <div
                    className='-outline-offset-1 size-60.5 shrink-0 rounded-2xl outline outline-(--border-primary-default)'
                    style={{
                      background: `${
                        colorMode === 'gradient'
                          ? `linear-gradient(to bottom right, ${withAlpha(
                              gradient.start.color,
                              gradient.start.opacity,
                            )}, ${withAlpha(gradient.end.color, gradient.end.opacity)})`
                          : `linear-gradient(${withAlpha(color, colorOpacity)}, ${withAlpha(color, colorOpacity)})`
                      }, ${checkerboard(PREVIEW_CHECKER)}`,
                    }}
                  />
                  <ColorPickerModal
                    embedded
                    embeddedClassName='flex min-h-70 w-60.5 flex-col gap-4 rounded-2xl border border-(--border-neutral-medium) bg-(--background-common-surface) p-3'
                    color={color}
                    opacity={colorOpacity}
                    initialMode={colorMode}
                    gradientStart={gradient.start}
                    gradientEnd={gradient.end}
                    onColorChange={setColor}
                    onOpacityChange={setColorOpacity}
                    onModeChange={setColorMode}
                    onGradientChange={setGradient}
                    onClose={() => {}}
                  />
                </div>
              )}
            </div>

            <div className='flex shrink-0 justify-end border-(--border-neutral-light) border-t px-6 py-4'>
              <Button
                variant='fill'
                color='primary'
                size='medium'
                isDisabled={
                  !onSave || isSaving || isRendering || !hasChanges || (mode === 'image' && !source)
                }
                className='w-30!'
                onPress={async () => {
                  if (!onSave) return;
                  const value = {
                    mode,
                    imageUrl: source,
                    color,
                    colorOpacity,
                    gradient: colorMode === 'gradient' ? gradient : undefined,
                    offset,
                    zoom,
                  };

                  setIsRendering(true);
                  try {
                    const file = await thumbnailToFile(
                      value,
                      name,
                      PREVIEW_SIZE,
                      sourceFile,
                      natural ?? undefined,
                    );
                    onSave({ ...value, file, sourceFile, sourceMediaId });
                  } catch (error) {
                    toast.danger(
                      error instanceof Error ? error.message : 'Could not read the picked image',
                    );
                  } finally {
                    setIsRendering(false);
                  }
                }}
              >
                {isSaving || isRendering ? 'Saving...' : 'Save'}
              </Button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Root>

      {/* Owned here so every screen offering "Change thumbnail" gets a working picker.
          Mounted only while open, so a grid of cards does not set up its queries. */}
      {isPickerOpen && picker && (
        <ChooseItemModal
          isOpen
          noun={picker.noun}
          items={picker.items}
          source={picker.source}
          collectionName={picker.collectionName}
          onClose={() => setIsPickerOpen(false)}
          onSelect={async (item) => {
            setIsPickerOpen(false);
            const picked = isFontUrl(item.imageUrl)
              ? await fontSampleImage(item.imageUrl)
              : item.imageUrl;
            if (!picked) return;
            dropObjectUrl();
            setSource(picked);
            setSourceFile(undefined);
            setSourceChanged(true);
            // A font's picture is its drawn sample, not the font file, so it gets uploaded.
            setSourceMediaId(isFontUrl(item.imageUrl) ? undefined : item.mediaId);
            setNatural(null);
            setOffset({ x: 0, y: 0 });
            setZoom(MIN_ZOOM);
            setHasDragged(false);
          }}
        />
      )}
    </>
  );
}
