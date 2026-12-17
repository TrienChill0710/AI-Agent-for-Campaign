import type React from 'react';
import Button from '@/components/system/Button/Button';
import Slider from '@/components/system/Slider/Slider';
import { useArtworkTextPropertyActions } from '@/hooks/artwork/editor/useArtworkTextPropertyActions';
import type {
  ArtworkTextWaveWarpPayload,
  WaveTextPreset,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import {
  DEFAULT_WAVE_TEXT_CURVE,
  DEFAULT_WAVE_TEXT_PRESET,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/wavePresets';
import { isWaveDefault } from '@makeit-pod/core/artwork/layers/text/warp/engine/wave/waveMath';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import {
  ARCH_DEFAULT_AMOUNT,
  ARCH_MIN_AMOUNT,
  isArchAmountDefault,
  writeWavePayload,
} from '@/hooks/artwork/editor/warpText/archTransform';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import { WAVE_PRESET_ICONS } from './wavePresetIcons';
import EffectPresetButton from './EffectPresetButton';

const PRESETS: Array<{ id: WaveTextPreset; label: string }> = [
  { id: 'angle', label: 'Angle' },
  { id: 'arch', label: 'Arch' },
  { id: 'flag', label: 'Flag' },
  { id: 'wave', label: 'Wave' },
];

export default function WaveEffectSection(): React.ReactElement {
  const { selectedTextLayer, targetLayers, layoutOf, selectedLayoutId } =
    useArtworkTextPropertyActions();

  if (!selectedTextLayer || selectedTextLayer.warp.type !== 'wave') {
    return <PanelSection title='Effect' />;
  }

  const payload = selectedTextLayer.warp.payload as ArtworkTextWaveWarpPayload;

  const applyWavePayload = (
    build: (prev: ArtworkTextWaveWarpPayload | null, isWave: boolean) => ArtworkTextWaveWarpPayload,
  ) => {
    for (const layer of targetLayers) {
      const layoutId = layoutOf.get(layer.id) ?? selectedLayoutId;
      if (!layoutId) continue;
      const isWave = layer.warp.type === 'wave';
      const prev = isWave ? (layer.warp.payload as ArtworkTextWaveWarpPayload) : null;
      writeWavePayload({ layoutId, layer }, build(prev, isWave));
    }
    useArtworkEditorStore.getState().commitCanvas();
  };

  // Changing preset overwrites any custom Bezier edits and exits Adjust Handle Mode
  // (US-07C EC-18/EC-20). Keeps the current Curve %.
  const selectPreset = (preset: WaveTextPreset) => {
    if (preset === payload.preset && !payload.customKnots && payload.mode !== 'transform') return;
    applyWavePayload(() => ({
      preset,
      curve: preset === 'arch' ? ARCH_DEFAULT_AMOUNT : Math.max(0, payload.curve),
      mode: 'normal',
      customKnots: undefined,
    }));
  };

  // Curve slider scales the active baseline amplitude in real time (EC-19). One drag
  // (mousedown→mouseup) = one undo action (EC-22): live updates skip the commit;
  // onChangeEnd commits once.
  const onCurveChange = (value: number | number[]) => {
    const curve = Array.isArray(value) ? value[0] : value;
    applyWavePayload((prev, isWave) => ({
      ...(isWave && prev ? prev : { preset: payload.preset, mode: 'normal' }),
      curve,
    }));
  };
  const onCurveCommit = () => {
    useArtworkEditorStore.getState().commitCanvas();
  };

  // Reset → Angle + Curve 100, clears custom Bezier, exits Adjust Handle Mode (AC4).
  // heightScale is re-derived (fit) so the wave keeps filling the box — switching
  // back to the default preset equals a fresh insert of it.
  const handleReset = () => {
    const isArch = payload.preset === 'arch';
    applyWavePayload(() => ({
      preset: isArch ? 'arch' : DEFAULT_WAVE_TEXT_PRESET,
      curve: isArch ? ARCH_DEFAULT_AMOUNT : DEFAULT_WAVE_TEXT_CURVE,
      mode: 'normal',
      customKnots: undefined,
    }));
  };

  return (
    <PanelSection title='Effect'>
      <div className='grid grid-cols-4 gap-2'>
        {PRESETS.map((preset) => {
          const selected = payload.preset === preset.id;
          return (
            <EffectPresetButton
              key={preset.id}
              variant='fill'
              selected={selected}
              ariaLabel={preset.label}
              onClick={() => selectPreset(preset.id)}
            >
              <svg
                viewBox='0 0 20 20'
                fill='none'
                aria-hidden='true'
                className={`h-full w-full ${
                  selected ? 'text-(--content-brand-strong)' : 'text-(--content-neutral-medium)'
                }`}
              >
                {(WAVE_PRESET_ICONS[preset.id] ?? []).map((d) => (
                  <path key={d} d={d} fill='currentColor' />
                ))}
              </svg>
            </EffectPresetButton>
          );
        })}
      </div>

      <Slider
        className='w-full!'
        label='Curve'
        unit='%'
        minValue={payload.preset === 'arch' ? ARCH_MIN_AMOUNT : 0}
        maxValue={100}
        value={payload.curve}
        onChange={onCurveChange}
        onChangeEnd={onCurveCommit}
      />

      <Button
        variant='outline'
        color='neutral'
        size='medium'
        onPress={handleReset}
        isDisabled={
          payload.preset === 'arch' ? isArchAmountDefault(payload) : isWaveDefault(payload)
        }
        className='w-full'
      >
        Reset
      </Button>
    </PanelSection>
  );
}
