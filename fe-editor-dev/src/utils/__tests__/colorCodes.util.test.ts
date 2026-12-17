import { describe, expect, it } from 'vitest';
import { cssColorCode, libraryWithCssColorCodes, withCssColorCodes } from '@/utils/colorCodes.util';

const API_CODES = [
  { hex: '#FF0000', opacity: 100 },
  { hex: '#00FF00', opacity: 50 },
  { hex: '#0000FF', opacity: 10 },
  { hex: '#FFFFFF', opacity: 0 },
];
const CSS_CODES = ['#FF0000', '#00FF0080', '#0000FF1a', '#FFFFFF00'];

describe('cssColorCode', () => {
  it('keeps an opaque hex as it is and adds the alpha of a translucent one', () => {
    expect(API_CODES.map(cssColorCode)).toEqual(CSS_CODES);
  });
});

describe('withCssColorCodes', () => {
  it("turns a collection's codes into CSS colours", () => {
    expect(withCssColorCodes({ id: 9444, colorCodes: API_CODES })).toEqual({
      id: 9444,
      colorCodes: CSS_CODES,
    });
  });

  it('leaves a record without codes untouched', () => {
    const record = { id: 1, name: 'Fonts' };
    expect(withCssColorCodes(record)).toBe(record);
  });
});

describe('libraryWithCssColorCodes', () => {
  it("turns a library's code rows and its collections' codes into CSS colours", () => {
    expect(
      libraryWithCssColorCodes({
        id: 9345,
        colorCodes: [API_CODES],
        collections: [{ id: 9444, colorCodes: API_CODES }],
      }),
    ).toEqual({
      id: 9345,
      colorCodes: [CSS_CODES],
      collections: [{ id: 9444, colorCodes: CSS_CODES }],
    });
  });
});
