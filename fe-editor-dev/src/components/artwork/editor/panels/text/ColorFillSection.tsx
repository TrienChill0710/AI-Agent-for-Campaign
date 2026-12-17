'use client';

import type React from 'react';
import { useCallback, useRef, useState } from 'react';
import { Unlink } from 'lucide-react';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import ColorStylePanel from './ColorStylePanel';
import { PanelPopover } from '@/components/editor/panels/PanelPopover';
import TextColorPickerPanel from './colorPicker/TextColorPickerPanel';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import {
  resolveArtworkTextTargets,
  useArtworkTextBroadcastAction,
  useSelectedArtworkTextSlice,
} from '@/hooks/artwork/editor/useSelectedArtworkTextSlice';
import { aggregate, isMixed } from '@/components/artwork/editor/panels/shared/mixed';
import { findColorStyle, useColorStyleStore } from '@/stores/artwork/colorStyleStore';
import { useShallow } from 'zustand/react/shallow';
import { isArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import type { ArtworkTextColorMode } from '@makeit-pod/core/artwork/engines/text/types';
import type { GradientStop } from '@makeit-pod/core/shared/color/gradientStop';
import IconButton from '@/components/system/IconButton/IconButton';

export default function ColorFillSection(): React.ReactElement {
  const selectedTextLayer = useSelectedArtworkTextSlice((l) => ({ id: l.id, fill: l.fill }));
  // Narrow multi-fill: the selected text layers' fill REFERENCES, so the
  // section does not re-render on payload writes that leave fills untouched.
  // (Returning fill refs keeps the selector snapshot shallow-stable; wrapping
  // them in fresh objects would defeat `useShallow` and re-render forever.)
  const textLayers = useArtworkEditorStore(
    useShallow((state) =>
      resolveArtworkTextTargets(state.selectedLayers ?? [], state.layoutItems).map(
        (target) => target.layer.fill,
      ),
    ),
  );
  const rawUpdateTextFill = useArtworkEditorStore((state) => state.updateTextFill);
  const broadcastTextAction = useArtworkTextBroadcastAction();
  const updateTextFill = useCallback(
    (patch: Parameters<typeof rawUpdateTextFill>[2]) =>
      broadcastTextAction(rawUpdateTextFill, patch),
    [rawUpdateTextFill, broadcastTextAction],
  );
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isStylePanelOpen, setIsStylePanelOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);
  const styleRowRef = useRef<HTMLDivElement>(null);

  const layerId = selectedTextLayer?.id ?? null;
  const groups = useColorStyleStore((state) => state.groups);
  const allAppliedByLayer = useColorStyleStore((state) => state.appliedByLayer);
  const appliedStyleId = layerId ? allAppliedByLayer[layerId] : undefined;
  const detachLayer = useColorStyleStore((state) => state.detachLayer);
  const appliedStyle = findColorStyle(groups, appliedStyleId);

  const detachIfApplied = useCallback(() => {
    if (layerId) detachLayer(layerId);
  }, [layerId, detachLayer]);

  const handleGradientChange = useCallback(
    (next: { start: GradientStop; end: GradientStop }) =>
      updateTextFill({ gradient: { start: next.start, end: next.end } }),
    [updateTextFill],
  );

  const handleModeChange = useCallback(
    (colorMode: ArtworkTextColorMode) => {
      detachIfApplied();
      updateTextFill({ colorMode });
    },
    [updateTextFill, detachIfApplied],
  );

  const handleApplyColor = useCallback(
    (color: string, opacity: number, gradient?: { start: GradientStop; end: GradientStop }) => {
      if (gradient) {
        updateTextFill({ colorMode: 'gradient', gradient });
      } else {
        updateTextFill({ color, opacity, colorMode: 'solid' });
      }
    },
    [updateTextFill],
  );

  const syncStyleToAllLayers = useCallback(
    (
      styleId: string,
      fill: {
        color: string;
        opacity: number;
        colorMode?: 'solid' | 'gradient';
        gradient?: { start: GradientStop; end: GradientStop };
      },
    ) => {
      const fillPatch =
        fill.colorMode === 'gradient' && fill.gradient
          ? { colorMode: 'gradient' as const, gradient: fill.gradient }
          : { color: fill.color, opacity: fill.opacity, colorMode: 'solid' as const };

      for (const [lId, usedStyleId] of Object.entries(allAppliedByLayer)) {
        if (usedStyleId !== styleId) continue;
        // Lazy read — this callback runs on demand, not per render, so the
        // section must not subscribe `layoutItems` (source of per-edit churn).
        const layout = useArtworkEditorStore
          .getState()
          .layoutItems.find((item) =>
            item.layers?.some((l) => isArtworkTextLayer(l) && l.id === lId),
          );
        if (!layout) continue;
        rawUpdateTextFill(layout.id, lId, fillPatch);
      }
    },
    [allAppliedByLayer, rawUpdateTextFill],
  );

  if (!selectedTextLayer) {
    return <PanelSection title='Color Fill' />;
  }

  const { color: hex, opacity, colorMode, gradient } = selectedTextLayer.fill;
  const isGradient = colorMode === 'gradient';
  const fillIsMixed = textLayers.length > 1 && isMixed(aggregate(textLayers, (fill) => fill.color));
  const showApplied = appliedStyle != null && !fillIsMixed;

  const createDefaults = () => {
    if (fillIsMixed) return { name: '#CECECE', color: '#CECECE', opacity: 100 };
    if (showApplied && appliedStyle) {
      const existingNames = new Set(groups.flatMap((g) => g.styles.map((s) => s.name)));
      let n = 2;
      while (existingNames.has(`${appliedStyle.name} ${n}`)) n++;
      return {
        name: `${appliedStyle.name} ${n}`,
        color: appliedStyle.color,
        opacity: appliedStyle.opacity,
      };
    }
    if (isGradient)
      return {
        name: `#${gradient.start.color.replace('#', '').toUpperCase()}`,
        color: gradient.start.color,
        opacity: 100,
        colorMode: 'gradient' as const,
        gradient: { start: gradient.start, end: gradient.end },
      };
    return { name: `#${hex.replace('#', '').toUpperCase()}`, color: hex, opacity };
  };

  return (
    <PanelSection title='Color Fill'>
      {showApplied ? (
        <div ref={styleRowRef} className='group flex items-center'>
          <button
            type='button'
            onClick={() => setIsStylePanelOpen(true)}
            className={`flex transition-[width] min-w-0 w-full group-hover:width-210 cursor-pointer items-center gap-2 rounded-xl border px-2 py-2 outline-none ${
              isStylePanelOpen
                ? 'border-(--border-primary-light-selected)'
                : 'border-(--border-neutral-light) hover:border-(--border-primary-light-hover)'
            }`}
          >
            <div
              className='size-5 shrink-0 rounded border border-(--border-neutral-light)'
              style={
                appliedStyle.colorMode === 'gradient' && appliedStyle.gradient
                  ? {
                      background: `linear-gradient(135deg, ${appliedStyle.gradient.start.color}, ${appliedStyle.gradient.end.color})`,
                    }
                  : { backgroundColor: appliedStyle.color }
              }
            />
            <span className='truncate text-sm font-normal text-(--content-neutral-strong)'>
              {appliedStyle.name}
            </span>
          </button>
          <div className='w-0! overflow-hidden opacity-0 transition-[width,opacity] ease-out group-hover:opacity-100 group-hover:w-6! group-hover:ml-2'>
            <Tooltip content='Detach style'>
              <IconButton
                size='24'
                icon={<Unlink className='text-(--content-neutral-medium)' size={14} />}
                onPress={detachIfApplied}
                aria-label='Close'
                className='rounded-lg!'
              />
            </Tooltip>
          </div>
        </div>
      ) : (
        <div
          ref={anchorRef}
          className={`flex h-9 items-center gap-3 rounded-xl border px-2 cursor-pointer transition-colors ${
            isPickerOpen
              ? 'border-(--border-primary-light-selected)'
              : 'border-(--border-neutral-light) hover:border-(--border-primary-light-hover)'
          }`}
          onClick={() => setIsPickerOpen(true)}
        >
          <div className='flex items-center gap-2 flex-1'>
            <div
              className='size-5 shrink-0 rounded-full border border-(--border-neutral-light)'
              style={
                fillIsMixed
                  ? undefined
                  : isGradient
                    ? {
                        background: `linear-gradient(to right, ${gradient.start.color}, ${gradient.end.color})`,
                      }
                    : { backgroundColor: hex }
              }
            />
            <div className='t12-regular flex items-center gap-1 text-(--content-neutral-strong)'>
              {fillIsMixed ? (
                <span className='text-(--content-neutral-medium)'>Mixed</span>
              ) : isGradient ? (
                <span>Gradient</span>
              ) : (
                <>
                  <span>#</span>
                  <span>{hex.replace('#', '').toUpperCase()}</span>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <TextColorPickerPanel
        isOpen={isPickerOpen}
        triggerRef={anchorRef}
        onClose={() => setIsPickerOpen(false)}
        color={{ hex, alpha: opacity }}
        colorMode={colorMode}
        gradient={gradient}
        mixed={fillIsMixed}
        onSelectSolid={(next) => {
          detachIfApplied();
          updateTextFill({
            color: next.hex,
            opacity: next.alpha ?? 100,
            colorMode: 'solid',
          });
        }}
        onModeChange={handleModeChange}
        onGradientChange={handleGradientChange}
      />

      <PanelPopover
        isOpen={isStylePanelOpen}
        triggerRef={styleRowRef}
        onClose={() => setIsStylePanelOpen(false)}
      >
        <ColorStylePanel
          layerId={layerId}
          createDefaults={createDefaults}
          onApplyColor={handleApplyColor}
          onStyleEdited={syncStyleToAllLayers}
          onClose={() => setIsStylePanelOpen(false)}
        />
      </PanelPopover>
    </PanelSection>
  );
}
