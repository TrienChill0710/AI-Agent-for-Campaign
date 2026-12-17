import { beforeEach, describe, expect, it } from 'vitest';
import { ARTWORK_ONBOARDING_STORAGE_KEY } from '@/constants/editor.constants';
import { createToolOnboardingSeen } from '@/hooks/artwork/editor/toolOnboardingSeen';

const image = createToolOnboardingSeen(ARTWORK_ONBOARDING_STORAGE_KEY, 'image');
const vector = createToolOnboardingSeen(ARTWORK_ONBOARDING_STORAGE_KEY, 'vector');

beforeEach(() => {
  localStorage.clear();
});

describe('createToolOnboardingSeen', () => {
  it('reports a kind as unseen until it is marked seen', () => {
    expect(image.hasSeen('dynamic-image')).toBe(false);
    image.markSeen('dynamic-image');
    expect(image.hasSeen('dynamic-image')).toBe(true);
  });

  it('prefixes flags with the namespace so identical kinds do not clash', () => {
    image.markSeen('placeholder');
    expect(image.hasSeen('placeholder')).toBe(true);
    expect(vector.hasSeen('placeholder')).toBe(false);
    vector.markSeen('placeholder');
    expect(vector.hasSeen('placeholder')).toBe(true);
  });

  it('persists flags as an object under the shared storage key', () => {
    image.markSeen('dynamic-image');
    expect(JSON.parse(localStorage.getItem(ARTWORK_ONBOARDING_STORAGE_KEY) ?? '{}')).toEqual({
      'image-dynamic-image': true,
    });
  });
});
