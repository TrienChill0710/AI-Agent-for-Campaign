'use client';

import type { ComponentType } from 'react';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';
import { createDefaultArtworkCrosswordLayer } from '@makeit-pod/core/artwork/layers/crossword/defaults';
import { createDefaultArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/defaults';
import { setLayerAspectLock } from '@/lib/artwork/layerAspectLock';
import CrosswordIcon from '@/assets/icons/layer/crossword.svg';
import GroupIcon from '@/assets/icons/layer/group.svg';
import ImageIcon from '@/assets/icons/layer/image.svg';
import StarMapIcon from '@/assets/icons/layer/starmap.svg';
import TextIcon from '@/assets/icons/layer/text.svg';
import VectorIcon from '@/assets/icons/layer/vector.svg';
import ArtworkCrosswordCanvasItem from '@/components/artwork/editor/layers/crossword/ArtworkCrosswordCanvasItem';
import ArtworkImageCanvasItem from '@/components/artwork/editor/layers/image/ArtworkImageCanvasItem';
import type { BuiltinLayerUIByKind } from '@/components/artwork/editor/layers/layerUI';
import type { CanvasItemProps } from '@/components/artwork/editor/layers/shared/types';
import ArtworkObjectCanvasItem from '@/components/artwork/editor/layers/object/ArtworkObjectCanvasItem';
import ArtworkStarMapCanvasItem from '@/components/artwork/editor/layers/starmap/ArtworkStarMapCanvasItem';
import ArtworkTextCanvasItem from '@/components/artwork/editor/layers/text/ArtworkTextCanvasItem';
import ArtworkVectorCanvasItem from '@/components/artwork/editor/layers/vector/ArtworkVectorCanvasItem';
import CrosswordPropertyPanel from '@/components/artwork/editor/panels/crossword';
import ImagePropertyPanel from '@/components/artwork/editor/panels/image';
import StarMapPropertyPanel from '@/components/artwork/editor/panels/starmap';
import StarMapBuyerPreviewPanel from '@/components/artwork/editor/panels/starmap/StarMapBuyerPreviewPanel';
import StarMapSwitcherIcon from '@/components/artwork/editor/panels/starmap/StarMapSwitcherIcon';
import TextPropertyPanel from '@/components/artwork/editor/panels/text';
import TextBuyerPreviewPanel from '@/components/artwork/editor/panels/text/personalize/TextBuyerPreviewPanel';
import TextPersonalizeConnector from '@/components/artwork/editor/panels/text/personalize/TextPersonalizeConnector';
import MediaBuyerPreviewPanel from '@/components/artwork/editor/panels/shared/buyerPreview/MediaBuyerPreviewPanel';
import StarMapLayerToolbar from '@/components/artwork/editor/toolbars/starmap/StarMapLayerToolbar';
import TextLayerToolbar from '@/components/artwork/editor/toolbars/text/TextLayerToolbar';
import VectorPropertyPanel from '@/components/artwork/editor/panels/vector';
import { preloadStarMapCatalog } from '@/lib/artwork/starMap/catalog';
import { qrcodeLayerUI } from '@/layerPlugins/qrcode/ui';
import { wordcloudLayerUI } from '@/layerPlugins/wordcloud/ui';
import { wordsearchLayerUI } from '@/layerPlugins/wordsearch/ui';

/**
 * The UI of every kind core ships; `layerKinds` spreads it next to plugin UIs. Key order is
 * the order of the insert menus.
 */
export const BUILTIN_LAYER_UI = {
  text: {
    kind: 'text',
    label: 'Text',
    icon: TextIcon,
    // Text and object items take more than CanvasItemProps (editing, children); their own
    // renderers (`renderTextLayer`, `renderObjectLayer`) pass it.
    CanvasItem: ArtworkTextCanvasItem as unknown as ComponentType<
      CanvasItemProps<ArtworkTextLayer>
    >,
    PropertyPanel: TextPropertyPanel,
    Toolbar: TextLayerToolbar,
    personalize: { BuyerPreview: TextBuyerPreviewPanel, Connector: TextPersonalizeConnector },
  },
  image: {
    kind: 'image',
    label: 'Image',
    icon: ImageIcon,
    CanvasItem: ArtworkImageCanvasItem,
    PropertyPanel: ImagePropertyPanel,
    personalize: { BuyerPreview: MediaBuyerPreviewPanel },
  },
  vector: {
    kind: 'vector',
    label: 'Vector',
    icon: VectorIcon,
    CanvasItem: ArtworkVectorCanvasItem,
    PropertyPanel: VectorPropertyPanel,
    personalize: { BuyerPreview: MediaBuyerPreviewPanel },
  },
  object: {
    kind: 'object',
    label: 'Group',
    icon: GroupIcon,
    // A getter, not a value: ArtworkObjectCanvasItem draws its children through the layer
    // UI, so reading it while the modules initialise would hit the TDZ.
    get CanvasItem() {
      return ArtworkObjectCanvasItem as unknown as ComponentType<
        CanvasItemProps<ArtworkObjectLayer>
      >;
    },
  },
  crossword: {
    kind: 'crossword',
    label: 'Crossword',
    icon: CrosswordIcon,
    CanvasItem: ArtworkCrosswordCanvasItem,
    PropertyPanel: CrosswordPropertyPanel,
    insert: {
      group: 'element',
      order: 10,
      card: {
        bgColor: '#fffaee',
        iconBgColor: '#ffe8b0',
        textColor: '#ffb700',
        illustration: '/images/artwork/element-menu/crossword.svg',
      },
      create: (_board, placement) =>
        createDefaultArtworkCrosswordLayer({
          x: Math.round(placement.x),
          y: Math.round(placement.y),
          zCoordinate: 0,
          width: Math.round(placement.width),
          height: Math.round(placement.width),
        }),
    },
  },
  starmap: {
    kind: 'starmap',
    label: 'Starmap',
    icon: StarMapIcon,
    CanvasItem: ArtworkStarMapCanvasItem,
    PropertyPanel: StarMapPropertyPanel,
    Toolbar: StarMapLayerToolbar,
    personalize: { BuyerPreview: StarMapBuyerPreviewPanel, SwitcherIcon: StarMapSwitcherIcon },
    insert: {
      group: 'element',
      order: 60,
      card: {
        bgColor: '#f8f3ff',
        iconBgColor: '#d2b2ff',
        textColor: '#8e65ff',
        illustration: '/images/artwork/element-menu/starmap.svg',
      },
      preload: preloadStarMapCatalog,
      create: (_board, placement) => {
        const layer = createDefaultArtworkStarMapLayer({
          x: Math.round(placement.x),
          y: Math.round(placement.y),
          zCoordinate: 0,
          diameter: Math.round(placement.width),
        });
        // Spec 3.9.1: a new star map starts with its aspect ratio locked.
        setLayerAspectLock(layer.id, layer.width / layer.height);
        return layer;
      },
    },
  },
  // Core ships these kinds' data; their editor half lives in `layerPlugins/<kind>/ui`.
  qrcode: qrcodeLayerUI,
  wordsearch: wordsearchLayerUI,
  wordcloud: wordcloudLayerUI,
} satisfies BuiltinLayerUIByKind;
