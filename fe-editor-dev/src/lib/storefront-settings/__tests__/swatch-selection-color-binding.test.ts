/**
 * `Check mark color` → the preview's selected chip.
 *
 * The setting was editable and saved but reached no preview element, so the
 * control gave feedback for a change nothing made. It is now bound to the
 * selected chip's border through `--chip-selection-color`; these tests pin that
 * binding and the fallback rules around it.
 */

import { describe, expect, it } from 'vitest';
import { SwatchSize, SwatchType } from '@/enums/storefront-settings.enum';
import { swatchStyleToCss } from '../swatch-style-to-css';

const PROPERTY = '--chip-selection-color';

/** Shape/size are fixed here — these tests are only about the colour. */
const css = (selectionColor?: string, opacity?: number) =>
  swatchStyleToCss(SwatchType.ROUND, SwatchSize.MEDIUM, 40, selectionColor, opacity) as Record<
    string,
    unknown
  >;

describe('swatchStyleToCss — selection colour', () => {
  it('exposes a chosen colour for the selected chip to paint', () => {
    expect(css('#EB2F96')[PROPERTY]).toBe('#EB2F96');
  });

  it('yields to the stylesheet token when the colour is untouched', () => {
    /* `#FFFFFF` is the spec default; a white border on the white form reads as
       no selection at all, so the token must stay in charge. */
    expect(css('#FFFFFF')[PROPERTY]).toBeUndefined();
  });

  it('treats a lowered alpha on the default colour as a real choice', () => {
    expect(css('#FFFFFF', 50)[PROPERTY]).toBe('#FFFFFF80');
  });

  it('bakes the alpha into a chosen colour', () => {
    expect(css('#EB2F96', 40)[PROPERTY]).toBe('#EB2F9666');
  });

  it('honours a zero alpha rather than discarding it', () => {
    expect(css('#EB2F96', 0)[PROPERTY]).toBe('#EB2F9600');
  });

  it('falls back to the token for a hostile or malformed value', () => {
    /* The boundary must never hand a non-hex through to a style attribute. */
    expect(css('#FFF')[PROPERTY]).toBeUndefined();
    expect(css('red')[PROPERTY]).toBeUndefined();
    expect(css('#FFFFFF;} body { display: none }')[PROPERTY]).toBeUndefined();
  });

  it('omits the property entirely when no colour is supplied', () => {
    expect(css()[PROPERTY]).toBeUndefined();
  });
});
