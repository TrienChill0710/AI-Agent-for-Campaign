import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { usePersonalizeLayerSwitch } from '@/hooks/artwork/editor/usePersonalizeLayerSwitch';
import { createDefaultArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/defaults';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { createDefaultArtworkQrcodeLayer } from '@makeit-pod/core/artwork/layers/qrcode/defaults';

const image = (id: string, extra: Record<string, unknown> = {}) => ({
  ...createDefaultArtworkImageLayer({ x: 0, y: 0, zCoordinate: 1 }),
  id,
  ...extra,
});
const dynamicImage = (id: string, extra: Record<string, unknown> = {}) =>
  image(id, { config: { dynamic: true }, ...extra });
const vector = (id: string) => ({
  ...createDefaultArtworkVectorLayer({ id, x: 0, y: 0, zCoordinate: 1 }),
  config: { placeholder: true },
});
const text = (id: string) => createDefaultArtworkTextLayer({ id, x: 0, y: 0, zCoordinate: 1 });
const object = (id: string): ArtworkObjectLayer =>
  ({
    id,
    type: 'OBJECT',
    objectRole: 'object',
    xCoordinate: 0,
    yCoordinate: 0,
    width: 10,
    height: 10,
    rotation: 0,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    layers: [],
  }) as unknown as ArtworkObjectLayer;
const group = (id: string, layers: ArtworkLayoutItem['layers']): ArtworkObjectLayer =>
  ({ ...object(id), objectRole: 'group', layers }) as unknown as ArtworkObjectLayer;

function board(layers: ArtworkLayoutItem['layers']): ArtworkLayoutItem {
  return {
    id: 'layout-1',
    name: 'layout-1',
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    layers,
  };
}

const qrcode = (id: string, link: boolean) => {
  const layer = createDefaultArtworkQrcodeLayer({ id, x: 0, y: 0, zCoordinate: 1 });
  layer.qrcode.personalize = { enabled: link, link, uploadImage: false };
  return layer;
};

describe('usePersonalizeLayerSwitch', () => {
  it('lists personalizable QR codes beside dynamic media, so a dynamic image can switch to one', () => {
    const { result } = renderHook(() =>
      usePersonalizeLayerSwitch(
        board([dynamicImage('img'), qrcode('qr', true), qrcode('qr-plain', false)]),
        'img',
      ),
    );
    expect(result.current.layers.map((layer) => layer.id)).toEqual(['qr', 'img']);
  });

  it('lists text, dynamic/placeholder image and vector layers only, topmost first', () => {
    const { result } = renderHook(() =>
      usePersonalizeLayerSwitch(
        board([dynamicImage('img'), object('obj'), image('plain'), text('txt'), vector('vec')]),
        'img',
      ),
    );
    expect(result.current.layers.map((layer) => layer.id)).toEqual(['vec', 'txt', 'img']);
    expect(result.current.index).toBe(2);
  });

  it('includes layers nested inside groups and skips hidden ones', () => {
    const { result } = renderHook(() =>
      usePersonalizeLayerSwitch(
        board([
          dynamicImage('hidden', { hidden: true }),
          group('g', [dynamicImage('inner'), text('deep')]),
        ]),
        'inner',
      ),
    );
    expect(result.current.layers.map((layer) => layer.id)).toEqual(['deep', 'inner']);
    expect(result.current.current?.id).toBe('inner');
  });
});
