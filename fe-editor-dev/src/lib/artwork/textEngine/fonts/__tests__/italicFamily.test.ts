import { describe, expect, it } from 'vitest';
import { getFontEntry } from '@/stores/artwork/fontRegistryStore';
import { italicFamily, uprightFamilyOf } from '../italicFamily';
import { registerCatalogItalic } from '../providers/fontCatalogProvider';

const font = {
  id: 'playfair-display',
  family: 'Playfair Display',
  category: 'serif' as const,
  weights: [400, 700],
  subset: 'latin',
};

describe('italic families', () => {
  it('name the italic of a family and read it back', () => {
    expect(italicFamily('Playfair Display')).toBe('Playfair Display Italic');
    expect(uprightFamilyOf('Playfair Display Italic')).toBe('Playfair Display');
    expect(uprightFamilyOf('Playfair Display')).toBeNull();
  });

  it('serve the italic faces of a catalog font', () => {
    const entry = registerCatalogItalic({ ...font, hasItalic: true }, 'Playfair Display Italic');
    expect(entry.family).toBe('Playfair Display Italic');
    expect(entry.faces.map((face) => face.url)).toEqual([
      'https://cdn.jsdelivr.net/fontsource/fonts/playfair-display@latest/latin-400-italic.ttf',
      'https://cdn.jsdelivr.net/fontsource/fonts/playfair-display@latest/latin-700-italic.ttf',
    ]);
    expect(getFontEntry('Playfair Display Italic')).toBe(entry);
  });

  it('fall back to the upright faces of a font without italics', () => {
    const entry = registerCatalogItalic(
      { ...font, id: 'anton', family: 'Anton', weights: [400], hasItalic: false },
      'Anton Italic',
    );
    expect(entry.faces[0].url).toContain('latin-400-normal.ttf');
  });
});
