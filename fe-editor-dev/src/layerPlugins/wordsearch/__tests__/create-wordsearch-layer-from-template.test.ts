import { describe, expect, it } from 'vitest';
import { createWordsearchLayerFromTemplate } from '@makeit-pod/core/artwork/layers/wordsearch/create-wordsearch-layer-from-template';
import { WORDSEARCH_TEMPLATES } from '@makeit-pod/core/artwork/layers/wordsearch/templates';
import { wordsearchContentKey } from '../ui/bakeWordsearchContent';

describe('createWordsearchLayerFromTemplate', () => {
  // Prebaking a template on hover only helps if the inserted layer hits the same cache entry.
  it.each(WORDSEARCH_TEMPLATES)('$id bakes the same content wherever it is placed', (t) => {
    const a = createWordsearchLayerFromTemplate({ x: 0, y: 0, width: 400, height: 400 }, t.id);
    const b = createWordsearchLayerFromTemplate({ x: 37, y: 91, width: 250, height: 610 }, t.id);
    expect(wordsearchContentKey(b.wordsearch)).toBe(wordsearchContentKey(a.wordsearch));
  });

  it('falls back to the default layer for an unknown template', () => {
    const box = { x: 0, y: 0, width: 400, height: 400 };
    const layer = createWordsearchLayerFromTemplate(box, 'nope');
    expect(layer.type).toBe('WORDSEARCH');
    expect(layer.wordsearch.grid).not.toBeNull();
  });
});
