'use client';

import Image, { type StaticImageData } from 'next/image';
import type React from 'react';
import { useCallback, useRef, useState } from 'react';
import shadowDropImage from '@/assets/images/artwork/shadow-drop.png';
import shadowEchoImage from '@/assets/images/artwork/shadow-echo.png';
import shadowGlowImage from '@/assets/images/artwork/shadow-glow.png';
import { SHADOW_STYLES } from '@/constants/artwork.constants';
import type { ShadowStyle } from '@/types/artwork.types';
import { PanelSection, SectionToggleButton } from '@/components/artwork/editor/panels/shared';
import TextColorPickerPanel from './colorPicker/TextColorPickerPanel';
import SliderStepperField from './SliderStepperField';
import {
  useArtworkTextActionTargets,
  useArtworkTextBroadcastAction,
  useSelectedArtworkTextSlice,
} from '@/hooks/artwork/editor/useSelectedArtworkTextSlice';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { useFrameBatchedTextEffectUpdate } from '@/hooks/artwork/editor/useFrameBatchedTextEffectUpdate';

const SHADOW_OPTIONS: Partial<Record<ShadowStyle, { label: string; image: StaticImageData }>> = {
  drop: { label: 'Drop', image: shadowDropImage },
  echo: { label: 'Echo', image: shadowEchoImage },
  glow: { label: 'Glow', image: shadowGlowImage },
};

const SHADOW_ENABLE_DEFAULTS = {
  color: '#000000',
  offset: 50,
  angle: 50,
  blur: 50,
} as const;

const toDirection = (angle: number) => {
  const direction = ((Math.round(angle) % 360) + 360) % 360;
  return direction === 0 && angle > 0 ? 360 : direction;
};

export default function ShadowSection(): React.ReactElement {
  const selectedTextLayer = useSelectedArtworkTextSlice((l) => ({ id: l.id, shadow: l.shadow }));
  const { ids: targetIds, warpTypesKey } = useArtworkTextActionTargets();
  const rawUpdateTextShadow = useArtworkEditorStore((s) => s.updateTextShadow);
  const broadcastTextAction = useArtworkTextBroadcastAction();
  const updateTextShadow = useCallback(
    (patch: Omit<Parameters<typeof rawUpdateTextShadow>[2], 'style'> & { style?: ShadowStyle }) =>
      broadcastTextAction(rawUpdateTextShadow, patch as Parameters<typeof rawUpdateTextShadow>[2]),
    [rawUpdateTextShadow, broadcastTextAction],
  );
  const isNormalText = warpTypesKey !== '' && warpTypesKey.split(',').every((t) => t === 'none');
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const colorAnchorRef = useRef<HTMLDivElement>(null);
  const { updateLive: updateLiveShadow, flush: flushLiveShadowUpdate } =
    useFrameBatchedTextEffectUpdate({
      enabled: isNormalText,
      layerIds: targetIds,
      kind: 'shadow',
      onUpdate: updateTextShadow,
    });

  if (!selectedTextLayer) {
    return <PanelSection title='Shadow' />;
  }

  const isExpanded = selectedTextLayer.shadow.enabled;
  const { color, opacity, offset, angle, blur, colorMode, gradient } = selectedTextLayer.shadow;
  const style = selectedTextLayer.shadow.style as ShadowStyle;
  const isEcho = style === 'echo';

  const field = (
    label: string,
    value: number,
    max: number,
    toPatch: (value: number) => Parameters<typeof updateTextShadow>[0],
  ) => (
    <SliderStepperField
      label={label}
      value={value}
      min={0}
      max={max}
      onLiveChange={(next) => updateLiveShadow(toPatch(next))}
      onLiveChangeEnd={flushLiveShadowUpdate}
      onChange={(next) => updateTextShadow(toPatch(next))}
    />
  );

  return (
    <PanelSection
      title='Shadow'
      expanded={isExpanded}
      action={
        <SectionToggleButton
          expanded={isExpanded}
          label='Toggle shadow section'
          onClick={() =>
            updateTextShadow(
              isExpanded
                ? { enabled: false }
                : {
                    enabled: true,
                    ...SHADOW_ENABLE_DEFAULTS,
                    ...(SHADOW_STYLES.includes(style) ? {} : { style: 'drop' }),
                  },
            )
          }
        />
      }
    >
      {isExpanded ? (
        <div className='flex flex-col gap-4'>
          <div className='flex gap-3'>
            {SHADOW_STYLES.map((type) => {
              const option = SHADOW_OPTIONS[type];
              if (!option) return null;
              return (
                <ShadowOption
                  key={type}
                  label={option.label}
                  image={option.image}
                  selected={style === type}
                  onClick={() => updateTextShadow({ style: type })}
                />
              );
            })}
          </div>

          <div
            ref={colorAnchorRef}
            className={`flex h-9 cursor-pointer items-center gap-2 rounded-xl border px-2 transition-colors ${
              isPickerOpen
                ? 'border-(--border-primary-light-selected)'
                : 'border-(--border-neutral-light) hover:border-(--border-primary-light-hover)'
            }`}
            onClick={() => setIsPickerOpen(true)}
          >
            <div
              className='size-5 shrink-0 rounded-full border border-(--border-neutral-light)'
              style={
                colorMode === 'gradient'
                  ? {
                      background: `linear-gradient(to right, ${gradient.start.color}, ${gradient.end.color})`,
                    }
                  : { backgroundColor: color }
              }
            />
            <div className='t12-regular flex items-center gap-1 text-(--content-neutral-strong)'>
              {colorMode === 'gradient' ? (
                <span>Gradient</span>
              ) : (
                <>
                  <span>#</span>
                  <span>{color.replace('#', '').toUpperCase()}</span>
                </>
              )}
            </div>
          </div>

          {isEcho ? (
            field('Intensity', offset, 100, (value) => ({ offset: value }))
          ) : (
            <>
              {field('Direction', toDirection(angle), 360, (value) => ({ angle: value }))}
              {field('Offset', offset, 100, (value) => ({ offset: value }))}
            </>
          )}
          {style === 'drop' ? (
            <>
              {field('Blur', blur, 100, (value) => ({ blur: value }))}
              {field('Transparency', 100 - opacity, 100, (value) => ({ opacity: 100 - value }))}
            </>
          ) : null}
        </div>
      ) : null}

      <TextColorPickerPanel
        isOpen={isExpanded && isPickerOpen}
        triggerRef={colorAnchorRef}
        onClose={() => setIsPickerOpen(false)}
        title='Shadow color'
        color={{ hex: color, alpha: opacity }}
        colorMode='solid'
        gradient={gradient}
        mixed={false}
        onSelectSolid={(next) =>
          updateTextShadow({ color: next.hex, opacity: next.alpha ?? opacity, colorMode: 'solid' })
        }
        onModeChange={() => {}}
        onGradientChange={() => {}}
      />
    </PanelSection>
  );
}

function ShadowOption({
  label,
  image,
  selected,
  onClick,
}: {
  label: string;
  image: StaticImageData;
  selected: boolean;
  onClick: () => void;
}): React.ReactElement {
  return (
    <button
      type='button'
      aria-label={label}
      aria-pressed={selected}
      onClick={onClick}
      className='group flex w-17 cursor-pointer flex-col items-center gap-2 outline-none'
    >
      <span
        className={`relative size-17 overflow-hidden rounded-lg border transition-colors ${
          selected
            ? 'border-(--border-primary-light-selected)'
            : 'border-(--border-neutral-light) group-hover:border-(--border-primary-light-hover)'
        }`}
      >
        <Image src={image} alt='' fill sizes='68px' draggable={false} className='object-cover' />
      </span>
      <span className='t12-medium text-(--content-neutral-medium)'>{label}</span>
    </button>
  );
}
