import { describe, expect, it } from 'vitest';
import { BUILTIN_LAYERS, createLayerSet } from '@makeit-pod/core/artwork/layers/layerSet';
import {
  type ArtworkLayerUI,
  type BuiltinLayerUIByKind,
  createLayerUISet,
  type LayerUIByKind,
} from '@/components/artwork/editor/layers/layerUI';

const layerSet = createLayerSet({ ...BUILTIN_LAYERS });

const Nothing = () => null;

function ui<K extends keyof BuiltinLayerUIByKind>(kind: K): ArtworkLayerUI<K> {
  return { kind, label: kind, icon: Nothing, CanvasItem: Nothing };
}

const everyKind = {
  text: ui('text'),
  image: ui('image'),
  vector: ui('vector'),
  object: ui('object'),
  starmap: ui('starmap'),
  crossword: ui('crossword'),
  qrcode: ui('qrcode'),
  wordsearch: ui('wordsearch'),
  wordcloud: ui('wordcloud'),
} satisfies BuiltinLayerUIByKind;

describe('createLayerUISet', () => {
  it('accepts one UI for every content kind of the layer set', () => {
    const set = createLayerUISet(layerSet, everyKind as LayerUIByKind);

    expect(set.starmap.kind).toBe('starmap');
  });

  it('throws when a kind of the layer set has no UI', () => {
    const { crossword: _missing, ...rest } = everyKind;

    expect(() => createLayerUISet(layerSet, rest as unknown as LayerUIByKind)).toThrow('crossword');
  });

  it('throws when a key does not match the kind of its UI', () => {
    const swapped = { ...everyKind, starmap: ui('crossword') };

    expect(() => createLayerUISet(layerSet, swapped as unknown as LayerUIByKind)).toThrow(
      'starmap',
    );
  });

  it('throws for a UI whose kind the layer set does not have', () => {
    const extra = { ...everyKind, 'acme.badge': { ...ui('text'), kind: 'acme.badge' } };

    expect(() => createLayerUISet(layerSet, extra as unknown as LayerUIByKind)).toThrow(
      'acme.badge',
    );
  });

  it('types: a set without the UI of a declared kind does not satisfy LayerUIByKind', () => {
    const { crossword: _missing, ...rest } = everyKind;
    // @ts-expect-error crossword is a declared kind, so its UI is required
    const incomplete: LayerUIByKind = rest;

    expect(incomplete).toBeDefined();
  });
});
