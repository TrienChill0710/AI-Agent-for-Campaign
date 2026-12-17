import { describe, expect, it, vi } from 'vitest';
import { editModelOf } from '@/components/artwork/editor/textWarps/editModel';

vi.mock('@/lib/artwork/layerSet', async () =>
  (await import('@/textWarpPlugins/__tests__/pluginWarpsLayerSet')).layerSetModule(),
);
vi.mock('@/components/artwork/editor/textWarpKinds', async () =>
  (await import('@/textWarpPlugins/__tests__/pluginWarpsUI')).textWarpKindsModule(),
);

describe('editModelOf', () => {
  it('edits unwarped text as plain text', () => {
    expect(editModelOf('none')).toBe('plain');
  });

  it('keeps the built-in warps on their edit models', () => {
    expect(editModelOf('distort')).toBe('box');
    expect(editModelOf('wave')).toBe('live');
    expect(editModelOf('wrap')).toBe('box');
    expect(editModelOf('circle')).toBe('live');
  });

  it('edits a warp plugin by its frame model: envelope in a box, payload live', () => {
    expect(editModelOf('acme.bulge')).toBe('box');
    expect(editModelOf('acme.ring' as never)).toBe('live');
  });
});
