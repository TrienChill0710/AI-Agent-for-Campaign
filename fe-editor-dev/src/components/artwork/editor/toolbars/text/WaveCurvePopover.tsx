'use client';

import { RotateCcw } from 'lucide-react';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkTextWaveWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import { LabeledNumberInput } from '@/components/common/LabeledNumberInput';
import IconButton from '@/components/system/IconButton/IconButton';
import Slider from '@/components/system/Slider/Slider';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import ToolbarSurface from '@/components/artwork/editor/toolbars/shared/ToolbarSurface';
import {
  ARCH_MIN_AMOUNT,
  commitArchAmount,
  isArchAmountDefault,
  resetTransform,
  setArchAmount,
} from '@/hooks/artwork/editor/warpText/archTransform';

const releaseFocus = () => {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
};

const CURVE_LABELS: Record<ArtworkTextWaveWarpPayload['preset'], string> = {
  angle: 'Angle curve',
  arch: 'Arch curve',
  flag: 'Flag curve',
  rise: 'Rise curve',
  wave: 'Wave curve',
};

export default function WaveCurvePopover({
  layoutId,
  layer,
  payload,
}: {
  layoutId: string;
  layer: ArtworkTextLayer;
  payload: ArtworkTextWaveWarpPayload;
}): React.ReactElement {
  const isDragging = useRef(false);
  useEffect(
    () => () => {
      if (isDragging.current) commitArchAmount();
    },
    [],
  );
  const [localCurve, setLocalCurve] = useState(payload.curve);
  if (!isDragging.current && localCurve !== payload.curve) {
    setLocalCurve(payload.curve);
  }

  const label = CURVE_LABELS[payload.preset] ?? 'Curve';
  const target = { layoutId, layer };
  const minAmount = ARCH_MIN_AMOUNT;

  return (
    <ToolbarSurface
      className='pointer-events-auto flex items-center gap-2 py-3 pr-2 pl-4'
      onPointerDown={(event) => event.stopPropagation()}
    >
      <Slider
        aria-label={label}
        minValue={minAmount}
        maxValue={100}
        value={localCurve}
        onChange={(value) => {
          const curve = Array.isArray(value) ? value[0] : value;
          isDragging.current = true;
          setLocalCurve(curve);
          setArchAmount(target, curve, { commit: false });
        }}
        onChangeEnd={() => {
          isDragging.current = false;
          commitArchAmount();
          releaseFocus();
        }}
        showOutput={false}
        className='w-45! flex-none'
      />
      <LabeledNumberInput
        aria-label={`${label} value`}
        value={localCurve}
        onChange={(curve) => setArchAmount(target, curve, { commit: true })}
        min={minAmount}
        max={100}
        allowNegative={minAmount < 0}
        integerOnly
        suffix='%'
        commitOnBlur
        className='w-16! flex-none! px-2!'
      />
      <Tooltip content='Reset'>
        <IconButton
          size='24'
          aria-label={`Reset ${label.toLowerCase()}`}
          icon={<RotateCcw size={16} className='text-(--content-neutral-medium)' />}
          isDisabled={isArchAmountDefault(payload)}
          onPress={() => {
            resetTransform(target);
            releaseFocus();
          }}
        />
      </Tooltip>
    </ToolbarSurface>
  );
}
