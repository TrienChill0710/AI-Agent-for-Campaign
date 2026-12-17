'use client';

import type Konva from 'konva';
import NextImage from 'next/image';
import type { ReactNode } from 'react';
import { parseDate } from '@internationalized/date';
import type { DateValue } from 'react-aria-components';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Group, Image as KonvaImage, Layer, Rect, Stage, Transformer } from 'react-konva';
import Button from '@/components/system/Button/Button';
import DatePicker from '@/components/system/DatePicker/DatePicker';
import Dialog from '@/components/system/Dialog/Dialog';
import Select, { SelectItem } from '@/components/system/Select/Select';

type PhaseSource = 'date' | 'manual';

interface MoonStyle {
  lit: string;
  shadow: string;
  surface: string;
  glow: string;
}

interface MoonImageLibrary {
  id: string;
  name: string;
  style: MoonStyle;
}

interface TransformState {
  x: number;
  y: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
}

const DEFAULT_MOON_STYLE: MoonStyle = {
  lit: '#f7f8f9',
  shadow: '#111827',
  surface: '#cfd4dc',
  glow: 'rgba(255,255,255,0.32)',
};

const FAKE_MOON_LIBRARIES: MoonImageLibrary[] = [
  {
    id: 'moon-lib-002',
    name: 'Warm Gold Moon Set',
    style: {
      lit: '#f8d98a',
      shadow: '#2d1d0d',
      surface: '#b7791f',
      glow: 'rgba(248,217,138,0.28)',
    },
  },
  {
    id: 'moon-lib-003',
    name: 'Ink Cutout Moon Set',
    style: {
      lit: '#18181b',
      shadow: '#f4f4f5',
      surface: '#52525b',
      glow: 'rgba(24,24,27,0.16)',
    },
  },
];

const PHASE_NAMES = [
  'New Moon',
  'Waxing Crescent',
  'First Quarter',
  'Waxing Gibbous',
  'Full Moon',
  'Waning Gibbous',
  'Last Quarter',
  'Waning Crescent',
];

const DEFAULT_MOON_IMAGE_URLS = [
  '/images/moonphase/1.png',
  '/images/moonphase/2.png',
  '/images/moonphase/3.png',
  '/images/moonphase/4.png',
  '/images/moonphase/5.png',
  '/images/moonphase/6.png',
  '/images/moonphase/7.png',
  '/images/moonphase/8.png',
];

const STAGE_WIDTH = 940;
const STAGE_HEIGHT = 720;
const MOON_SIZE = 300;
const SYNODIC_MONTH_DAYS = 29.530588853;
const REFERENCE_NEW_MOON_UTC = Date.UTC(2000, 0, 6, 0, 0, 0);

export function MoonPhaseDemo() {
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const moonGroupRef = useRef<Konva.Group>(null);
  const transformerRef = useRef<Konva.Transformer>(null);
  const [canvasScale, setCanvasScale] = useState(1);
  const [selectedDate, setSelectedDate] = useState(getCurrentDateString);
  const [phaseSource, setPhaseSource] = useState<PhaseSource>('date');
  const [manualPhaseIndex, setManualPhaseIndex] = useState(0);
  const [selectedLibrary, setSelectedLibrary] = useState<MoonImageLibrary | null>(null);
  const [isLibraryModalOpen, setIsLibraryModalOpen] = useState(false);
  const [transform, setTransform] = useState<TransformState>({
    x: STAGE_WIDTH / 2 - MOON_SIZE / 2,
    y: 142,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
  });

  const moonPhaseIndex = useMemo(() => getMoonPhaseIndex(selectedDate), [selectedDate]);
  const displayedPhaseIndex = useMemo(
    () => (phaseSource === 'date' ? moonPhaseIndex : manualPhaseIndex),
    [manualPhaseIndex, moonPhaseIndex, phaseSource],
  );
  const moonImage = useMoonImage(displayedPhaseIndex, selectedLibrary);

  useEffect(() => {
    const element = stageContainerRef.current;
    if (!element) return;

    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      const height = entry.contentRect.height;
      const nextScale = Math.min(width / STAGE_WIDTH, height / STAGE_HEIGHT, 1);
      setCanvasScale(nextScale > 0 ? nextScale : 1);
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const transformer = transformerRef.current;
    const node = moonGroupRef.current;
    if (!transformer || !node) return;

    transformer.nodes([node]);
    transformer.getLayer()?.batchDraw();
  }, []);

  useEffect(() => {
    transformerRef.current?.forceUpdate();
    transformerRef.current?.getLayer()?.batchDraw();
  }, []);

  const updateTransformFromNode = useCallback((node: Konva.Group) => {
    const signX = node.scaleX() < 0 ? -1 : 1;
    const signY = node.scaleY() < 0 ? -1 : 1;

    setTransform({
      x: node.x(),
      y: node.y(),
      rotation: node.rotation(),
      scaleX: Math.max(0.25, Math.abs(node.scaleX())) * signX,
      scaleY: Math.max(0.25, Math.abs(node.scaleY())) * signY,
    });
  }, []);

  return (
    <div className='fixed inset-0 flex overflow-hidden bg-(--background-common-canvas) text-(--content-neutral-strong)'>
      <aside className='min-h-0 w-[390px] shrink-0 overflow-y-auto border-r border-(--border-neutral-light) bg-(--background-common-surface)'>
        <div className='flex items-center justify-between border-b border-(--border-neutral-light) px-6 py-5'>
          <div>
            <p className='text-[11px] font-semibold uppercase tracking-[0.18em] text-(--content-primary-default)'>
              Moon Phase Demo
            </p>
          </div>
        </div>

        <div className='space-y-4 p-5'>
          <Panel title='Moon image library'>
            <Select
              label='Preview by'
              selectedKey={phaseSource}
              onSelectionChange={(key) => setPhaseSource(String(key) as PhaseSource)}
              placeholder='Choose preview source'
              className='w-full!'
            >
              <SelectItem id='date'>Date picker</SelectItem>
              <SelectItem id='manual'>Manual image option</SelectItem>
            </Select>
            {phaseSource === 'manual' ? (
              <Select
                label='Moon image option'
                selectedKey={String(manualPhaseIndex)}
                onSelectionChange={(key) => setManualPhaseIndex(Number(key))}
                placeholder='Choose moon phase'
                className='w-full!'
              >
                {PHASE_NAMES.map((phaseName, index) => (
                  <SelectItem id={String(index)} key={phaseName}>
                    {phaseName}
                  </SelectItem>
                ))}
              </Select>
            ) : (
              <DatePicker
                label='Date'
                value={parseDate(selectedDate) as unknown as DateValue}
                onChange={(value) => {
                  if (value) {
                    setSelectedDate(value.toString());
                  }
                }}
                className='w-full!'
              />
            )}

            <div className='w-full rounded-xl border border-(--border-neutral-light) bg-(--background-neutral-light)/50 p-3'>
              <p className='text-xs font-semibold uppercase text-(--content-neutral-medium)'>
                Selected library
              </p>
              <p className='mt-1 text-sm font-semibold text-(--content-neutral-strong)'>
                {selectedLibrary ? selectedLibrary.name : 'Default moon images'}
              </p>
              <p className='mt-1 text-xs text-(--content-neutral-medium)'>
                {selectedLibrary ? selectedLibrary.id : 'Built-in'}
              </p>
            </div>
            <Button
              variant='outline'
              color={selectedLibrary ? 'neutral' : 'primary'}
              size='medium'
              wrapperClassName='w-full'
              className='w-full'
              onClick={() => {
                if (selectedLibrary) {
                  setSelectedLibrary(null);
                  return;
                }

                setIsLibraryModalOpen(true);
              }}
            >
              {selectedLibrary ? 'Remove Library' : 'Pick Library'}
            </Button>
          </Panel>
        </div>
      </aside>

      <main className='flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden'>
        <div
          ref={stageContainerRef}
          className='flex min-h-0 flex-1 items-center justify-center p-6'
        >
          <div
            className='relative overflow-hidden rounded-[28px] border border-(--border-neutral-light) bg-white shadow-[0_24px_80px_rgba(24,24,27,0.08)]'
            style={{
              width: STAGE_WIDTH * canvasScale,
              height: STAGE_HEIGHT * canvasScale,
            }}
          >
            <Stage
              width={STAGE_WIDTH}
              height={STAGE_HEIGHT}
              scaleX={canvasScale}
              scaleY={canvasScale}
            >
              <Layer>
                <Rect width={STAGE_WIDTH} height={STAGE_HEIGHT} fill='#ffffff' />
                <Group
                  ref={moonGroupRef}
                  x={transform.x}
                  y={transform.y}
                  rotation={transform.rotation}
                  scaleX={transform.scaleX}
                  scaleY={transform.scaleY}
                  draggable
                  onDragEnd={(event) => updateTransformFromNode(event.target as Konva.Group)}
                  onTransformEnd={(event) => updateTransformFromNode(event.target as Konva.Group)}
                >
                  <KonvaImage image={moonImage} width={MOON_SIZE} height={MOON_SIZE} />
                </Group>
                <Transformer
                  ref={transformerRef}
                  rotateEnabled
                  flipEnabled
                  keepRatio
                  centeredScaling
                  borderStroke='#eb2f96'
                  borderStrokeWidth={1.5}
                  anchorStroke='#eb2f96'
                  anchorFill='#ffffff'
                  anchorSize={9}
                />
              </Layer>
            </Stage>
          </div>
        </div>
      </main>

      <LibraryPickerModal
        isOpen={isLibraryModalOpen}
        libraries={FAKE_MOON_LIBRARIES}
        onClose={() => setIsLibraryModalOpen(false)}
        onApply={(library) => {
          setSelectedLibrary(library);
          setIsLibraryModalOpen(false);
        }}
      />
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className='space-y-3 rounded-[16px] border border-(--border-neutral-light) bg-white p-4'>
      <h3 className='text-xs font-semibold uppercase text-(--content-neutral-medium)'>{title}</h3>
      <div className='flex items-center gap-3 flex-wrap'>{children}</div>
    </section>
  );
}

function LibraryPickerModal({
  isOpen,
  libraries,
  onClose,
  onApply,
}: {
  isOpen: boolean;
  libraries: MoonImageLibrary[];
  onClose: () => void;
  onApply: (library: MoonImageLibrary) => void;
}) {
  const [pendingLibraryId, setPendingLibraryId] = useState<string | null>(null);
  const pendingLibrary = libraries.find((library) => library.id === pendingLibraryId);

  return (
    <Dialog.Root isOpen={isOpen} onOpenChange={(nextOpen) => !nextOpen && onClose()} width={760}>
      <Dialog.Content>
        <Dialog.Header title='Pick Library' onClose={onClose} />
        <Dialog.Body className='p-4!'>
          <p className='mb-4 text-sm text-(--content-neutral-medium)'>
            Choose an image library with 8 moon phase images in order.
          </p>
          <div className='space-y-3'>
            {libraries.map((library) => (
              <div
                key={library.id}
                onClick={() => setPendingLibraryId(library.id)}
                className={`w-full cursor-pointer rounded-[16px] border p-4 text-left transition ${
                  pendingLibraryId === library.id
                    ? 'border-(--border-primary-default) bg-(--background-primary-subtle)'
                    : 'border-(--border-neutral-light) bg-white hover:bg-(--background-neutral-light)'
                }`}
              >
                <div className='grid gap-3 md:grid-cols-[160px_1fr]'>
                  <div>
                    <p className='text-xs font-semibold uppercase text-(--content-neutral-medium)'>
                      Id
                    </p>
                    <p className='mt-1 text-sm font-semibold text-(--content-neutral-strong)'>
                      {library.id}
                    </p>
                    <p className='mt-3 text-xs font-semibold uppercase text-(--content-neutral-medium)'>
                      Name
                    </p>
                    <p className='mt-1 text-sm font-semibold text-(--content-neutral-strong)'>
                      {library.name}
                    </p>
                  </div>
                  <div className='grid grid-cols-4 gap-2'>
                    {PHASE_NAMES.map((phaseName, index) => (
                      <div
                        key={phaseName}
                        className='min-w-0 rounded-xl border border-(--border-neutral-light) bg-white p-2'
                      >
                        <NextImage
                          src={createMoonDataUrl({
                            phaseIndex: index,
                            style: library.style,
                            size: 96,
                          })}
                          alt={phaseName}
                          width={48}
                          height={48}
                          unoptimized
                          className='mx-auto h-12 w-12 rounded-full object-contain'
                        />
                        <p className='mt-1 truncate text-center t10-medium text-(--content-neutral-medium)'>
                          {phaseName}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Dialog.Body>
        <Dialog.Footer className='gap-3!'>
          <Button variant='outline' color='neutral' size='medium' onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant='fill'
            color='primary'
            size='medium'
            isDisabled={!pendingLibrary}
            onClick={() => {
              if (pendingLibrary) {
                onApply(pendingLibrary);
              }
            }}
          >
            Select
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
}

function useMoonImage(phaseIndex: number, selectedLibrary: MoonImageLibrary | null) {
  const [image, setImage] = useState<HTMLCanvasElement | HTMLImageElement>();

  useEffect(() => {
    let cancelled = false;

    if (selectedLibrary) {
      setImage(
        createMoonImage({
          phaseIndex,
          style: selectedLibrary.style,
        }),
      );
      return () => {
        cancelled = true;
      };
    }

    const imageElement = new Image();
    imageElement.crossOrigin = 'anonymous';
    imageElement.onload = () => {
      if (!cancelled) {
        setImage(imageElement);
      }
    };
    imageElement.onerror = () => {
      if (!cancelled) {
        setImage(
          createMoonImage({
            phaseIndex,
            style: DEFAULT_MOON_STYLE,
          }),
        );
      }
    };
    imageElement.src = DEFAULT_MOON_IMAGE_URLS[phaseIndex] ?? DEFAULT_MOON_IMAGE_URLS[0];

    return () => {
      cancelled = true;
    };
  }, [phaseIndex, selectedLibrary]);

  return image;
}

function getMoonPhaseIndex(dateValue: string) {
  const [year, month, day] = dateValue.split('-').map(Number);
  const dateUtc = Date.UTC(year, month - 1, day, 0, 0, 0);
  const elapsedDays = (dateUtc - REFERENCE_NEW_MOON_UTC) / 86_400_000;
  const age = positiveModulo(elapsedDays, SYNODIC_MONTH_DAYS);
  const lunarDay = Math.floor(age);

  if (lunarDay <= 1) return 0;
  if (lunarDay <= 7) return 1;
  if (lunarDay <= 9) return 2;
  if (lunarDay <= 14) return 3;
  if (lunarDay <= 16) return 4;
  if (lunarDay <= 21) return 5;
  if (lunarDay <= 23) return 6;
  return 7;
}

function createMoonImage({ phaseIndex, style }: { phaseIndex: number; style: MoonStyle }) {
  return createMoonCanvas({ phaseIndex, style, size: 512 });
}

function createMoonDataUrl({
  phaseIndex,
  style,
  size,
}: {
  phaseIndex: number;
  style: MoonStyle;
  size: number;
}) {
  return createMoonCanvas({ phaseIndex, style, size })?.toDataURL('image/png') ?? '';
}

function createMoonCanvas({
  phaseIndex,
  style,
  size,
}: {
  phaseIndex: number;
  style: MoonStyle;
  size: number;
}) {
  if (typeof document === 'undefined') return undefined;

  const canvas = document.createElement('canvas');
  const center = size / 2;
  const radius = size * 0.38;
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) return undefined;

  context.clearRect(0, 0, size, size);
  const glow = context.createRadialGradient(center, center, radius * 0.64, center, center, 238);
  glow.addColorStop(0, style.glow);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = glow;
  context.fillRect(0, 0, size, size);

  context.save();
  context.beginPath();
  context.arc(center, center, radius, 0, Math.PI * 2);
  context.clip();
  drawMoonPhaseShape(context, center, radius, phaseIndex, style);
  drawMoonTexture(context, center, radius, style);
  context.restore();

  context.beginPath();
  context.arc(center, center, radius, 0, Math.PI * 2);
  context.strokeStyle = 'rgba(255,255,255,0.38)';
  context.lineWidth = 3;
  context.stroke();

  return canvas;
}

function drawMoonPhaseShape(
  context: CanvasRenderingContext2D,
  center: number,
  radius: number,
  phaseIndex: number,
  style: MoonStyle,
) {
  context.fillStyle = style.shadow;
  context.fillRect(0, 0, center * 2, center * 2);

  if (phaseIndex === 0) return;

  if (phaseIndex === 4) {
    context.fillStyle = style.lit;
    context.fillRect(0, 0, center * 2, center * 2);
    return;
  }

  context.fillStyle = style.lit;
  if (phaseIndex === 2) {
    context.fillRect(center, center - radius, radius, radius * 2);
    return;
  }

  if (phaseIndex === 6) {
    context.fillRect(center - radius, center - radius, radius, radius * 2);
    return;
  }

  context.beginPath();
  context.arc(center, center, radius, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = style.shadow;
  context.beginPath();

  if (phaseIndex === 1) {
    context.ellipse(center - radius * 0.42, center, radius * 1.05, radius, 0, 0, Math.PI * 2);
  } else if (phaseIndex === 3) {
    context.ellipse(center - radius * 0.72, center, radius * 0.48, radius, 0, 0, Math.PI * 2);
  } else if (phaseIndex === 5) {
    context.ellipse(center + radius * 0.72, center, radius * 0.48, radius, 0, 0, Math.PI * 2);
  } else {
    context.ellipse(center + radius * 0.42, center, radius * 1.05, radius, 0, 0, Math.PI * 2);
  }

  context.fill();
}

function drawMoonTexture(
  context: CanvasRenderingContext2D,
  center: number,
  radius: number,
  style: MoonStyle,
) {
  const craters = [
    [center - 52, center - 60, 19],
    [center + 44, center - 38, 13],
    [center - 16, center + 34, 24],
    [center + 78, center + 54, 16],
    [center - 92, center + 78, 11],
  ];

  context.globalAlpha = 0.16;
  context.fillStyle = style.surface;
  for (const [x, y, r] of craters) {
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  const shade = context.createLinearGradient(center - radius, center, center + radius, center);
  shade.addColorStop(0, 'rgba(0,0,0,0.18)');
  shade.addColorStop(0.5, 'rgba(255,255,255,0.06)');
  shade.addColorStop(1, 'rgba(255,255,255,0.16)');
  context.globalAlpha = 1;
  context.fillStyle = shade;
  context.fillRect(center - radius, center - radius, radius * 2, radius * 2);
}

function positiveModulo(value: number, modulo: number) {
  return ((value % modulo) + modulo) % modulo;
}

function getCurrentDateString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
