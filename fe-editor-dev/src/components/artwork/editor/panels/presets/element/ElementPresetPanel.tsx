'use client';

import type React from 'react';
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import type { ArtworkLayerKindMap } from '@makeit-pod/core/artwork/plugin/kinds';
import { layerUI } from '@/components/artwork/editor/layerKinds';
import type { AnyArtworkLayerUI } from '@/components/artwork/editor/layers/layerUIOf';
import { runtimeLayerUIOf } from '@/components/artwork/editor/layers/runtimePlugin/runtimeLayerUI';
import { artworkLayerSetVersion, subscribeArtworkLayerSet } from '@/lib/artwork/layerSet';
import { enabledRuntimeLayerKinds } from '@/lib/artwork/runtimePlugins/registry';
import PresetPanelHeader from '../shared/PresetPanelHeader';

/** A layer kind offered in the Element menu. */
export type ElementPresetType = keyof ArtworkLayerKindMap;

interface ElementPresetItem {
  id: string;
  label: string;
  iconBgColor: string;
  illustration?: string;
  kind: ElementPresetType;
  preload?: () => void;
  order: number;
}

/**
 * Kinds with an Element insert entry, by their `insert.order`; the enabled runtime plugin
 * kinds (no order) come last, in their configured order.
 */
function elementPresets(): ElementPresetItem[] {
  const uis: AnyArtworkLayerUI[] = [
    ...(Object.values(layerUI) as AnyArtworkLayerUI[]),
    ...enabledRuntimeLayerKinds().map(
      (kind) => runtimeLayerUIOf(kind) as unknown as AnyArtworkLayerUI,
    ),
  ];
  const insertable = uis.flatMap((ui): ElementPresetItem[] =>
    ui.insert?.group === 'element'
      ? [
          {
            id: ui.kind,
            kind: ui.kind,
            label: ui.insert.menuLabel ?? ui.label,
            iconBgColor: ui.insert.card.iconBgColor,
            illustration: ui.insert.card.illustration,
            preload: ui.insert.preload,
            order: ui.insert.order ?? Number.POSITIVE_INFINITY,
          },
        ]
      : [],
  );
  // A stable sort: kinds without an order keep theirs.
  return insertable.sort((a, b) => (a.order === b.order ? 0 : a.order < b.order ? -1 : 1));
}

function ElementTypeCard({
  item,
  onSelect,
}: {
  item: ElementPresetItem;
  onSelect: (type: ElementPresetType) => void;
}): React.ReactElement {
  const { kind } = item;
  return (
    <button
      type='button'
      aria-label={item.label}
      onClick={() => onSelect(kind)}
      className='flex w-full items-center gap-3 rounded-xl py-2 pr-1 pl-2 text-left transition-colors enabled:cursor-pointer enabled:hover:bg-(--background-neutral-light)'
    >
      {item.illustration ? (
        // biome-ignore lint/performance/noImgElement: static 48px SVG illustration
        <img src={item.illustration} alt='' width={48} height={48} className='size-12 shrink-0' />
      ) : (
        <div
          className='size-12 shrink-0 rounded-xl'
          style={{ backgroundColor: item.iconBgColor }}
          aria-hidden='true'
        />
      )}
      <span className='t12-medium min-w-0 flex-1 truncate text-(--content-neutral-strong)'>
        {item.label}
      </span>
    </button>
  );
}

export default function ElementPresetPanel({
  onClose,
  onSelectElement,
}: {
  onClose: () => void;
  onSelectElement: (type: ElementPresetType) => void;
}): React.ReactElement {
  // Runtime plugin kinds install after startup: list them once they have.
  const layerSetVersion = useSyncExternalStore(
    subscribeArtworkLayerSet,
    artworkLayerSetVersion,
    artworkLayerSetVersion,
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: the version stands for the kinds
  const presets = useMemo(elementPresets, [layerSetVersion]);
  useEffect(() => {
    for (const item of presets) item.preload?.();
  }, [presets]);

  return (
    <section
      className='editor-side-panel-max-height panel-width-260 flex flex-col overflow-hidden rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface)'
      data-panel
      aria-label='Element presets'
    >
      <PresetPanelHeader title='Element' onClose={onClose} />

      <div className='flex min-h-0 flex-col gap-1 overflow-y-auto px-2 pt-0.5 pb-3'>
        {presets.map((item) => (
          <ElementTypeCard key={item.id} item={item} onSelect={onSelectElement} />
        ))}
      </div>
    </section>
  );
}
