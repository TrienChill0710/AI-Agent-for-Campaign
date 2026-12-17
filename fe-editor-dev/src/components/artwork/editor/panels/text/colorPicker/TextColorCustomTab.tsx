'use client';

import { History, SwatchBook } from 'lucide-react';
import type React from 'react';
import { ColorSwatchGrid } from '@/components/artwork/editor/panels/presets/color/ColorSwatch';
import CustomColorPicker from '@/components/artwork/editor/panels/presets/color/CustomColorPicker';
import { DEFAULT_SOLID_COLORS } from '@/components/artwork/editor/panels/presets/color/solidColors';
import { ColorPickerModal } from '@/components/editor/panels/ColorPickerModal';
import SegmentedTab from '@/components/system/SegmentedTab/SegmentedTab';
import type { ArtworkTextColorMode } from '@makeit-pod/core/artwork/engines/text/types';
import type { ArtworkColor } from '@makeit-pod/core/artwork/model/layer.base';
import type { GradientStop } from '@makeit-pod/core/shared/color/gradientStop';
import { hexSwatches, type ViewAllKind } from './colorPickerShared';

const SHOWN_RECENT = 24;

const MODE_TABS = [
  { id: 'solid', label: 'Solid' },
  { id: 'gradient', label: 'Gradient' },
];

interface TextColorCustomTabProps {
  color: ArtworkColor;
  colorMode: ArtworkTextColorMode;
  gradient: { start: GradientStop; end: GradientStop };
  selected: ArtworkColor | undefined;
  recentColors: string[];
  onPickSolid: (color: ArtworkColor) => void;
  onDragSolid: (color: ArtworkColor) => void;
  onModeChange: (mode: ArtworkTextColorMode) => void;
  onGradientChange: (gradient: { start: GradientStop; end: GradientStop }) => void;
  onViewAll: (kind: ViewAllKind) => void;
  solidOnly?: boolean;
}

function GroupHeader({
  icon,
  title,
  onViewAll,
}: {
  icon: React.ReactNode;
  title: string;
  onViewAll: () => void;
}): React.ReactElement {
  return (
    <div className='flex h-5 items-center gap-2'>
      <span className='flex size-4 shrink-0 items-center justify-center text-(--content-neutral-strong)'>
        {icon}
      </span>
      <span className='t12-semibold min-w-0 flex-1 truncate text-(--content-neutral-strong)'>
        {title}
      </span>
      <button
        type='button'
        onClick={onViewAll}
        className='t12-medium cursor-pointer rounded-xl p-0.5 text-(--content-neutral-medium) outline-none hover:text-(--content-neutral-strong)'
      >
        View all
      </button>
    </div>
  );
}

export default function TextColorCustomTab({
  color,
  colorMode,
  gradient,
  selected,
  recentColors,
  onPickSolid,
  onDragSolid,
  onModeChange,
  onGradientChange,
  onViewAll,
  solidOnly = false,
}: TextColorCustomTabProps): React.ReactElement {
  const isGradient = !solidOnly && colorMode === 'gradient';

  return (
    <div className='min-h-0 flex-1 overflow-y-auto'>
      {solidOnly ? null : (
        <div className='px-4 pt-5'>
          <SegmentedTab
            aria-label='Fill mode'
            size='small'
            fullWidth
            items={MODE_TABS}
            selectedKey={isGradient ? 'gradient' : 'solid'}
            onSelectionChange={(key) => onModeChange(key as ArtworkTextColorMode)}
          />
        </div>
      )}

      {isGradient ? (
        <ColorPickerModal
          key='gradient'
          embedded
          hideModeTabs
          initialMode='gradient'
          color={color.hex}
          opacity={color.alpha ?? 100}
          gradientStart={gradient.start}
          gradientEnd={gradient.end}
          embeddedClassName='flex flex-col gap-4 px-4 py-5'
          onColorChange={() => {}}
          onOpacityChange={() => {}}
          onGradientChange={onGradientChange}
          onClose={() => {}}
        />
      ) : (
        <>
          <div className='border-b border-(--border-neutral-light) px-4 py-5'>
            <CustomColorPicker
              color={color}
              onChange={(next) => {
                onDragSolid(next);
              }}
            />
          </div>

          {recentColors.length > 0 ? (
            <div className='flex flex-col gap-4 border-b border-(--border-neutral-light) px-4 py-5'>
              <GroupHeader
                icon={<History size={16} />}
                title='Recently used'
                onViewAll={() => onViewAll('recent')}
              />
              <ColorSwatchGrid>
                {hexSwatches(
                  recentColors.slice(0, SHOWN_RECENT).map((hex) => ({ hex })),
                  selected,
                  onPickSolid,
                )}
              </ColorSwatchGrid>
            </div>
          ) : null}

          <div className='flex flex-col gap-4 px-4 py-5'>
            <GroupHeader
              icon={<SwatchBook size={16} />}
              title='Solid colors'
              onViewAll={() => onViewAll('solid')}
            />
            <ColorSwatchGrid>
              {hexSwatches(DEFAULT_SOLID_COLORS, selected, onPickSolid)}
            </ColorSwatchGrid>
          </div>
        </>
      )}
    </div>
  );
}
