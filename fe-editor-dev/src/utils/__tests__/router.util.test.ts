import { describe, expect, it } from 'vitest';
import { isFullscreenPage } from '@/utils/router.util';

describe('isFullscreenPage', () => {
  it('matches the bare mockup editor route', () => {
    expect(isFullscreenPage('/mockup/editor')).toBe(true);
  });

  it('matches the mockup editor detail route', () => {
    expect(isFullscreenPage('/mockup/editor/5')).toBe(true);
  });

  it('matches the artwork editor detail route', () => {
    expect(isFullscreenPage('/artwork/editor/42')).toBe(true);
  });

  it('does not match non-fullscreen routes', () => {
    expect(isFullscreenPage('/mockup')).toBe(false);
    expect(isFullscreenPage('/artwork')).toBe(false);
    expect(isFullscreenPage('/campaign')).toBe(false);
    expect(isFullscreenPage('/mockup/editorial')).toBe(false);
    expect(isFullscreenPage('/artwork/editorial')).toBe(false);
  });

  it('returns false for undefined or empty input', () => {
    expect(isFullscreenPage(undefined)).toBe(false);
    expect(isFullscreenPage('')).toBe(false);
  });
});
