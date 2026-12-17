import { describe, expect, it } from 'vitest';

describe('textWarpKinds', () => {
  // The built-in warp UI lists the warps' effect sections, which load editor modules that
  // may reach the warp UI set again. Loading a section first must still give the set it.
  it('loads when an effect section is imported before the warp UI set', async () => {
    const circleSection = await import(
      '@/components/artwork/editor/panels/text/CircleEffectSection'
    );
    const { textWarpUI } = await import('@/components/artwork/editor/textWarpKinds');
    expect(textWarpUI.circle.EffectSection).toBe(circleSection.default);
  });
});
