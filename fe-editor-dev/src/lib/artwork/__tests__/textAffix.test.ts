import { describe, expect, it } from 'vitest';
import {
  hasActiveTextAffixes,
  withTextAffixes,
} from '@makeit-pod/core/artwork/layers/text/textAffix';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { createDefaultCircleWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/circle/circleDefaults';
import type { ArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/schema';

function makeLayer(content: Partial<ArtworkTextLayer['content']>): ArtworkTextLayer {
  const layer = createDefaultArtworkTextLayer({ x: 0, y: 0, zCoordinate: 1 });
  return { ...layer, content: { ...layer.content, text: 'Hello', ...content } };
}

describe('withTextAffixes', () => {
  it('composes prefix and suffix around the core text when enabled', () => {
    const layer = makeLayer({ prefixSuffixEnabled: true, prefix: 'Mr. ', suffix: '!' });
    expect(withTextAffixes(layer).content.text).toBe('Mr. Hello!');
  });

  it('keeps the core text and layer reference when the toggle is off', () => {
    const layer = makeLayer({ prefixSuffixEnabled: false, prefix: 'Mr. ', suffix: '!' });
    expect(hasActiveTextAffixes(layer)).toBe(false);
    expect(withTextAffixes(layer)).toBe(layer);
  });

  it('returns the same reference when both affixes are empty', () => {
    const layer = makeLayer({ prefixSuffixEnabled: true, prefix: '', suffix: '' });
    expect(withTextAffixes(layer)).toBe(layer);
  });

  it('applies to special text layers', () => {
    const base = makeLayer({ prefixSuffixEnabled: true, prefix: 'A', suffix: 'Z' });
    const layer: ArtworkTextLayer = {
      ...base,
      warp: { type: 'circle', payload: createDefaultCircleWarpPayload(50) },
    };
    expect(withTextAffixes(layer).content.text).toBe('AHelloZ');
  });

  it('composes only the present affix', () => {
    const onlyPrefix = makeLayer({ prefixSuffixEnabled: true, prefix: '#', suffix: '' });
    expect(withTextAffixes(onlyPrefix).content.text).toBe('#Hello');
    const onlySuffix = makeLayer({ prefixSuffixEnabled: true, prefix: '', suffix: ' 2026' });
    expect(withTextAffixes(onlySuffix).content.text).toBe('Hello 2026');
  });
});
