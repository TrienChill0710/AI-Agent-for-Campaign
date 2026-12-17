'use client';

import { Moon } from 'lucide-react';
import type { ArtworkLayerUI } from '@/components/artwork/editor/layers/layerUI';
import MoonphaseIcon from '@/assets/icons/layer/moonphase.svg';
import { createMoonphaseLayerInBox, MOONPHASE_LABEL } from '../data/defaults';
import ArtworkMoonphaseCanvasItem from './ArtworkMoonphaseCanvasItem';
import MoonphaseLayerToolbar from './MoonphaseLayerToolbar';
import MoonphasePropertyPanel from './panel';
import MoonphaseBuyerPreviewPanel from './panel/MoonphaseBuyerPreviewPanel';

export const moonphaseLayerUI = {
  kind: 'moonphase',
  label: MOONPHASE_LABEL,
  icon: Moon,
  listIcon: { Icon: MoonphaseIcon, box: 12 },
  CanvasItem: ArtworkMoonphaseCanvasItem,
  PropertyPanel: MoonphasePropertyPanel,
  Toolbar: MoonphaseLayerToolbar,
  personalize: { BuyerPreview: MoonphaseBuyerPreviewPanel },
  insert: {
    group: 'element',
    order: 70,
    card: {
      bgColor: '#f4f4f5',
      iconBgColor: '#e4e4e7',
      textColor: '#52525b',
      illustration: '/images/artwork/element-menu/moonphase.svg',
    },
    create: (_board, placement) => createMoonphaseLayerInBox(placement),
  },
} satisfies ArtworkLayerUI<'moonphase'>;
