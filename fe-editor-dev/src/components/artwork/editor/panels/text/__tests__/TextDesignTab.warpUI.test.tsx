import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import TextDesignTab from '@/components/artwork/editor/panels/text/TextDesignTab';

// The Design tab takes each warp's own section and the variants of the shared sections
// from the warp UI set, so a warp plugin's controls show without changing the tab.

const warpType = vi.hoisted(() => ({ current: 'none' as string }));
const patternOn = vi.hoisted(() => ({ current: false }));

vi.mock('@/lib/artwork/layerSet', async () =>
  (await import('@/textWarpPlugins/__tests__/pluginWarpsLayerSet')).layerSetModule(),
);
vi.mock('@/components/artwork/editor/textWarpKinds', async () =>
  (await import('@/textWarpPlugins/__tests__/pluginWarpsUI')).textWarpKindsModule(),
);
vi.mock('@/hooks/artwork/editor/useSelectedArtworkTextSlice', () => ({
  useSelectedArtworkTextSlice: (select: (layer: unknown) => unknown) =>
    select({ warp: { type: warpType.current }, pattern: { enabled: patternOn.current } }),
}));
vi.mock('@/stores/artworkEditorStore', () => ({
  useArtworkEditorStore: (select: (state: unknown) => unknown) => select({ selectedLayers: [] }),
}));

// Each section renders as a paragraph naming it.
const marker = vi.hoisted(() => async (name: string) => {
  const { createElement } = await import('react');
  return { default: () => createElement('p', null, name) };
});
vi.mock('@/components/artwork/editor/panels/text/TransformSection', () => marker('Transform'));
vi.mock('@/components/artwork/editor/panels/shared/AppearancesSection', () =>
  marker('Appearances'),
);
vi.mock('@/components/artwork/editor/panels/text/ColorFillSection', () => marker('ColorFill'));
vi.mock('@/components/artwork/editor/panels/text/StrokeSection', () => marker('Stroke'));
vi.mock('@/components/artwork/editor/panels/text/ShadowSection', () => marker('Shadow'));
vi.mock('@/components/artwork/editor/panels/text/PatternSection', () => marker('Pattern'));
vi.mock('@/components/artwork/editor/panels/text/StyleSection', async () => {
  const { createElement } = await import('react');
  return {
    default: ({ variant }: { variant?: string }) =>
      createElement('p', null, `Style:${variant ?? 'full'}`),
  };
});
vi.mock('@/components/artwork/editor/panels/text/CircleEffectSection', () =>
  marker('CircleEffect'),
);
vi.mock('@/components/artwork/editor/panels/text/DistortEffectSection', () =>
  marker('DistortEffect'),
);
vi.mock('@/components/artwork/editor/panels/text/WaveEffectSection', () => marker('WaveEffect'));
vi.mock('@/components/artwork/editor/panels/text/WrapEffectSection', () => marker('WrapEffect'));
vi.mock('@/textWarpPlugins/acme.bulge/ui/BulgeEffectSection', () => marker('BulgeEffect'));

function sections(type: string): string[] {
  warpType.current = type;
  render(<TextDesignTab />);
  return screen.getAllByRole('paragraph').map((p) => p.textContent ?? '');
}

beforeEach(() => {
  document.body.innerHTML = '';
  patternOn.current = false;
});

describe('TextDesignTab', () => {
  it('shows plain text with the full style section and pattern', () => {
    expect(sections('none')).toEqual([
      'Transform',
      'Appearances',
      'Style:full',
      'ColorFill',
      'Stroke',
      'Pattern',
      'Shadow',
    ]);
  });

  it('keeps each built-in warp on its own sections', () => {
    expect(sections('circle')).toEqual([
      'Transform',
      'Appearances',
      'Style:full',
      'ColorFill',
      'Stroke',
      'Shadow',
    ]);
    document.body.innerHTML = '';
    expect(sections('distort')).toEqual([
      'Transform',
      'Appearances',
      'Style:full',
      'ColorFill',
      'Stroke',
      'Pattern',
      'Shadow',
    ]);
    document.body.innerHTML = '';
    expect(sections('wave')).toContain('Style:full');
    expect(sections('wave')).not.toContain('WaveEffect');
  });

  // Circle has no pattern, but one set before the section was hidden must stay editable:
  // the export still prints it.
  it('shows the pattern section on Circle text that already has a pattern', () => {
    patternOn.current = true;
    expect(sections('circle')).toContain('Pattern');
  });

  it("shows a warp plugin's own section, with the default variants of the shared ones", () => {
    expect(sections('acme.bulge')).toEqual([
      'Transform',
      'Appearances',
      'BulgeEffect',
      'Style:font-only',
      'ColorFill',
      'Stroke',
      'Pattern',
      'Shadow',
    ]);
  });

  it('shows a warp plugin without a section of its own with the shared ones only', () => {
    expect(sections('acme.ring')).toEqual([
      'Transform',
      'Appearances',
      'Style:font-only',
      'ColorFill',
      'Stroke',
      'Pattern',
      'Shadow',
    ]);
  });
});
