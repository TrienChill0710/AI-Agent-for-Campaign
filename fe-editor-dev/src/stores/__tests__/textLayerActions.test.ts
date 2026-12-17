import { beforeEach, describe, expect, it } from 'vitest';
import {
  type ArtworkTextLayer,
  isArtworkTextLayer,
} from '@makeit-pod/core/artwork/layers/text/schema';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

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

function seed(layoutItems: ArtworkLayoutItem[], activeLayoutId = layoutItems[0]?.id ?? '') {
  useArtworkEditorStore.getState().hydrate({
    layoutItems,
    activeLayoutId,
    selectedLayoutIds: activeLayoutId ? [activeLayoutId] : [],
  });
}

const store = () => useArtworkEditorStore.getState();

function findText(layoutId: string, layerId: string): ArtworkTextLayer {
  const item = store().layoutItems.find((l) => l.id === layoutId);
  const layer = item?.layers?.find((l) => (l as { id?: string }).id === layerId);
  if (!layer || !isArtworkTextLayer(layer as never)) {
    throw new Error('text layer not found');
  }
  return layer as ArtworkTextLayer;
}

function addText(layoutId = 'layout-1', x = 50, y = 50): string {
  const id = store().addTextLayer(layoutId, x, y);
  if (!id) throw new Error('failed to create text layer');
  return id;
}

beforeEach(() => {
  seed([layout({ id: 'layout-1', name: 'Layout #1' })]);
});

describe('updateTextContent', () => {
  it('merges the content patch onto the target layer', () => {
    const id = addText();
    store().updateTextContent('layout-1', id, { text: 'Hello world' });
    expect(findText('layout-1', id).content.text).toBe('Hello world');
  });
});

describe('updateTextFont', () => {
  it('merges a font subset without dropping siblings', () => {
    const id = addText();
    const before = findText('layout-1', id).font;
    store().updateTextFont('layout-1', id, { family: 'Roboto', weight: 700 });
    const font = findText('layout-1', id).font;
    expect(font.family).toBe('Roboto');
    expect(font.weight).toBe(700);
    expect(font.size).toBe(before.size); // untouched
  });
});

describe('updateTextLayout', () => {
  it('merges a layout subset (align, lineHeight, letterSpacing)', () => {
    const id = addText();
    const before = findText('layout-1', id).layout;
    store().updateTextLayout('layout-1', id, {
      align: 'center',
      lineHeight: 1.5,
      letterSpacing: 2,
    });
    const lay = findText('layout-1', id).layout;
    expect(lay.align).toBe('center');
    expect(lay.lineHeight).toBe(1.5);
    expect(lay.letterSpacing).toBe(2);
    expect(lay.mode).toBe(before.mode); // untouched
  });
});

describe('updateLayerTransform (text)', () => {
  it('toggles flipX/flipY independently', () => {
    const id = addText();
    store().updateLayerTransform('layout-1', id, { flipX: true });
    expect(findText('layout-1', id).transform).toEqual({ flipX: true, flipY: false });
    store().updateLayerTransform('layout-1', id, { flipY: true });
    expect(findText('layout-1', id).transform).toEqual({ flipX: true, flipY: true });
  });
});

describe('updateTextBounds', () => {
  it('merges size/rotation/opacity onto the target layer', () => {
    const id = addText();
    store().updateTextBounds('layout-1', id, {
      width: 250,
      height: 80,
      rotation: 15,
      opacity: 70,
    });
    expect(findText('layout-1', id)).toMatchObject({
      width: 250,
      height: 80,
      rotation: 15,
      opacity: 70,
    });
  });
});

describe('updateTextFill', () => {
  it('merges a fill subset (color, colorMode) without dropping the gradient', () => {
    const id = addText();
    const before = findText('layout-1', id).fill;
    store().updateTextFill('layout-1', id, { color: '#FF0000', colorMode: 'gradient' });
    const fill = findText('layout-1', id).fill;
    expect(fill.color).toBe('#FF0000');
    expect(fill.colorMode).toBe('gradient');
    expect(fill.gradient).toEqual(before.gradient); // untouched
  });
});

describe('updateTextStroke', () => {
  it('enables the stroke and merges weight/color', () => {
    const id = addText();
    expect(findText('layout-1', id).stroke.enabled).toBe(false);
    store().updateTextStroke('layout-1', id, { enabled: true, weight: 3, color: '#00FF00' });
    const stroke = findText('layout-1', id).stroke;
    expect(stroke.enabled).toBe(true);
    expect(stroke.weight).toBe(3);
    expect(stroke.color).toBe('#00FF00');
  });
});

describe('updateTextShadow', () => {
  it('enables the shadow and merges offset/blur/angle', () => {
    const id = addText();
    expect(findText('layout-1', id).shadow.enabled).toBe(false);
    store().updateTextShadow('layout-1', id, { enabled: true, offset: 24, blur: 6, angle: 90 });
    const shadow = findText('layout-1', id).shadow;
    expect(shadow.enabled).toBe(true);
    expect(shadow.offset).toBe(24);
    expect(shadow.blur).toBe(6);
    expect(shadow.angle).toBe(90);
  });
});

describe('updateTextPattern', () => {
  it('enables the pattern and merges style/scale', () => {
    const id = addText();
    expect(findText('layout-1', id).pattern.enabled).toBe(false);
    store().updateTextPattern('layout-1', id, { enabled: true, scale: 150 });
    const pattern = findText('layout-1', id).pattern;
    expect(pattern.enabled).toBe(true);
    expect(pattern.scale).toBe(150);
  });
});

describe('text layer isolation', () => {
  it('updates only the matching layer id', () => {
    const a = addText('layout-1', 10, 10);
    const b = addText('layout-1', 20, 20);
    store().updateTextContent('layout-1', a, { text: 'A only' });
    expect(findText('layout-1', a).content.text).toBe('A only');
    expect(findText('layout-1', b).content.text).not.toBe('A only');
  });
});

describe('text actions undo/redo', () => {
  it('undo reverts a fill change to the committed baseline', () => {
    const id = addText();
    store().commitCanvas(); // baseline
    const baseColor = findText('layout-1', id).fill.color;

    store().updateTextFill('layout-1', id, { color: '#123456' });
    store().commitCanvas();
    expect(findText('layout-1', id).fill.color).toBe('#123456');

    store().undo();
    expect(findText('layout-1', id).fill.color).toBe(baseColor);

    store().redo();
    expect(findText('layout-1', id).fill.color).toBe('#123456');
  });
});
