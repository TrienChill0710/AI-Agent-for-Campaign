import { describe, expect, it } from 'vitest';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { createDefaultArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/defaults';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { createDefaultArtworkQrcodeLayer } from '@makeit-pod/core/artwork/layers/qrcode/defaults';
import {
  collectPersonalizeLayers,
  isEditorPersonalizeSwitchableLayer,
  listDesignElementSources,
} from '@/lib/personalization/designElements';

const image = (id: string, config?: Record<string, unknown>) => ({
  ...createDefaultArtworkImageLayer({ x: 0, y: 0, zCoordinate: 1 }),
  id,
  config,
});
const vector = (id: string, config?: Record<string, unknown>) =>
  createDefaultArtworkVectorLayer({ id, x: 0, y: 0, zCoordinate: 1, config });
const qrcode = (id: string, link: boolean, uploadImage: boolean) => {
  const layer = createDefaultArtworkQrcodeLayer({ id, x: 0, y: 0, zCoordinate: 1 });
  return {
    ...layer,
    name: '',
    qrcode: {
      ...layer.qrcode,
      personalize: { enabled: link || uploadImage, link, uploadImage },
    },
  };
};
const text = {
  ...createDefaultArtworkTextLayer({ id: 'txt', x: 0, y: 0, zCoordinate: 1 }),
  name: '',
};
const greeting = { ...text, content: { ...text.content, text: 'Happy birthday' } };

const board = (layers: ArtworkLayoutItem['layers']): ArtworkLayoutItem => ({
  id: 'board-1',
  name: 'Board',
  xCoordinate: 0,
  yCoordinate: 0,
  width: 400,
  height: 400,
  zCoordinate: 1,
  hidden: false,
  locked: false,
  background: { ...DEFAULT_LAYOUT_BACKGROUND },
  layers,
});

describe('isEditorPersonalizeSwitchableLayer', () => {
  it('follows the layer kind personalization, plugin kinds included', () => {
    expect(isEditorPersonalizeSwitchableLayer(text)).toBe(true);
    expect(isEditorPersonalizeSwitchableLayer(image('plain'))).toBe(false);
    expect(isEditorPersonalizeSwitchableLayer(image('dyn', { dynamic: true }))).toBe(true);
    expect(isEditorPersonalizeSwitchableLayer(vector('ph', { placeholder: true }))).toBe(true);
    expect(isEditorPersonalizeSwitchableLayer(qrcode('qr', true, false))).toBe(true);
    expect(isEditorPersonalizeSwitchableLayer(qrcode('qr-off', false, false))).toBe(false);
  });

  it('lists the personalizable layers of a board', () => {
    const layers = [image('plain'), image('dyn', { dynamic: true }), qrcode('qr', false, true)];
    expect(collectPersonalizeLayers(layers).map((layer) => layer.id)).toEqual(['dyn', 'qr']);
  });
});

describe('listDesignElementSources', () => {
  const typeOf = (layer: NonNullable<ArtworkLayoutItem['layers']>[number]) =>
    listDesignElementSources([board([layer])], () => null)[0]?.type;

  it('types each layer by the baseline option be-editor makes for it', () => {
    expect(typeOf(text)).toBe('text_input');
    expect(typeOf(image('plain'))).toBe('image_vector_swatch');
    expect(typeOf(image('dyn', { dynamic: true }))).toBe('image_vector_swatch');
    expect(typeOf(image('ph', { placeholder: true }))).toBe('image_upload');
    expect(typeOf(vector('ph', { placeholder: true }))).toBe('vector_upload');
  });

  it('types a QR code by its own options: a text input for the buyer link', () => {
    expect(typeOf(qrcode('qr', true, false))).toBe('text_input');
  });

  it('hands each source its layer, plugin kinds included', () => {
    const layerOf = (layer: NonNullable<ArtworkLayoutItem['layers']>[number]) =>
      listDesignElementSources([board([layer])], () => null)[0]?.layer;
    const qr = qrcode('qr', true, false);
    expect(layerOf(text)).toBe(text);
    expect(layerOf(qr)).toBe(qr);
  });

  it('names an unnamed text by its content', () => {
    expect(listDesignElementSources([board([greeting])], () => null)[0]?.name).toBe(
      'Happy birthday',
    );
  });
});
