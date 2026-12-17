import { afterEach, describe, expect, it } from 'vitest';
import { getCachedMaskImage, loadMaskImageCached } from '@/lib/editor/warp/maskImageCache';

// T: warp bitmap renders must not be blocked by async mask decodes after the
// first render — the decoded mask element is cached by src so subsequent
// renders (e.g. right after a resize commit) run synchronously, which is what
// prevents the stale-frame flicker on resize of a warped print area.

const MASK_SRC_A = 'https://example.com/mask-a.png';
const MASK_SRC_B = 'https://example.com/mask-b.png';
const MASK_SRC_C = 'https://example.com/mask-c.png';
const MASK_SRC_D = 'https://example.com/mask-d.png';

type MockImageInstance = {
  crossOrigin: string;
  src: string;
  onload: (() => void) | null;
  onerror: (() => void) | null;
};

let instances: MockImageInstance[] = [];

function createMockImageClass() {
  return class MockImageElement {
    crossOrigin = '';
    src = '';
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    naturalWidth = 100;
    naturalHeight = 100;

    constructor() {
      instances.push(this);
    }
  };
}

function installMockImage() {
  instances = [];
  window.Image = createMockImageClass() as unknown as typeof Image;
}

function fireNextLoad() {
  instances.shift()?.onload?.();
}

function failNextLoad() {
  instances.shift()?.onerror?.();
}

const originalImage = window.Image;

afterEach(() => {
  window.Image = originalImage;
});

describe('loadMaskImageCached', () => {
  it('loads once and caches the decoded element by src', async () => {
    installMockImage();

    const firstPromise = loadMaskImageCached(MASK_SRC_A);
    expect(instances).toHaveLength(1);
    expect(getCachedMaskImage(MASK_SRC_A)).toBeNull();

    fireNextLoad();
    const firstResult = await firstPromise;

    expect(getCachedMaskImage(MASK_SRC_A)).toBe(firstResult);
  });

  it('returns the cached element without creating a new Image on subsequent calls', async () => {
    installMockImage();

    const firstPromise = loadMaskImageCached(MASK_SRC_B);
    fireNextLoad();
    const first = await firstPromise;

    const secondPromise = loadMaskImageCached(MASK_SRC_B);
    const second = await secondPromise;

    expect(instances).toHaveLength(0);
    expect(second).toBe(first);
    expect(getCachedMaskImage(MASK_SRC_B)).toBe(first);
  });

  it('shares one in-flight promise for concurrent loads of the same src', async () => {
    installMockImage();

    const first = loadMaskImageCached(MASK_SRC_C);
    const second = loadMaskImageCached(MASK_SRC_C);

    expect(instances).toHaveLength(1);

    fireNextLoad();
    const [firstResult, secondResult] = await Promise.all([first, second]);

    expect(secondResult).toBe(firstResult);
  });

  it('does not cache on error and allows a retry', async () => {
    installMockImage();

    const failing = loadMaskImageCached(MASK_SRC_D);
    failNextLoad();
    await expect(failing).rejects.toThrow('Failed to load image');

    expect(getCachedMaskImage(MASK_SRC_D)).toBeNull();

    const retry = loadMaskImageCached(MASK_SRC_D);
    fireNextLoad();
    await expect(retry).resolves.toBeDefined();
    expect(getCachedMaskImage(MASK_SRC_D)).toBeDefined();
  });
});
