import { describe, expect, it } from 'vitest';
import { createDefaultArtworkQrcodeLayer } from '@makeit-pod/core/artwork/layers/qrcode/defaults';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import { createDefaultArtworkWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/defaults';
import { createDefaultArtworkWordsearchLayer } from '@makeit-pod/core/artwork/layers/wordsearch/defaults';
import type {
  CampaignOption,
  OptionSourceBindingFacet,
} from '@makeit-pod/core/personalization/options/types';
import { inputOptionFieldOf, optionPlanEntryOf } from '../fields/layerOptionFields';
import UrlOptionField from '../fields/UrlOptionField';
import WordListOptionField from '../fields/WordListOptionField';

const at = { x: 0, y: 0, zCoordinate: 1 };
const wordsearch = createDefaultArtworkWordsearchLayer({ ...at, id: 'ws' });
const wordcloud = createDefaultArtworkWordcloudLayer({ ...at, id: 'wc' });
const qrcode = (() => {
  const layer = createDefaultArtworkQrcodeLayer({ ...at, id: 'qr' });
  return {
    ...layer,
    qrcode: { ...layer.qrcode, personalize: { enabled: true, link: true, uploadImage: true } },
  };
})();

const option = (
  overrides: Partial<Pick<CampaignOption, 'origin' | 'type'>> & {
    facet?: OptionSourceBindingFacet | null;
  } = {},
): Pick<CampaignOption, 'origin' | 'type' | 'sourceBinding'> => {
  const { facet = 'BASELINE', ...rest } = overrides;
  return {
    origin: 'default',
    type: 'text_input',
    sourceBinding: facet ? { kind: 'ARTWORK_LAYER', artworkId: 150, facet } : null,
    ...rest,
  };
};

const formatOf = (...args: Parameters<typeof optionPlanEntryOf>) =>
  optionPlanEntryOf(...args)?.input.format ?? null;

describe('optionPlanEntryOf', () => {
  it('reads the input the source layer gives its text option', () => {
    expect(formatOf(wordsearch, option())).toBe('WORD_LIST');
    expect(formatOf(wordsearch, option({ type: 'text_area' }))).toBe('WORD_LIST');
    expect(formatOf(wordcloud, option())).toBe('WORD_LIST');
    expect(formatOf(qrcode, option())).toBe('URL');
    expect(optionPlanEntryOf(qrcode, option())?.facet).toBe('BASELINE');
  });

  it('gives none for free text, another facet or another option type', () => {
    expect(formatOf(createDefaultArtworkTextLayer({ ...at, id: 't' }), option())).toBeNull();
    expect(
      formatOf(qrcode, option({ type: 'image_upload', facet: 'PERSONALIZATION_UPLOAD' })),
    ).toBeNull();
    expect(formatOf(wordsearch, option({ facet: null }))).toBeNull();
    expect(formatOf(wordsearch, option({ type: 'dropdown' }))).toBeNull();
  });

  it('gives none for a custom option or a source not in the pages', () => {
    expect(formatOf(wordsearch, option({ origin: 'custom' }))).toBeNull();
    expect(formatOf(wordsearch, option({ origin: undefined }))).toBeNull();
    expect(formatOf(null, option())).toBeNull();
  });
});

describe('inputOptionFieldOf', () => {
  it('picks the field by the input format, whatever the kind', () => {
    expect(inputOptionFieldOf({ format: 'WORD_LIST', groups: [] })).toBe(WordListOptionField);
    expect(inputOptionFieldOf({ format: 'URL' })).toBe(UrlOptionField);
    expect(inputOptionFieldOf(undefined)).toBeNull();
  });
});
