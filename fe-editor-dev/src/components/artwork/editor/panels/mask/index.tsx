'use client';

import type React from 'react';
import { useCallback } from 'react';
import PropertyPanelShell from '@/components/artwork/editor/panels/shared/PropertyPanelShell';
import Button from '@/components/system/Button/Button';
import AppearancesSection from '@/components/artwork/editor/panels/shared/AppearancesSection';
import ArtworkLayerTransformSection from '@/components/artwork/editor/panels/shared/LayerTransformSection';
import { SectionDivider } from '@/components/artwork/editor/panels/shared';
import { useArtworkEditorActions, useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { findNodeContext } from '@makeit-pod/core/artwork/engines/scene/tree';
import type { SelectableArtworkLayer } from '@makeit-pod/core/artwork/layers/types';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { isLayerMaskGroup } from '@makeit-pod/core/artwork/layers/object/schema';
import toast from '@/components/system/Toast/Toast';

type MaskGroupLike = Extract<SelectableArtworkLayer, { objectRole?: string }>;

function selectPrimaryMaskGroup(
  s: ReturnType<typeof useArtworkEditorStore.getState>,
): MaskGroupLike | null {
  const primaryId = s.primarySelectedLayerId;
  if (!primaryId || !s.activeLayoutId) return null;
  const layout = s.layoutItems.find((l) => String(l.id) === String(s.activeLayoutId));
  if (!layout) return null;
  const selectable = (layout.layers ?? []).filter(isSelectableArtworkLayer);
  const context = findNodeContext(selectable, primaryId);
  return context && isLayerMaskGroup(context.layer) ? (context.layer as MaskGroupLike) : null;
}

/**
 * US-12H Frame 3 — property panel khi select row header Mask group:
 * Transform tổng quan + banner giải thích + nút Release Mask (R-L19).
 */
export default function MaskPropertyPanel(): React.ReactElement {
  const maskGroup = useArtworkEditorStore(selectPrimaryMaskGroup);
  const layoutId = useArtworkEditorStore((s) => s.activeLayoutId);
  const { releaseMask } = useArtworkEditorActions();

  const handleRelease = useCallback(() => {
    if (!layoutId || !maskGroup) return;
    const releasedIds = releaseMask(layoutId, maskGroup.id);
    if (releasedIds.length === 0) return;
    // US-12H §4: release phải vào Undo Stack (⌘Z khôi phục mask group)
    useArtworkEditorStore.getState().commitCanvas();
    toast.success('Mask released');
  }, [layoutId, maskGroup, releaseMask]);

  // US-12H UI State "Empty Mask Stack": group chỉ còn mask layer gốc →
  // Property Panel hiển thị empty card hướng dẫn.
  const isEmptyStack = maskGroup ? maskGroup.layers.length <= 1 : false;

  return (
    <PropertyPanelShell
      title='Mask'
      ariaLabel='Mask properties'
      hideTabs
      designTab={
        <>
          <ArtworkLayerTransformSection layoutId={layoutId} layer={maskGroup} />
          <AppearancesSection hideBlendingMode />
          <SectionDivider />
          <div className='flex flex-col gap-3 px-4 pb-4'>
            <p className='t12-semibold text-(--content-neutral-medium)'>
              This mask group. The mask controls what appears in this group.
            </p>
            {isEmptyStack ? (
              <div className='rounded-lg bg-(--background-neutral-light) px-3 py-2.5'>
                <p className='t12-regular text-(--content-neutral-medium)'>
                  Drag an element into the mask stack or upload an image
                </p>
              </div>
            ) : null}
            <Button
              variant='fill'
              color='neutral'
              size='small'
              wrapperClassName='self-start'
              onClick={handleRelease}
            >
              Release mask
            </Button>
          </div>
        </>
      }
      personalizeTab={null}
    />
  );
}
