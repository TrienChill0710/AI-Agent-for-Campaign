import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useIsSelectOnlyWhen } from '@/hooks/artwork/editor/useSharedLayerPickMode';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

const BOARD = { id: 'board', isCanvas: false, width: 500, height: 500, layers: [] };

const setSelectOnly = (on: boolean) =>
  act(() => useArtworkEditorStore.setState({ sharedLayerPickLayoutId: on ? 'board' : null }));

function renderCounting(isNeeded: boolean) {
  let renders = 0;
  const hook = renderHook(() => {
    renders += 1;
    return useIsSelectOnlyWhen(isNeeded);
  });
  return { ...hook, renders: () => renders };
}

describe('useIsSelectOnlyWhen', () => {
  beforeEach(() => {
    useArtworkEditorStore.setState({
      layoutItems: [BOARD] as never,
      sharedLayerPickLayoutId: null,
    });
  });

  it('follows the select-only canvas while needed', () => {
    const { result } = renderCounting(true);
    expect(result.current).toBe(false);

    setSelectOnly(true);
    expect(result.current).toBe(true);

    setSelectOnly(false);
    expect(result.current).toBe(false);
  });

  it('stays false without re-rendering while not needed', () => {
    const { result, renders } = renderCounting(false);
    const rendersBefore = renders();

    setSelectOnly(true);

    expect(result.current).toBe(false);
    expect(renders()).toBe(rendersBefore);
  });
});
