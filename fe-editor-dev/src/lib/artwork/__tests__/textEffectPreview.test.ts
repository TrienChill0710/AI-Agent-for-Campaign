import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearTextEffectPreview,
  getTextEffectPreview,
  getTextEffectPreviewVersion,
  subscribeAnyTextEffectPreview,
  updateTextEffectPreview,
  withTextEffectPreview,
  type ArtworkTextEffectKind,
} from '@/lib/artwork/textEffectPreview';
import { createDefaultArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/defaults';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';

const KINDS: ArtworkTextEffectKind[] = ['stroke', 'shadow', 'pattern'];
const SEEDED_IDS = ['solo', 'child', 'sibling', 'emitter'];

function textLayer(id: string) {
  return { ...createDefaultArtworkTextLayer({ x: 0, y: 0, zCoordinate: 1 }), id };
}

function objectLayer(id: string, layers: ArtworkObjectLayer['layers']): ArtworkObjectLayer {
  return {
    id,
    type: 'OBJECT',
    mode: 'object',
    xCoordinate: 0,
    yCoordinate: 0,
    width: 200,
    height: 200,
    naturalWidth: 200,
    naturalHeight: 200,
    zCoordinate: 1,
    rotation: 0,
    opacity: 100,
    transform: { flipX: false, flipY: false },
    layers,
  };
}

afterEach(() => {
  for (const id of SEEDED_IDS) {
    for (const kind of KINDS) clearTextEffectPreview(id, kind);
  }
});

describe('withTextEffectPreview', () => {
  it('returns the same layer reference when nothing is previewed', () => {
    const layer = textLayer('solo');
    expect(withTextEffectPreview(layer)).toBe(layer);
  });

  it('overlays only the previewed keys and leaves the source layer untouched', () => {
    const layer = textLayer('solo');
    updateTextEffectPreview('solo', 'shadow', { offset: 91 });

    const merged = withTextEffectPreview(layer);

    expect(merged).not.toBe(layer);
    expect(merged.shadow.offset).toBe(91);
    expect(merged.shadow.blur).toBe(layer.shadow.blur);
    expect(merged.shadow.style).toBe(layer.shadow.style);
    expect(layer.shadow.offset).not.toBe(91);
  });

  it('merges every effect kind at once', () => {
    const layer = textLayer('solo');
    updateTextEffectPreview('solo', 'stroke', { weight: 7 });
    updateTextEffectPreview('solo', 'shadow', { blur: 33 });
    updateTextEffectPreview('solo', 'pattern', { scale: 250 });

    const merged = withTextEffectPreview(layer);

    expect(merged.stroke.weight).toBe(7);
    expect(merged.shadow.blur).toBe(33);
    expect(merged.pattern.scale).toBe(250);
  });

  it('rebuilds only the previewed child of an object layer', () => {
    const previewed = textLayer('child');
    const untouched = textLayer('sibling');
    const group = objectLayer('group', [previewed, untouched]);
    updateTextEffectPreview('child', 'shadow', { offset: 40 });

    const merged = withTextEffectPreview(group);

    expect(merged).not.toBe(group);
    expect(merged.layers[0]).not.toBe(previewed);
    expect(merged.layers[1]).toBe(untouched);
    expect((merged.layers[0] as ReturnType<typeof textLayer>).shadow.offset).toBe(40);
  });

  it('keeps the object reference when no descendant is previewed', () => {
    const group = objectLayer('group', [
      objectLayer('nested', [textLayer('child')]),
      textLayer('sibling'),
    ]);

    expect(withTextEffectPreview(group)).toBe(group);
  });

  it('reaches text nested several object levels deep', () => {
    const deep = textLayer('child');
    const group = objectLayer('group', [objectLayer('nested', [deep])]);
    updateTextEffectPreview('child', 'stroke', { weight: 9 });

    const merged = withTextEffectPreview(group);
    const nested = merged.layers[0] as ArtworkObjectLayer;

    expect((nested.layers[0] as ReturnType<typeof textLayer>).stroke.weight).toBe(9);
  });

  it('passes non-text layers straight through', () => {
    const starMap = createDefaultArtworkStarMapLayer({ id: 'solo', x: 0, y: 0, zCoordinate: 1 });
    expect(withTextEffectPreview(starMap)).toBe(starMap);
  });
});

describe('text effect preview subscriptions', () => {
  it('bumps the version on every update and on a clear that removes a value', () => {
    const start = getTextEffectPreviewVersion();

    updateTextEffectPreview('emitter', 'shadow', { offset: 10 });
    expect(getTextEffectPreviewVersion()).toBe(start + 1);

    updateTextEffectPreview('emitter', 'shadow', { blur: 20 });
    expect(getTextEffectPreviewVersion()).toBe(start + 2);

    clearTextEffectPreview('emitter', 'shadow');
    expect(getTextEffectPreviewVersion()).toBe(start + 3);
  });

  it('leaves the version alone when a clear has nothing to remove', () => {
    const start = getTextEffectPreviewVersion();
    clearTextEffectPreview('emitter', 'pattern');
    expect(getTextEffectPreviewVersion()).toBe(start);
  });

  it('notifies the global listener for any layer until it unsubscribes', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeAnyTextEffectPreview(listener);

    updateTextEffectPreview('emitter', 'shadow', { offset: 10 });
    updateTextEffectPreview('solo', 'pattern', { scale: 120 });
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    updateTextEffectPreview('emitter', 'shadow', { offset: 20 });
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('keeps per-layer previews isolated from each other', () => {
    updateTextEffectPreview('emitter', 'shadow', { offset: 10 });

    expect(getTextEffectPreview('emitter')?.shadow).toEqual({ offset: 10 });
    expect(getTextEffectPreview('solo')).toBeNull();
  });
});
