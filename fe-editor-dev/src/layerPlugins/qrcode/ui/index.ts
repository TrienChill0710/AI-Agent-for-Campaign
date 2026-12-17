'use client';

import QrcodeIcon from '@/assets/icons/layer/qrcode.svg';
import type { ArtworkLayerUI } from '@/components/artwork/editor/layers/layerUI';
import { createDefaultArtworkQrcodeLayer } from '@makeit-pod/core/artwork/layers/qrcode/defaults';
import ArtworkQrcodeCanvasItem from './ArtworkQrcodeCanvasItem';
import { loadQrcodeContent } from './bakeQrcodeContent';
import QrcodeInsertPanel from './QrcodeInsertPanel';
import QrcodePropertyPanel from './panel';
import QrcodeBuyerPreviewPanel from './panel/QrcodeBuyerPreviewPanel';
import QrcodeLayerToolbar from './QrcodeLayerToolbar';

/** The editor half of the QR code kind, composed in `components/artwork/editor/layerKinds`. */
export const qrcodeLayerUI = {
  kind: 'qrcode',
  label: 'QR Code',
  icon: QrcodeIcon,
  listIcon: { Icon: QrcodeIcon, box: 24 },
  thumbnail: { content: (layer) => layer.qrcode, load: loadQrcodeContent },
  CanvasItem: ArtworkQrcodeCanvasItem,
  PropertyPanel: QrcodePropertyPanel,
  Toolbar: QrcodeLayerToolbar,
  personalize: { BuyerPreview: QrcodeBuyerPreviewPanel },
  insert: {
    group: 'element',
    order: 40,
    card: {
      bgColor: '#fdeaf4',
      iconBgColor: '#ff65ba',
      textColor: '#ff65ba',
      illustration: '/images/artwork/element-menu/qrcode.svg',
    },
    panel: QrcodeInsertPanel,
    // QR codes stay square: the placement box's width drives both sides.
    create: (_board, placement) =>
      createDefaultArtworkQrcodeLayer({
        x: Math.round(placement.x),
        y: Math.round(placement.y),
        zCoordinate: 0,
        size: Math.round(placement.width),
      }),
  },
} satisfies ArtworkLayerUI<'qrcode'>;
