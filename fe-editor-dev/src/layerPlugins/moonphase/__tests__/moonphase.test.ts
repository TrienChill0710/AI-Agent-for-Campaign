import { describe, expect, it } from 'vitest';
import {
  addMoonphaseCustomStyle,
  moveCustomPhase,
  patchMoonphasePersonalize,
  removeCustomPhase,
  toggleMoonphaseStyle,
  updateMoonphaseCustomStyle,
} from '../data/commands';
import { createDefaultMoonphaseLayer, createMoonphaseLayerInBox } from '../data/defaults';
import { moonPhaseIndexOf, parseDmyDate } from '../data/engine/moonphase-date';
import { normalizeArtworkMoonphaseLayer } from '../data/normalize';
import { MOONPHASE_STYLE_FACET, moonphasePersonalization } from '../data/personalization';
import type { MoonphaseImage } from '../data/schema';
import { moonphaseLayerToApiConfig } from '../data/serialize';
import { MoonStyleId } from '../data/styles';

const layer = () => createDefaultMoonphaseLayer({ id: 'moonphase-1', x: 0, y: 0, zCoordinate: 1 });

const image = (id: number): MoonphaseImage => ({
  src: `https://cdn.test/${id}.png`,
  width: 512,
  height: 512,
  name: `phase-${id}.png`,
});

const images = (count: number) => Array.from({ length: count }, (_, index) => image(index + 1));

describe('moon phase of a date', () => {
  it.each([
    ['2026-01-01', 3],
    ['2026-01-03', 4],
    ['2026-01-10', 6],
    ['2026-01-18', 0],
    ['2026-01-26', 2],
    ['2026-03-03', 4],
    ['2026-07-14', 0],
    ['2026-11-09', 0],
  ])('%s is phase %i', (date, index) => {
    expect(moonPhaseIndexOf(date)).toBe(index);
  });

  it('reads DD/MM/YYYY and refuses impossible dates', () => {
    expect(parseDmyDate('25/05/2026')).toBe('2026-05-25');
    expect(parseDmyDate('31/02/2026')).toBeNull();
  });
});

describe('moonphase defaults', () => {
  it('inserts a square Light Moon filling the short side of the placement box', () => {
    const created = createMoonphaseLayerInBox({ x: 100, y: 100, width: 400, height: 300 });
    expect(created).toMatchObject({ xCoordinate: 150, yCoordinate: 100, width: 300, height: 300 });
    expect(created.moonphase).toMatchObject({
      date: '2026-01-01',
      style: MoonStyleId.LIGHT,
      personalize: {
        enabled: true,
        dateEnabled: true,
        styleEnabled: true,
        styles: [MoonStyleId.LIGHT],
      },
    });
  });
});

describe('moonphase styles', () => {
  it('keeps at least one style ticked', () => {
    const next = toggleMoonphaseStyle(layer(), MoonStyleId.LIGHT);
    expect(next.moonphase.personalize.styles).toEqual([MoonStyleId.LIGHT]);
  });

  it('refuses a custom style that has not 8 photos', () => {
    const withCustom = addMoonphaseCustomStyle(layer(), {
      id: 'custom-a',
      name: 'Untitled',
      images: images(6),
    });
    const next = toggleMoonphaseStyle(withCustom, 'custom-a');
    expect(next.moonphase.personalize.styles).toEqual([MoonStyleId.LIGHT]);
  });

  it('keeps the first 8 photos and unticks a style that loses one', () => {
    let next = addMoonphaseCustomStyle(layer(), {
      id: 'custom-a',
      name: 'Untitled',
      images: images(10),
    });
    expect(next.moonphase.customStyles[0].images).toHaveLength(8);
    next = toggleMoonphaseStyle(next, 'custom-a');
    expect(next.moonphase.personalize.styles).toEqual([MoonStyleId.LIGHT, 'custom-a']);
    next = updateMoonphaseCustomStyle(next, 'custom-a', (style) => removeCustomPhase(style, 0));
    expect(next.moonphase.personalize.styles).toEqual([MoonStyleId.LIGHT]);
  });

  it('moves a photo to another position', () => {
    const style = { id: 'custom-a', name: 'Untitled', images: images(3) };
    expect(moveCustomPhase(style, 0, 2).images.map((p) => p.name)).toEqual([
      'phase-2.png',
      'phase-3.png',
      'phase-1.png',
    ]);
  });
});

describe('moonphase personalization', () => {
  it('offers a date picker, and a style swatch only for 2 styles or more', () => {
    const one = layer();
    expect(moonphasePersonalization.options(one).map((option) => option.facet)).toEqual([
      'BASELINE',
    ]);
    const two = toggleMoonphaseStyle(one, MoonStyleId.BLOOD);
    const options = moonphasePersonalization.options(two);
    expect(options.map((option) => [option.facet, option.type])).toEqual([
      ['BASELINE', 'DATE_PICKER'],
      [MOONPHASE_STYLE_FACET, 'IMAGE_SWATCH'],
    ]);
    expect(options[1].swatches?.map((swatch) => swatch.value)).toEqual([
      MoonStyleId.LIGHT,
      MoonStyleId.BLOOD,
    ]);
  });

  it('turns personalization off only when both switches are off', () => {
    let next = patchMoonphasePersonalize(layer(), { dateEnabled: false });
    expect(moonphasePersonalization.enabled(next)).toBe(true);
    next = patchMoonphasePersonalize(next, { styleEnabled: false });
    expect(moonphasePersonalization.enabled(next)).toBe(false);
    expect(moonphasePersonalization.options(next)).toEqual([]);
  });

  it("applies the buyer's date and an offered style", () => {
    const two = toggleMoonphaseStyle(layer(), MoonStyleId.BLOOD);
    const applied = moonphasePersonalization.apply(two, {
      BASELINE: { date: '09/01/2026' },
      [MOONPHASE_STYLE_FACET]: { value: MoonStyleId.BLOOD },
    });
    expect(applied).toMatchObject({ moonphase: { date: '2026-01-09', style: MoonStyleId.BLOOD } });
    const refused = moonphasePersonalization.apply(two, {
      [MOONPHASE_STYLE_FACET]: { value: MoonStyleId.INK },
    });
    expect(refused).toBe(two);
  });
});

describe('moonphase save and load', () => {
  it('reads back what it saves', () => {
    let saved = addMoonphaseCustomStyle(layer(), {
      id: 'custom-a',
      name: 'Our moon',
      images: images(8),
    });
    saved = toggleMoonphaseStyle(saved, 'custom-a');
    const loaded = normalizeArtworkMoonphaseLayer({
      id: 7,
      type: 'MOONPHASE',
      xCoordinate: 10,
      yCoordinate: 20,
      width: 136,
      height: 136,
      rotation: 0,
      opacity: 100,
      zCoordinate: 1,
      config: moonphaseLayerToApiConfig(saved),
    } as never);
    expect(loaded.moonphase).toEqual(saved.moonphase);
  });

  it('falls back to defaults on a broken config', () => {
    const loaded = normalizeArtworkMoonphaseLayer({
      type: 'MOONPHASE',
      config: { moonphase: { date: 'nope', personalize: { styles: ['custom-x'] } } },
    } as never);
    expect(loaded.moonphase.date).toBe('2026-01-01');
    expect(loaded.moonphase.personalize.styles).toEqual([MoonStyleId.LIGHT]);
  });
});
