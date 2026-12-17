'use client';

import type React from 'react';
import { useCallback, useRef, useState } from 'react';
import { PanelSection, SectionToggleButton } from '@/components/artwork/editor/panels/shared';
import SliderStepperField from './SliderStepperField';
import TextColorPickerPanel from './colorPicker/TextColorPickerPanel';
import {
  useArtworkTextActionTargets,
  useArtworkTextBroadcastAction,
  useSelectedArtworkTextSlice,
} from '@/hooks/artwork/editor/useSelectedArtworkTextSlice';
import { resolveContrastStrokeColor, useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { ArtworkTextColorMode } from '@makeit-pod/core/artwork/engines/text/types';
import type { GradientStop } from '@makeit-pod/core/shared/color/gradientStop';
import { useFrameBatchedTextEffectUpdate } from '@/hooks/artwork/editor/useFrameBatchedTextEffectUpdate';

const STROKE_WEIGHT_MIN = 0;
const STROKE_WEIGHT_MAX = 100;

export default function StrokeSection(): React.ReactElement {
  const selectedTextLayer = useSelectedArtworkTextSlice((l) => ({ id: l.id, stroke: l.stroke }));
  const selectedLayoutId = useArtworkEditorStore((s) => s.activeLayoutId);
  const { ids: targetIds, warpTypesKey } = useArtworkTextActionTargets();
  const rawUpdateTextStroke = useArtworkEditorStore((s) => s.updateTextStroke);
  const broadcastTextAction = useArtworkTextBroadcastAction();
  const updateTextStroke = useCallback(
    (patch: Parameters<typeof rawUpdateTextStroke>[2]) =>
      broadcastTextAction(rawUpdateTextStroke, patch),
    [rawUpdateTextStroke, broadcastTextAction],
  );
  const isNormalText = warpTypesKey !== '' && warpTypesKey.split(',').every((t) => t === 'none');
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);
  const { updateLive: updateLiveStroke, flush: flushLiveStrokeUpdate } =
    useFrameBatchedTextEffectUpdate({
      enabled: isNormalText,
      layerIds: targetIds,
      kind: 'stroke',
      onUpdate: updateTextStroke,
    });

  const handleGradientChange = useCallback(
    (next: { start: GradientStop; end: GradientStop }) =>
      updateTextStroke({ gradient: { start: next.start, end: next.end } }),
    [updateTextStroke],
  );

  const handleModeChange = useCallback(
    (colorMode: ArtworkTextColorMode) => updateTextStroke({ colorMode }),
    [updateTextStroke],
  );

  if (!selectedTextLayer) {
    return <PanelSection title='Stroke' />;
  }

  const isExpanded = selectedTextLayer.stroke.enabled;
  const hex = selectedTextLayer.stroke.color;
  const opacity = selectedTextLayer.stroke.opacity;
  const colorMode = selectedTextLayer.stroke.colorMode;
  const gradient = selectedTextLayer.stroke.gradient;
  const isGradient = colorMode === 'gradient';

  return (
    <PanelSection
      title='Stroke'
      expanded={isExpanded}
      action={
        <SectionToggleButton
          expanded={isExpanded}
          label='Toggle stroke section'
          onClick={() => {
            const enabling = !isExpanded;
            updateTextStroke({
              enabled: enabling,
              weight: enabling
                ? Math.max(1, selectedTextLayer.stroke.weight || 1)
                : selectedTextLayer.stroke.weight,
              ...(enabling
                ? {
                    color: resolveContrastStrokeColor(
                      selectedLayoutId
                        ? useArtworkEditorStore.getState().getLayoutBackground(selectedLayoutId)
                        : undefined,
                    ),
                  }
                : {}),
            });
          }}
        />
      }
    >
      {isExpanded ? (
        <div className='flex flex-col gap-4'>
          <div
            ref={anchorRef}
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
                isGradient
                  ? {
                      background: `linear-gradient(to right, ${gradient.start.color}, ${gradient.end.color})`,
                    }
                  : { backgroundColor: hex }
              }
            />
            <div className='t12-regular flex items-center gap-1 text-(--content-neutral-strong)'>
              {isGradient ? (
                <span>Gradient</span>
              ) : (
                <>
                  <span>#</span>
                  <span>{hex.replace('#', '').toUpperCase()}</span>
                </>
              )}
            </div>
          </div>

          <SliderStepperField
            label='Thickness'
            value={selectedTextLayer.stroke.weight}
            min={STROKE_WEIGHT_MIN}
            max={STROKE_WEIGHT_MAX}
            onLiveChange={(weight) => updateLiveStroke({ weight })}
            onLiveChangeEnd={flushLiveStrokeUpdate}
            onChange={(weight) => updateTextStroke({ weight })}
          />
        </div>
      ) : null}

      <TextColorPickerPanel
        isOpen={isExpanded && isPickerOpen}
        triggerRef={anchorRef}
        onClose={() => setIsPickerOpen(false)}
        color={{ hex, alpha: opacity }}
        colorMode={colorMode}
        gradient={gradient}
        mixed={false}
        onSelectSolid={(next) =>
          updateTextStroke({ color: next.hex, opacity: next.alpha ?? 100, colorMode: 'solid' })
        }
        onModeChange={handleModeChange}
        onGradientChange={handleGradientChange}
      />
    </PanelSection>
  );
}
