'use client';

import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { ColorSwatchGrid } from '@/components/artwork/editor/panels/presets/color/ColorSwatch';
import {
  PanelBackHeader,
  PanelTabsHeader,
} from '@/components/artwork/editor/panels/shared/PanelTabsHeader';
import type { ArtworkTextColorMode } from '@makeit-pod/core/artwork/engines/text/types';
import type { ArtworkColor } from '@makeit-pod/core/artwork/model/layer.base';
import type { GradientStop } from '@makeit-pod/core/shared/color/gradientStop';
import { useRecentColors } from '@/hooks/editor/useRecentColors';
import { CompactSwatchGrid, hexSwatches, type ViewAllKind } from './colorPickerShared';
import TextColorCustomTab from './TextColorCustomTab';
import TextColorLibrariesTab from './TextColorLibrariesTab';
import { TONAL_PALETTE_COLORS } from './tonalPalettes';

type PickerTab = 'custom' | 'libraries';

const TABS: Array<{ id: PickerTab; label: string }> = [
  { id: 'custom', label: 'Custom' },
  { id: 'libraries', label: 'Libraries' },
];

const DRAG_THROTTLE_MS = 80;
const DRAG_SETTLE_MS = 300;

const UNUSED_GRADIENT = {
  start: { color: '#000000', opacity: 100 },
  end: { color: '#000000', opacity: 100 },
};
const noop = () => {};

export interface TextColorPickerSectionProps {
  onClose: () => void;
  color: ArtworkColor;
  colorMode?: ArtworkTextColorMode;
  gradient?: { start: GradientStop; end: GradientStop };
  mixed?: boolean;
  onSelectSolid: (color: ArtworkColor) => void;
  onModeChange?: (mode: ArtworkTextColorMode) => void;
  onGradientChange?: (gradient: { start: GradientStop; end: GradientStop }) => void;
  title?: string;
  /** With a title: offer Solid / Gradient too, not solid only. */
  allowGradient?: boolean;
  headerClassName?: string;
  className?: string;
  style?: React.CSSProperties;
}

export default function TextColorPickerSection({
  onClose,
  color,
  colorMode = 'solid',
  gradient = UNUSED_GRADIENT,
  mixed = false,
  onSelectSolid,
  onModeChange = noop,
  onGradientChange = noop,
  title,
  allowGradient = false,
  headerClassName,
  className,
  style,
}: TextColorPickerSectionProps): React.ReactElement {
  const [tab, setTab] = useState<PickerTab>('custom');
  const [viewAll, setViewAll] = useState<ViewAllKind | null>(null);
  const { colors: recentColors, addColor } = useRecentColors();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRef = useRef<ArtworkColor | null>(null);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    },
    [],
  );

  const selected =
    mixed || ((!title || allowGradient) && colorMode === 'gradient') ? undefined : color;

  const pick = (next: ArtworkColor) => {
    onSelectSolid(next);
    addColor(next.hex);
  };

  const drag = (next: ArtworkColor) => {
    pendingRef.current = next;
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    settleTimerRef.current = setTimeout(() => {
      settleTimerRef.current = null;
      addColor(next.hex);
    }, DRAG_SETTLE_MS);
    if (timerRef.current) return;
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      const pending = pendingRef.current;
      pendingRef.current = null;
      if (pending) onSelectSolid(pending);
    }, DRAG_THROTTLE_MS);
  };

  const close = () => {
    setViewAll(null);
    onClose();
  };

  return (
    <section
      aria-label='Choose color'
      style={style}
      className={['flex flex-col overflow-hidden', className].filter(Boolean).join(' ')}
    >
      {viewAll ? (
        <>
          <PanelBackHeader
            title={viewAll === 'recent' ? 'Recently used' : 'Solid colors'}
            onBack={() => setViewAll(null)}
            onClose={close}
            closeLabel='Close color picker'
            className={headerClassName}
          />
          <div className='min-h-0 flex-1 overflow-y-auto'>
            {viewAll === 'recent' ? (
              <ColorSwatchGrid className='px-4 py-5'>
                {hexSwatches(
                  recentColors.map((hex) => ({ hex })),
                  selected,
                  pick,
                )}
              </ColorSwatchGrid>
            ) : (
              <CompactSwatchGrid colors={TONAL_PALETTE_COLORS} selected={selected} onPick={pick} />
            )}
          </div>
        </>
      ) : title ? (
        <>
          <PanelBackHeader
            title={title}
            onClose={close}
            closeLabel='Close color picker'
            className={headerClassName}
          />
          <TextColorCustomTab
            solidOnly={!allowGradient}
            color={color}
            colorMode={allowGradient ? colorMode : 'solid'}
            gradient={gradient}
            selected={selected}
            recentColors={recentColors}
            onPickSolid={pick}
            onDragSolid={drag}
            onModeChange={onModeChange}
            onGradientChange={onGradientChange}
            onViewAll={setViewAll}
          />
        </>
      ) : (
        <>
          <PanelTabsHeader
            tabs={TABS}
            value={tab}
            onChange={setTab}
            onClose={close}
            ariaLabel='Color source'
            closeLabel='Close color picker'
          />
          {tab === 'custom' ? (
            <TextColorCustomTab
              color={color}
              colorMode={colorMode}
              gradient={gradient}
              selected={selected}
              recentColors={recentColors}
              onPickSolid={pick}
              onDragSolid={drag}
              onModeChange={onModeChange}
              onGradientChange={onGradientChange}
              onViewAll={setViewAll}
            />
          ) : (
            <TextColorLibrariesTab selected={selected} onChoose={pick} />
          )}
        </>
      )}
    </section>
  );
}
