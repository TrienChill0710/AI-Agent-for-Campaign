import { beforeEach, describe, expect, it } from 'vitest';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { layerUI } from '@/components/artwork/editor/layerKinds';
import { selectActivePropertyPanel, useArtworkEditorStore } from '@/stores/artworkEditorStore';
import {
  patchQrcodePersonalize,
  patchQrcodeStyle,
  setQrcodeContent,
  setQrcodeIcon,
} from '@makeit-pod/core/artwork/layers/qrcode/commands';
import {
  createDefaultArtworkQrcodeLayer,
  DEFAULT_QRCODE_CONFIG,
  MAX_QRCODE_CONTENT_LENGTH,
} from '@makeit-pod/core/artwork/layers/qrcode/defaults';
import {
  QrCornerStyle,
  QrDotStyle,
  QrIconFrame,
  QrIconKind,
  QrPresetIcon,
  QrShapeStyle,
} from '@makeit-pod/core/artwork/layers/qrcode/engine/qrcode.enum';
import { qrcodeLayerDefinition } from '@makeit-pod/core/artwork/layers/qrcode/definition';
import {
  createDefaultQrIcon,
  createQrLibraryIcon,
  createQrUploadIcon,
} from '@makeit-pod/core/artwork/layers/qrcode/icons';
import {
  normalizeArtworkQrcodeLayer,
  parseQrcodeConfig,
} from '@makeit-pod/core/artwork/layers/qrcode/normalize';
import { qrcodeLayerToApiConfig } from '@makeit-pod/core/artwork/layers/qrcode/serialize';
import {
  type ArtworkQrcodeLayer,
  isArtworkQrcodeLayer,
} from '@makeit-pod/core/artwork/layers/qrcode/schema';

function layout(id: string): ArtworkLayoutItem {
  return {
    id,
    name: id,
    xCoordinate: 0,
    yCoordinate: 0,
    width: 600,
    height: 400,
    zCoordinate: 1,
    hidden: false,
    locked: false,
    background: { ...DEFAULT_LAYOUT_BACKGROUND },
  };
}

const store = () => useArtworkEditorStore.getState();

function findQrcode(layerId: string): ArtworkQrcodeLayer {
  const item = store().layoutItems.find((l) => l.id === 'layout-1');
  const layer = item?.layers?.find((l) => (l as { id?: string }).id === layerId);
  if (!isArtworkQrcodeLayer(layer)) throw new Error('qrcode layer not found');
  return layer;
}

/** Adds a QR code the way the Element menu does: the layer UI's `insert.create`. */
function addQrcode(placement = { x: 5, y: 6, width: 120, height: 90 }): string {
  const board = store().layoutItems[0];
  const create = layerUI.qrcode.insert?.create;
  if (!create) throw new Error('qrcode has no insert entry');
  const id = store().addLayer('layout-1', create(board, placement));
  if (!id) throw new Error('failed to create qrcode layer');
  return id;
}

const edit = (id: string, command: (layer: ArtworkQrcodeLayer) => ArtworkQrcodeLayer) =>
  store().updateLayer('layout-1', id, command);

beforeEach(() => {
  store().hydrate({
    layoutItems: [layout('layout-1')],
    activeLayoutId: 'layout-1',
    selectedLayoutIds: ['layout-1'],
  });
});

describe('inserting a QR code', () => {
  it('adds a square QRCODE layer with the default config and selects it', () => {
    const id = addQrcode();
    const layer = findQrcode(id);
    expect([layer.xCoordinate, layer.yCoordinate]).toEqual([5, 6]);
    // The placement box's width drives both sides.
    expect([layer.width, layer.height]).toEqual([120, 120]);
    expect(layer.qrcode).toEqual(DEFAULT_QRCODE_CONFIG);
    expect(store().primarySelectedLayerId).toBe(id);
  });
});

describe('QR code commands through updateLayer', () => {
  it('sets trimmed, clamped content and ignores empty text', () => {
    const id = addQrcode();
    edit(id, (layer) => setQrcodeContent(layer, '  https://a.b  '));
    expect(findQrcode(id).qrcode.content).toBe('https://a.b');
    edit(id, (layer) => setQrcodeContent(layer, '   '));
    expect(findQrcode(id).qrcode.content).toBe('https://a.b');
    edit(id, (layer) => setQrcodeContent(layer, 'x'.repeat(MAX_QRCODE_CONTENT_LENGTH + 50)));
    expect(findQrcode(id).qrcode.content).toHaveLength(MAX_QRCODE_CONTENT_LENGTH);
  });

  it('patches one style section without touching the others', () => {
    const id = addQrcode();
    edit(id, (layer) => patchQrcodeStyle(layer, 'dots', { type: QrDotStyle.CLASSY }));
    edit(id, (layer) => patchQrcodeStyle(layer, 'shape', { type: QrShapeStyle.CIRCLE }));
    const { qrcode } = findQrcode(id);
    expect(qrcode.dots).toEqual({ type: QrDotStyle.CLASSY, color: '#000000', opacity: 100 });
    expect(qrcode.shape).toEqual({ type: QrShapeStyle.CIRCLE });
    expect(qrcode.outerCorner).toEqual(DEFAULT_QRCODE_CONFIG.outerCorner);
  });

  it('sets and removes the icon, and toggles personalize flags', () => {
    const id = addQrcode();
    const star = {
      kind: QrIconKind.PRESET,
      preset: QrPresetIcon.STAR,
      color: '#E4E4E7',
      opacity: 100,
    } as const;
    edit(id, (layer) => setQrcodeIcon(layer, star));
    expect(findQrcode(id).qrcode.icon).toEqual(star);
    edit(id, (layer) => setQrcodeIcon(layer, null));
    expect(findQrcode(id).qrcode.icon).toBeNull();
    edit(id, (layer) => patchQrcodePersonalize(layer, { link: true }));
    expect(findQrcode(id).qrcode.personalize).toEqual({
      enabled: true,
      link: true,
      uploadImage: false,
    });
    edit(id, (layer) => patchQrcodePersonalize(layer, { uploadImage: true }));
    edit(id, (layer) => patchQrcodePersonalize(layer, { link: false }));
    expect(findQrcode(id).qrcode.personalize.enabled).toBe(true);
    edit(id, (layer) => patchQrcodePersonalize(layer, { uploadImage: false }));
    expect(findQrcode(id).qrcode.personalize).toEqual({
      enabled: false,
      link: false,
      uploadImage: false,
    });
  });

  it('keeps options saved under an off master switch off, and derives `enabled`', () => {
    const parse = (personalize: unknown) => parseQrcodeConfig({ personalize }).personalize;
    expect(parse({ enabled: false, link: true, uploadImage: true })).toEqual({
      enabled: false,
      link: false,
      uploadImage: false,
    });
    expect(parse({ enabled: true, link: false, uploadImage: true })).toEqual({
      enabled: true,
      link: false,
      uploadImage: true,
    });
    // Master switch on with no option chosen: nothing for buyers to change.
    expect(parse({ enabled: true, link: false, uploadImage: false }).enabled).toBe(false);
  });

  it('falls back to the star when the pattern used as its icon is deleted', () => {
    const id = addQrcode();
    const url = 'https://cdn.example.com/media/logo.png';
    const upload = createQrUploadIcon({
      name: 'Logo',
      src: url,
      artworkAssetId: 42,
      naturalWidth: 10,
      naturalHeight: 10,
      tintable: false,
      color: '#E4E4E7',
      opacity: 100,
    });
    edit(id, (layer) => setQrcodeIcon(layer, upload));
    expect(qrcodeLayerDefinition.patternImages(findQrcode(id))).toEqual([{ url, name: 'Logo' }]);

    store().clearPatternImage('https://cdn.example.com/media/other.png');
    expect(findQrcode(id).qrcode.icon).toEqual(upload);
    store().clearPatternImage(url);
    expect(findQrcode(id).qrcode.icon).toEqual(createDefaultQrIcon());
  });

  it('undoes an edit as one step', () => {
    const id = addQrcode();
    store().commitCanvas();
    edit(id, (layer) => patchQrcodeStyle(layer, 'dots', { color: '#FF0000' }));
    store().commitCanvas();
    store().undo();
    expect(findQrcode(id).qrcode.dots.color).toBe('#000000');
  });
});

describe('qrcode property panel routing', () => {
  it('opens the qrcode panel for a selected QR layer', () => {
    addQrcode();
    expect(selectActivePropertyPanel(store())).toBe('qrcode');
  });
});

describe('normalizeArtworkQrcodeLayer', () => {
  it('falls back to defaults for missing or invalid config', () => {
    const layer = normalizeArtworkQrcodeLayer({
      config: { qrcode: { dots: { type: 'bogus', color: 7 }, icon: { kind: 'upload' } } },
    });
    expect(layer.type).toBe('QRCODE');
    expect(layer.qrcode.dots).toEqual(DEFAULT_QRCODE_CONFIG.dots);
    expect(layer.qrcode.icon).toBeNull();
    expect(layer.qrcode.content).toBe(DEFAULT_QRCODE_CONFIG.content);
  });

  it('drops the background colour saved by older codes', () => {
    const { qrcode } = normalizeArtworkQrcodeLayer({
      config: { qrcode: { shape: { type: 'circle', color: '#FFFFFF', opacity: 100 } } },
    });
    expect(qrcode.shape).toEqual({ type: QrShapeStyle.CIRCLE });
  });

  it('reads the saved string values into the style and icon enums', () => {
    // Raw values as stored in `config.qrcode`; enum values must never drift from them.
    const { qrcode } = normalizeArtworkQrcodeLayer({
      config: {
        qrcode: {
          shape: { type: 'circle' },
          dots: { type: 'extra-rounded' },
          outerCorner: { type: 'leaf' },
          innerCorner: { type: 'dot' },
          icon: { kind: 'preset', preset: 'rounded-square' },
        },
      },
    });
    expect(qrcode.shape.type).toBe(QrShapeStyle.CIRCLE);
    expect(qrcode.dots.type).toBe(QrDotStyle.EXTRA_ROUNDED);
    expect(qrcode.outerCorner.type).toBe(QrCornerStyle.LEAF);
    expect(qrcode.innerCorner.type).toBe(QrCornerStyle.DOT);
    expect(qrcode.icon).toMatchObject({
      kind: QrIconKind.PRESET,
      preset: QrPresetIcon.ROUNDED_SQUARE,
    });
  });

  it('round-trips a library vector icon and drops one without an asset id', () => {
    const base = normalizeArtworkQrcodeLayer({ config: {} });
    const icon = createQrLibraryIcon({
      name: 'Heart',
      src: 'https://cdn.example.com/media/heart.svg',
      assetId: 7,
      naturalWidth: 24,
      naturalHeight: 24,
      tintable: true,
      color: '#1188FF',
      opacity: 50,
    });
    const saved = qrcodeLayerToApiConfig({ ...base, qrcode: { ...base.qrcode, icon } });
    expect(normalizeArtworkQrcodeLayer({ config: saved }).qrcode.icon).toEqual(icon);

    const broken = normalizeArtworkQrcodeLayer({
      config: { qrcode: { icon: { kind: 'library', src: 'a.svg' } } },
    });
    expect(broken.qrcode.icon).toBeNull();
  });
});

describe('icon copies', () => {
  it('never shares the crop between the set icon, the layer and the saved config', () => {
    const crop = { frame: QrIconFrame.CIRCLE, scale: 1, offsetX: 0, offsetY: 0 };
    const icon = createQrUploadIcon({
      name: 'Logo',
      src: 'https://cdn.example.com/logo.png',
      naturalWidth: 10,
      naturalHeight: 10,
      tintable: false,
      color: '#E4E4E7',
      opacity: 100,
      crop,
    });
    const layer = setQrcodeIcon(
      createDefaultArtworkQrcodeLayer({ x: 0, y: 0, zCoordinate: 0 }),
      icon,
    );
    const stored = layer.qrcode.icon;
    const saved = (qrcodeLayerToApiConfig(layer).qrcode as ArtworkQrcodeLayer['qrcode']).icon;
    if (stored?.kind !== QrIconKind.UPLOAD || saved?.kind !== QrIconKind.UPLOAD) {
      throw new Error('expected upload icons');
    }
    expect(stored.crop).toEqual(icon.crop);
    expect(stored.crop).not.toBe(icon.crop);
    expect(saved.crop).toEqual(stored.crop);
    expect(saved.crop).not.toBe(stored.crop);
  });
});
