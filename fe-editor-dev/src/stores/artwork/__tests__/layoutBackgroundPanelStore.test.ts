import { beforeEach, describe, expect, it } from 'vitest';
import { useLayoutBackgroundPanelStore } from '@/stores/artwork/layoutBackgroundPanelStore';

const store = () => useLayoutBackgroundPanelStore.getState();

beforeEach(() => {
  useLayoutBackgroundPanelStore.setState({ layoutId: null });
});

describe('useLayoutBackgroundPanelStore', () => {
  it('opens the panel for a layout', () => {
    store().toggle('layout-1');
    expect(store().layoutId).toBe('layout-1');
  });

  it('closes the panel when the same layout is toggled again', () => {
    store().toggle('layout-1');
    store().toggle('layout-1');
    expect(store().layoutId).toBeNull();
  });

  it('retargets the panel when another layout is toggled', () => {
    store().toggle('layout-1');
    store().toggle('layout-2');
    expect(store().layoutId).toBe('layout-2');
  });

  it('close clears the target', () => {
    store().toggle('layout-1');
    store().close();
    expect(store().layoutId).toBeNull();
  });
});
