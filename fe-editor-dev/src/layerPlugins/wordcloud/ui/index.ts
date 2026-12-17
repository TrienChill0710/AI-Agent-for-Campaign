'use client';

import TextIcon from '@/assets/icons/layer/text.svg';
import { Square } from 'lucide-react';
import type { ArtworkLayerUI } from '@/components/artwork/editor/layers/layerUI';
import { createWordcloudLayerFromTemplate } from '@makeit-pod/core/artwork/layers/wordcloud/create-wordcloud-layer-from-template';
import { WORDCLOUD_KIND, WORDCLOUD_LABEL } from '@makeit-pod/core/artwork/layers/wordcloud/schema';
import ArtworkWordcloudCanvasItem from './ArtworkWordcloudCanvasItem';
import { loadWordcloudContent } from './bakeWordcloudContent';
import WordcloudInsertPanel from './WordcloudInsertPanel';
import WordcloudLayerToolbar from './WordcloudLayerToolbar';
import WordcloudBuyerPreviewPanel from './panel/WordcloudBuyerPreviewPanel';
import WordcloudPropertyPanel from './panel';

/** The editor half of the Word Cloud kind, composed in `components/artwork/editor/layerKinds`. */
export const wordcloudLayerUI = {
  kind: WORDCLOUD_KIND,
  label: WORDCLOUD_LABEL,
  icon: Square,
  // TODO(design): own Word Cloud layer icon; the text icon stands in until it exists.
  listIcon: { Icon: TextIcon, box: 12 },
  thumbnail: { content: (layer) => layer.wordcloud, load: loadWordcloudContent },
  CanvasItem: ArtworkWordcloudCanvasItem,
  PropertyPanel: WordcloudPropertyPanel,
  Toolbar: WordcloudLayerToolbar,
  personalize: { BuyerPreview: WordcloudBuyerPreviewPanel },
  insert: {
    group: 'element',
    order: 20,
    menuLabel: 'Wordcloud',
    card: {
      bgColor: '#f4f4f5',
      iconBgColor: '#fdeaf4',
      textColor: '#52525b',
      illustration: '/images/artwork/element-menu/wordcloud.svg',
    },
    panel: WordcloudInsertPanel,
    // Always a NEW layer; an unknown template id yields the default.
    create: (_board, placement, template) => createWordcloudLayerFromTemplate(placement, template),
  },
} satisfies ArtworkLayerUI<'wordcloud'>;
