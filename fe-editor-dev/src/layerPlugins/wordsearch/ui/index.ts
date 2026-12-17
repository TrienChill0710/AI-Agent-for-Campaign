'use client';

import CrosswordIcon from '@/assets/icons/layer/crossword.svg';
import { Square } from 'lucide-react';
import type { ArtworkLayerUI } from '@/components/artwork/editor/layers/layerUI';
import { createWordsearchLayerFromTemplate } from '@makeit-pod/core/artwork/layers/wordsearch/create-wordsearch-layer-from-template';
import ArtworkWordsearchCanvasItem from './ArtworkWordsearchCanvasItem';
import { loadWordsearchContent } from './bakeWordsearchContent';
import WordsearchInsertPanel from './WordsearchInsertPanel';
import WordsearchLayerToolbar from './WordsearchLayerToolbar';
import WordsearchPropertyPanel from './panel';
import WordsearchBuyerPreviewPanel from './panel/WordsearchBuyerPreviewPanel';

/** The editor half of the Word Search kind, composed in `components/artwork/editor/layerKinds`. */
export const wordsearchLayerUI = {
  kind: 'wordsearch',
  label: 'Word Search',
  icon: Square,
  listIcon: { Icon: CrosswordIcon, box: 12 },
  thumbnail: { content: (layer) => layer.wordsearch, load: loadWordsearchContent },
  CanvasItem: ArtworkWordsearchCanvasItem,
  PropertyPanel: WordsearchPropertyPanel,
  Toolbar: WordsearchLayerToolbar,
  personalize: { BuyerPreview: WordsearchBuyerPreviewPanel },
  insert: {
    group: 'element',
    order: 30,
    menuLabel: 'Wordsearch',
    card: {
      bgColor: '#f4f4f5',
      iconBgColor: '#e4e4e7',
      textColor: '#52525b',
      illustration: '/images/artwork/element-menu/wordsearch.svg',
    },
    panel: WordsearchInsertPanel,
    // Always a NEW layer; an unknown template id (or a preset that cannot fit) yields the default.
    create: (_board, placement, template) => createWordsearchLayerFromTemplate(placement, template),
  },
} satisfies ArtworkLayerUI<'wordsearch'>;
