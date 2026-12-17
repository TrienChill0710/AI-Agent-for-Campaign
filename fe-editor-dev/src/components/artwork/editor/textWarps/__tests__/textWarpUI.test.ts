import { describe, expect, it } from 'vitest';
import { BUILTIN_LAYERS, createLayerSet } from '@makeit-pod/core/artwork/layers/layerSet';
import { BUILTIN_TEXT_WARPS } from '@makeit-pod/core/artwork/layers/text/warp/registry';
import {
  type ArtworkTextWarpUI,
  type BuiltinTextWarpUIByType,
  createTextWarpUISet,
  type TextWarpUIByType,
} from '@/components/artwork/editor/textWarps/textWarpUI';
import { acmeBulgeWarpDefinition } from '@/textWarpPlugins/acme.bulge/data/definition';
import { acmeBulgeWarpUI } from '@/textWarpPlugins/acme.bulge/ui';

const builtinWarps = createLayerSet({ ...BUILTIN_LAYERS }).textWarps;
const withBulge = createLayerSet(
  { ...BUILTIN_LAYERS },
  { textWarps: { ...BUILTIN_TEXT_WARPS, 'acme.bulge': acmeBulgeWarpDefinition } },
).textWarps;

const Nothing = () => null;

function ui<K extends keyof BuiltinTextWarpUIByType>(type: K): ArtworkTextWarpUI<K> {
  return { type, label: type, Icon: Nothing };
}

const everyBuiltin = {
  circle: ui('circle'),
  distort: ui('distort'),
  wave: ui('wave'),
  wrap: ui('wrap'),
} satisfies BuiltinTextWarpUIByType;

describe('createTextWarpUISet', () => {
  it('accepts one UI for every warp type of the set', () => {
    const set = createTextWarpUISet(withBulge, { ...everyBuiltin, 'acme.bulge': acmeBulgeWarpUI });

    expect(set['acme.bulge']?.label).toBe('Bulge');
    expect(set.wave.type).toBe('wave');
  });

  it('throws when a warp type of the set has no UI', () => {
    expect(() => createTextWarpUISet(withBulge, everyBuiltin)).toThrow('acme.bulge');
  });

  it('throws when a key does not match the type of its UI', () => {
    const swapped = { ...everyBuiltin, wave: ui('wrap') };

    expect(() => createTextWarpUISet(builtinWarps, swapped as unknown as TextWarpUIByType)).toThrow(
      'wave',
    );
  });

  it('throws for a UI whose warp type the set does not have', () => {
    expect(() =>
      createTextWarpUISet(builtinWarps, { ...everyBuiltin, 'acme.bulge': acmeBulgeWarpUI }),
    ).toThrow('acme.bulge');
  });

  it('types: every built-in warp needs a UI', () => {
    const { wrap: _missing, ...rest } = everyBuiltin;
    // @ts-expect-error wrap is a built-in warp, so its UI is required
    const incomplete: TextWarpUIByType = rest;
    expect(incomplete).toBeDefined();
  });
});
