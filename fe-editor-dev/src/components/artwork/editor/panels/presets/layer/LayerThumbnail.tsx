'use client';

import type React from 'react';
import { memo } from 'react';
import type { ArtworkPersistedLayer } from '@makeit-pod/core/artwork/model/layout';
import { layerUIOf } from '@/components/artwork/editor/layers/layerUIOf';
import {
  LayerTypeIcon,
  type LayerTypeIconKind,
  resolveLayerTypeIconKind,
} from '@/components/artwork/editor/panels/presets/layer/layerTypeIcons';
import { useLayerThumbnail } from '@/hooks/artwork/editor/useLayerThumbnail';

type LayerThumbnailSize = 'md' | 'sm';

const SIZES: Record<LayerThumbnailSize, { slot: string; icon: number }> = {
  md: { slot: 'size-8 rounded-lg', icon: 18 },
  sm: { slot: 'size-6 rounded-md', icon: 14 },
};

const ICON_CLASS = 'shrink-0 text-(--content-neutral-medium)';

function LayerIcon({
  layer,
  kind,
  size,
}: {
  layer?: ArtworkPersistedLayer;
  kind: LayerTypeIconKind;
  size: number;
}): React.ReactElement {
  // A kind `layerTypeIcons` does not know (a layer plugin's) gives its own icon.
  const ui = kind === 'unknown' && layer ? layerUIOf(layer) : undefined;
  if (ui?.listIcon) {
    const { Icon, box } = ui.listIcon;
    return (
      <Icon
        width={size}
        height={size}
        viewBox={`0 0 ${box} ${box}`}
        className={ICON_CLASS}
        aria-hidden='true'
      />
    );
  }
  if (ui) {
    return <ui.icon width={size} height={size} className={ICON_CLASS} aria-hidden='true' />;
  }
  return <LayerTypeIcon kind={kind} size={size} className={ICON_CLASS} />;
}

export const LayerThumbnail = memo(function LayerThumbnail({
  layer,
  iconKind,
  size = 'md',
}: {
  layer?: ArtworkPersistedLayer;
  iconKind?: LayerTypeIconKind;
  size?: LayerThumbnailSize;
}): React.ReactElement {
  const thumbnail = useLayerThumbnail(iconKind ? null : layer);
  const { slot, icon } = SIZES[size];
  const kind = iconKind ?? (layer ? resolveLayerTypeIconKind(layer) : 'unknown');

  return (
    <span
      data-layer-visual={thumbnail ? 'thumbnail' : 'icon'}
      className={`flex shrink-0 items-center justify-center overflow-hidden ${slot} ${
        thumbnail ? 'border border-(--border-neutral-light) bg-(--background-white-default)' : ''
      }`}
    >
      {thumbnail ? (
        // biome-ignore lint/performance/noImgElement: <img> is correct for a rendered data URL thumbnail
        <img src={thumbnail} alt='' draggable={false} className='size-full object-cover' />
      ) : (
        <LayerIcon layer={layer} kind={kind} size={icon} />
      )}
    </span>
  );
});
