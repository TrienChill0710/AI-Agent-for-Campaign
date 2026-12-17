import { describe, expect, it } from 'vitest';
import { WordsearchPickerGroup, WsMatrixCellState } from '../ui/panel/wordsearch-ui.enum';
import { WsFontSizeMode } from '@makeit-pod/core/artwork/layers/wordsearch/engine/wordsearch.enum';

describe('enum values stay byte-identical to persisted/legacy literals', () => {
  it('keeps persisted and storage-key values', () => {
    expect(WsFontSizeMode.AUTO).toBe('auto');
    expect(JSON.stringify({ fontSize: WsFontSizeMode.AUTO })).toBe('{"fontSize":"auto"}');
    expect(`makeit_recent_wordsearch_${WordsearchPickerGroup.SHAPE}`).toBe(
      'makeit_recent_wordsearch_shape',
    );
    expect(Object.values(WordsearchPickerGroup)).toEqual(['shape', 'style', 'highlight']);
    expect(Object.values(WsMatrixCellState)).toEqual(['selected', 'adding', 'removing', 'empty']);
  });
});
