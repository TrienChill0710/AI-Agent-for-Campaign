'use client';

import { toPanelOrder } from '@/lib/artwork/layerPanelOrder';
import type React from 'react';
import { useCallback, useMemo } from 'react';
import FolderEmpty from '@/assets/images/common/folder-empty.svg';
import PresetPanelHeader from '@/components/artwork/editor/panels/presets/shared/PresetPanelHeader';
import { getLayerName } from '@/components/artwork/editor/panels/presets/layer/layerName';
import { LayerThumbnail } from '@/components/artwork/editor/panels/presets/layer/LayerThumbnail';
import Button from '@/components/system/Button/Button';
import Checkbox from '@/components/system/Checkbox/Checkbox';
import Text from '@/components/system/Text/Text';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { getArtworkLayerKind } from '@/lib/artwork/layerSet';
import { selectSharedLayerPickCandidates } from '@/hooks/artwork/editor/useSharedLayerPickMode';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

type CreateSharedLayerPanelProps = {
  layoutId: string;
  onClose: () => void;
  onCreate: (layerIds: string[]) => void;
};

export default function CreateSharedLayerPanel({
  layoutId,
  onClose,
  onCreate,
}: CreateSharedLayerPanelProps): React.ReactElement {
  const candidates = useArtworkEditorStore(selectSharedLayerPickCandidates);
  const selectedLayers = useArtworkEditorStore((s) => s.selectedLayers);
  const boardLayers = useArtworkEditorStore(
    (s) => s.layoutItems.find((item) => item.id === layoutId)?.layers,
  );

  const candidateIds = useMemo(() => new Set(candidates.map((layer) => layer.id)), [candidates]);
  const pickedIds = useMemo(
    () => selectedLayers.map((layer) => layer.id).filter((id) => candidateIds.has(id)),
    [selectedLayers, candidateIds],
  );
  const pickedSet = useMemo(() => new Set(pickedIds), [pickedIds]);
  const allPicked = candidates.length > 0 && pickedIds.length === candidates.length;

  const toggleLayer = useCallback(
    (layer: SelectableArtworkLayer) => {
      useArtworkEditorStore
        .getState()
        .appendLayerSelection(layoutId, layer.id, getArtworkLayerKind(layer));
    },
    [layoutId],
  );

  const selectAll = useCallback(() => {
    useArtworkEditorStore.getState().setLayerSelection(
      candidates.map((layer) => ({ id: layer.id, mode: getArtworkLayerKind(layer) })),
      [layoutId],
    );
  }, [candidates, layoutId]);

  const deselectAll = useCallback(() => {
    useArtworkEditorStore.getState().setSelectedLayoutIds([layoutId], layoutId);
  }, [layoutId]);

  return (
    <section
      className='editor-side-panel-height panel-width-260 flex flex-col overflow-hidden rounded-2xl border border-(--border-neutral-light) bg-(--background-common-surface)'
      data-panel
      aria-label='Create shared layer'
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        event.stopPropagation();
        onClose();
      }}
    >
      <PresetPanelHeader
        className='border-b border-(--border-neutral-light) pb-5'
        title='Create shared layer'
        onClose={onClose}
      />

      {candidates.length === 0 ? (
        <div className='flex flex-col items-center gap-2 px-4 py-5'>
          <FolderEmpty
            className='height-88 width-88 shrink-0'
            viewBox='0 0 148 148'
            preserveAspectRatio='xMidYMid meet'
          />
          <p className='m-0 text-center t12-medium text-(--content-neutral-strong)'>No layer yet</p>
        </div>
      ) : (
        <>
          <div className='flex items-center gap-2.5 p-4'>
            <Checkbox
              aria-label='Select all layers'
              isSelected={allPicked}
              isIndeterminate={pickedIds.length > 0 && !allPicked}
              onChange={(checked) => (checked ? selectAll() : deselectAll())}
            />
            <Text size='12' weight='semibold' color='muted' className='min-w-0 flex-1 truncate'>
              {pickedIds.length} selected
            </Text>
          </div>

          <ul className='flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-2 pb-2'>
            {toPanelOrder(candidates).map((layer) => {
              const name = getLayerName(layer, boardLayers);
              return (
                <li key={layer.id}>
                  <Checkbox
                    aria-label={name}
                    isSelected={pickedSet.has(layer.id)}
                    onChange={() => toggleLayer(layer)}
                    className='h-10 w-full rounded-lg px-2 py-1 transition-colors hover:bg-(--background-neutral-light)'
                    contentClassName='flex min-w-0 flex-1 items-center gap-1'
                    style={{ gap: 12 }}
                  >
                    <LayerThumbnail layer={layer} />
                    <Text
                      size='12'
                      weight='regular'
                      color='foreground'
                      className='min-w-0 flex-1 truncate p-1'
                    >
                      {name}
                    </Text>
                  </Checkbox>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {candidates.length > 0 && (
        <div className='mt-auto border-t border-(--border-neutral-light) p-4'>
          <Button
            variant='fill'
            color='neutral'
            size='medium'
            wrapperClassName='flex'
            className='w-full'
            isDisabled={pickedIds.length === 0}
            onPress={() => onCreate(pickedIds)}
          >
            Create
          </Button>
        </div>
      )}
    </section>
  );
}
