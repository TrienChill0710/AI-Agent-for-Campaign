import { beforeEach, describe, expect, it } from 'vitest';
import { selectPersonalizeMode } from '@/hooks/artwork/editor/useArtworkPersonalizeMode';
import { resolvePersonalizeMediaKind } from '@makeit-pod/core/personalization/personalizeLayer';
import { createDefaultArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/defaults';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { createDefaultArtworkQrcodeLayer } from '@makeit-pod/core/artwork/layers/qrcode/defaults';

const store = () => useArtworkEditorStore.getState();

function layout(overrides: Partial<ArtworkLayoutItem> & { id: string }): ArtworkLayoutItem {
  return {
    name: overrides.id,
    xCoordinate: 0,
    yCoordinate: 0,
    width: 500,
    height: 500,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
    ...overrides,
  };
}

const imageLayer = (id: string, config?: Record<string, unknown>) => ({
  ...createDefaultArtworkImageLayer({ x: 0, y: 0, zCoordinate: 1 }),
  id,
  config,
});

const vectorLayer = (id: string, config?: Record<string, unknown>) =>
  createDefaultArtworkVectorLayer({ id, x: 0, y: 0, zCoordinate: 1, config });

const qrcodeLayer = (id: string, enabled: boolean) => {
  const layer = createDefaultArtworkQrcodeLayer({ id, x: 0, y: 0, zCoordinate: 1 });
  layer.qrcode.personalize = { enabled, link: enabled, uploadImage: false };
  return layer;
};

describe('resolvePersonalizeMediaKind', () => {
  it('maps dynamic and placeholder flags per media type', () => {
    expect(resolvePersonalizeMediaKind(imageLayer('i1', { dynamic: true }))).toBe('dynamic-image');
    expect(resolvePersonalizeMediaKind(imageLayer('i2', { placeholder: true }))).toBe(
      'image-placeholder',
    );
    expect(resolvePersonalizeMediaKind(vectorLayer('v1', { dynamic: true }))).toBe(
      'dynamic-vector',
    );
    expect(resolvePersonalizeMediaKind(vectorLayer('v2', { placeholder: true }))).toBe(
      'vector-placeholder',
    );
  });

  it('returns null for plain media and non-media layers', () => {
    expect(resolvePersonalizeMediaKind(imageLayer('i3'))).toBeNull();
    expect(
      resolvePersonalizeMediaKind(createDefaultArtworkTextLayer({ x: 0, y: 0, zCoordinate: 1 })),
    ).toBeNull();
  });
});

describe('selectPersonalizeMode', () => {
  beforeEach(() => {
    store().hydrate({
      layoutItems: [
        layout({
          id: 'layout-1',
          layers: [
            imageLayer('img', { dynamic: true }),
            imageLayer('plain'),
            vectorLayer('vec', { placeholder: true }),
            qrcodeLayer('qr', true),
            qrcodeLayer('qr-2', true),
            qrcodeLayer('qr-plain', false),
          ],
        }),
      ],
      activeLayoutId: 'layout-1',
      selectedLayoutIds: ['layout-1'],
    });
  });

  it('is inactive on the design tab', () => {
    store().selectLayer('layout-1', 'img', 'image');
    expect(selectPersonalizeMode(store())).toBeNull();
  });

  it('activates for a dynamic image on the personalize tab', () => {
    store().selectLayer('layout-1', 'img', 'image');
    store().setPropertyPanelActiveTab('personalize');
    expect(selectPersonalizeMode(store())).toEqual({
      layoutId: 'layout-1',
      layerId: 'img',
      layerKind: 'image',
      mediaKind: 'dynamic-image',
    });
  });

  it('stays active while switching to another personalizable layer', () => {
    store().selectLayer('layout-1', 'img', 'image');
    store().setPropertyPanelActiveTab('personalize');
    store().selectLayer('layout-1', 'vec', 'vector');
    expect(store().propertyPanelActiveTab).toBe('personalize');
    expect(selectPersonalizeMode(store())).toEqual({
      layoutId: 'layout-1',
      layerId: 'vec',
      layerKind: 'vector',
      mediaKind: 'vector-placeholder',
    });
  });

  it('activates for a personalizable QR code and stays on while switching to another one', () => {
    store().selectLayer('layout-1', 'qr', 'qrcode');
    store().setPropertyPanelActiveTab('personalize');
    expect(selectPersonalizeMode(store())).toEqual({
      layoutId: 'layout-1',
      layerId: 'qr',
      layerKind: 'qrcode',
      mediaKind: null,
    });
    store().selectLayer('layout-1', 'qr-2', 'qrcode');
    expect(store().propertyPanelActiveTab).toBe('personalize');
    expect(selectPersonalizeMode(store())?.layerId).toBe('qr-2');
  });

  it('switches between a dynamic image and a QR code both ways', () => {
    store().selectLayer('layout-1', 'img', 'image');
    store().setPropertyPanelActiveTab('personalize');
    store().selectLayer('layout-1', 'qr', 'qrcode');
    expect(store().propertyPanelActiveTab).toBe('personalize');
    expect(selectPersonalizeMode(store())).toEqual({
      layoutId: 'layout-1',
      layerId: 'qr',
      layerKind: 'qrcode',
      mediaKind: null,
    });
    store().selectLayer('layout-1', 'img', 'image');
    expect(selectPersonalizeMode(store())?.mediaKind).toBe('dynamic-image');
  });

  it('stays inactive for a QR code without personalisation', () => {
    store().selectLayer('layout-1', 'qr-plain', 'qrcode');
    store().setPropertyPanelActiveTab('personalize');
    expect(selectPersonalizeMode(store())).toBeNull();
  });

  it('falls back to the design tab when a plain image is selected', () => {
    store().selectLayer('layout-1', 'img', 'image');
    store().setPropertyPanelActiveTab('personalize');
    store().selectLayer('layout-1', 'plain', 'image');
    expect(store().propertyPanelActiveTab).toBe('design');
    expect(selectPersonalizeMode(store())).toBeNull();
  });

  it('ends while the layer is hidden or locked', () => {
    store().selectLayer('layout-1', 'img', 'image');
    store().setPropertyPanelActiveTab('personalize');
    store().toggleLayerHidden('layout-1', 'img');
    expect(selectPersonalizeMode(store())).toBeNull();
    store().toggleLayerHidden('layout-1', 'img');
    expect(selectPersonalizeMode(store())).not.toBeNull();
    store().toggleLayerLocked('layout-1', 'img');
    expect(selectPersonalizeMode(store())).toBeNull();
  });

  it('ends when leaving to the design tab', () => {
    store().selectLayer('layout-1', 'img', 'image');
    store().setPropertyPanelActiveTab('personalize');
    store().setPropertyPanelActiveTab('design');
    expect(selectPersonalizeMode(store())).toBeNull();
  });
});
