'use client';

import type React from 'react';
import { useCallback, useEffect, useRef } from 'react';
import type { Key } from 'react-aria-components';
import { useShallow } from 'zustand/react/shallow';
import {
  type ArtworkObjectLayer,
  isArtworkObjectLayer,
  isLayerMaskGroup,
} from '@makeit-pod/core/artwork/layers/object/schema';
import { getMaskBaseLayer } from '@makeit-pod/core/artwork/layers/object/tree';
import { isArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/schema';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { isArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';
import type { LayerBoundsPatch } from '@makeit-pod/core/artwork/commands/layerTree';
import type { ArtworkImageBlendingMode } from '@makeit-pod/core/artwork/model/layer.base';
import { resolveMediaLayerKind } from '@makeit-pod/core/artwork/queries/mediaLayerKind';
import { PanelSection, SectionDivider } from '@/components/artwork/editor/panels/shared';
import { aggregate, isMixed, type Mixed } from '@/components/artwork/editor/panels/shared/mixed';
import { SliderInputField } from '@/components/artwork/editor/panels/shared/SliderInputField';
import { blendingModeSections } from '@/components/editor/shared/blendingModeOptions';
import Select, { SelectItem, SelectSection } from '@/components/system/Select/Select';
import { holdAutoCommit } from '@/lib/artwork/autoCommitHold';
import {
  resolveSelectedLeafTargets,
  type SelectedLeafTarget,
} from '@/lib/artwork/selectedLeafTargets';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import styles from './AppearancesSection.module.css';

type ArtworkStore = ReturnType<typeof useArtworkEditorStore.getState>;

type Appearances = {
  opacity: number | Mixed | null;
  blendingMode: ArtworkImageBlendingMode | Mixed | null;
};

type AppearanceTargets = {
  selectedLayers: ArtworkStore['selectedLayers'];
  layoutItems: ArtworkStore['layoutItems'];
  targets: SelectedLeafTarget[];
  appearances: Appearances;
};

function mediaVariantOf(layer: SelectableArtworkLayer): string | null {
  if (!isArtworkImageLayer(layer) && !isArtworkVectorLayer(layer)) return null;
  const kind = isArtworkImageLayer(layer) ? 'image' : 'vector';
  return resolveMediaLayerKind(layer.config as Record<string, unknown> | undefined, {
    plain: kind,
    placeholder: `${kind}-placeholder`,
    dynamic: `dynamic-${kind}`,
  });
}

function blendingModeOf(layer: SelectableArtworkLayer): ArtworkImageBlendingMode {
  return (
    (isArtworkImageLayer(layer) || isArtworkVectorLayer(layer) ? layer.blendingMode : undefined) ??
    'normal'
  );
}

function appearanceLeaves(group: ArtworkObjectLayer): SelectableArtworkLayer[] {
  const maskBase = isLayerMaskGroup(group) ? getMaskBaseLayer(group) : null;
  return group.layers
    .filter((child) => child !== maskBase)
    .flatMap((child) => (isArtworkObjectLayer(child) ? appearanceLeaves(child) : [child]));
}

function appearancesOf(targets: readonly SelectedLeafTarget[]): Appearances {
  if (targets.length === 0) return { opacity: null, blendingMode: null };
  const layers = targets.map((target) => target.layer);
  const variant = aggregate(layers, mediaVariantOf);
  return {
    opacity: aggregate(layers, (layer) => layer.opacity ?? 100),
    blendingMode: variant === null || isMixed(variant) ? null : aggregate(layers, blendingModeOf),
  };
}

let lastAppearanceTargets: AppearanceTargets | null = null;

function resolveAppearanceTargets(state: ArtworkStore): AppearanceTargets {
  const { selectedLayers, layoutItems } = state;
  if (
    lastAppearanceTargets?.selectedLayers !== selectedLayers ||
    lastAppearanceTargets.layoutItems !== layoutItems
  ) {
    const targets = resolveSelectedLeafTargets(selectedLayers, layoutItems, appearanceLeaves);
    lastAppearanceTargets = {
      selectedLayers,
      layoutItems,
      targets,
      appearances: appearancesOf(targets),
    };
  }
  return lastAppearanceTargets;
}

function selectAppearances(state: ArtworkStore): Appearances {
  return resolveAppearanceTargets(state).appearances;
}

function applyToSelectedLeaves(patch: LayerBoundsPatch): ArtworkStore {
  const store = useArtworkEditorStore.getState();
  store.updateLeafLayersBounds(
    resolveAppearanceTargets(store).targets.map(({ layoutId, layer }) => ({
      layoutId,
      layerId: layer.id,
    })),
    patch,
  );
  return store;
}

export default function AppearancesSection({
  hideBlendingMode = false,
}: {
  hideBlendingMode?: boolean;
}): React.ReactElement | null {
  const { opacity, blendingMode } = useArtworkEditorStore(useShallow(selectAppearances));
  const selectedLayers = useArtworkEditorStore((state) => state.selectedLayers);
  const releaseHoldRef = useRef<(() => void) | null>(null);
  const isHidden = opacity === null;

  const endOpacityDrag = useCallback(() => {
    const release = releaseHoldRef.current;
    if (!release) return;
    releaseHoldRef.current = null;
    release();
    useArtworkEditorStore.getState().commitCanvas();
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a selection change or hiding the section ends the drag
  useEffect(() => endOpacityDrag, [selectedLayers, isHidden, endOpacityDrag]);

  const handleOpacityChange = useCallback((value: number) => {
    if (!releaseHoldRef.current) {
      useArtworkEditorStore.getState().commitCanvas();
      releaseHoldRef.current = holdAutoCommit();
    }
    applyToSelectedLeaves({ opacity: value });
  }, []);

  const handleOpacityChangeEnd = useCallback(() => {
    if (releaseHoldRef.current) endOpacityDrag();
    else useArtworkEditorStore.getState().commitCanvas();
  }, [endOpacityDrag]);

  const handleBlendingModeChange = useCallback((key: Key | null) => {
    if (!key) return;
    applyToSelectedLeaves({ blendingMode: key as ArtworkImageBlendingMode }).commitCanvas();
  }, []);

  if (isHidden) return null;

  return (
    <>
      <SectionDivider />
      <PanelSection title='Appearances'>
        <SliderInputField
          label='Opacity'
          value={opacity}
          onChange={handleOpacityChange}
          onChangeEnd={handleOpacityChangeEnd}
          min={0}
          max={100}
          unit='%'
          revertWhenEmpty
          tight
        />
        {blendingMode !== null && !hideBlendingMode && (
          <div className={styles.blending}>
            <Select
              label='Blending mode'
              selectedKey={isMixed(blendingMode) ? null : blendingMode}
              onSelectionChange={handleBlendingModeChange}
              placeholder={isMixed(blendingMode) ? 'Mixed' : undefined}
              className={styles.select}
              triggerClassName={styles.trigger}
              valueClassName={styles.value}
            >
              {blendingModeSections.map((section) => (
                <SelectSection key={section.items[0].value}>
                  {section.items.map((option) => (
                    <SelectItem key={option.value} id={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectSection>
              ))}
            </Select>
          </div>
        )}
      </PanelSection>
    </>
  );
}
