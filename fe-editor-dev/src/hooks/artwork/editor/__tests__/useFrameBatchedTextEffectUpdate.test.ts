import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearTextEffectPreview, getTextEffectPreview } from '@/lib/artwork/textEffectPreview';
import { useFrameBatchedTextEffectUpdate } from '../useFrameBatchedTextEffectUpdate';

describe('useFrameBatchedTextEffectUpdate', () => {
  let nextFrameId: number;
  let frameCallbacks: Map<number, FrameRequestCallback>;

  const runNextFrame = (timestamp = performance.now()) => {
    const next = frameCallbacks.entries().next().value;
    if (!next) throw new Error('Expected a queued animation frame');
    const [frameId, callback] = next;
    frameCallbacks.delete(frameId);
    callback(timestamp);
  };

  beforeEach(() => {
    nextFrameId = 1;
    frameCallbacks = new Map();
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      const frameId = nextFrameId++;
      frameCallbacks.set(frameId, callback);
      return frameId;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((frameId) => {
      frameCallbacks.delete(frameId);
    });
  });

  afterEach(() => {
    for (const layerId of [
      'normal-shadow',
      'normal-pattern',
      'old-layer',
      'new-layer',
      'multi-a',
      'multi-b',
    ]) {
      clearTextEffectPreview(layerId, 'shadow');
      clearTextEffectPreview(layerId, 'pattern');
    }
    vi.restoreAllMocks();
  });

  it('merges normal-text patches into one transient preview per frame', () => {
    const onUpdate = vi.fn();
    const { result } = renderHook(() =>
      useFrameBatchedTextEffectUpdate({
        enabled: true,
        layerIds: ['normal-shadow'],
        kind: 'shadow',
        onUpdate,
      }),
    );

    act(() => {
      result.current.updateLive({ offset: 12 });
      result.current.updateLive({ blur: 80 });
    });

    expect(onUpdate).not.toHaveBeenCalled();
    act(() => runNextFrame());
    expect(getTextEffectPreview('normal-shadow')?.shadow).toEqual({ offset: 12, blur: 80 });
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('commits once and clears the transient preview after an interaction ends', () => {
    const onUpdate = vi.fn();
    const { result } = renderHook(() =>
      useFrameBatchedTextEffectUpdate({
        enabled: true,
        layerIds: ['normal-pattern'],
        kind: 'pattern',
        onUpdate,
      }),
    );

    act(() => result.current.updateLive({ scale: 180 }));
    act(() => runNextFrame());
    expect(getTextEffectPreview('normal-pattern')?.pattern).toEqual({ scale: 180 });

    act(() => result.current.updateLive({ scale: 240 }));
    act(() => {
      result.current.flush();
    });

    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenCalledWith({ scale: 240 });
    expect(getTextEffectPreview('normal-pattern')?.pattern).toEqual({ scale: 180 });

    act(() => runNextFrame());
    expect(getTextEffectPreview('normal-pattern')).toBeNull();
  });

  it('drops pending work from the previous layer when selection changes', () => {
    const onUpdate = vi.fn();
    const { result, rerender } = renderHook(
      ({ layerIds }) =>
        useFrameBatchedTextEffectUpdate({
          enabled: true,
          layerIds,
          kind: 'shadow',
          onUpdate,
        }),
      { initialProps: { layerIds: ['old-layer'] } },
    );

    act(() => result.current.updateLive({ offset: 90 }));
    act(() => rerender({ layerIds: ['new-layer'] }));
    expect(frameCallbacks.size).toBe(0);

    act(() => result.current.updateLive({ blur: 20 }));
    act(() => runNextFrame());
    expect(getTextEffectPreview('old-layer')).toBeNull();
    expect(getTextEffectPreview('new-layer')?.shadow).toEqual({ blur: 20 });

    act(() => result.current.flush());
    expect(onUpdate).toHaveBeenCalledOnce();
    expect(onUpdate).toHaveBeenCalledWith({ blur: 20 });
  });

  it('keeps special-text updates on the existing immediate path', () => {
    const onUpdate = vi.fn();
    const { result } = renderHook(() =>
      useFrameBatchedTextEffectUpdate({ enabled: false, onUpdate }),
    );

    act(() => result.current.updateLive({ scale: 180 }));

    expect(onUpdate).toHaveBeenCalledWith({ scale: 180 });
    expect(window.requestAnimationFrame).not.toHaveBeenCalled();
  });

  it('publishes one merged preview to every selected layer on the same frame', () => {
    const onUpdate = vi.fn();
    const { result } = renderHook(() =>
      useFrameBatchedTextEffectUpdate({
        enabled: true,
        layerIds: ['multi-a', 'multi-b'],
        kind: 'shadow',
        onUpdate,
      }),
    );

    act(() => {
      result.current.updateLive({ offset: 12 });
      result.current.updateLive({ blur: 80 });
    });

    expect(frameCallbacks.size).toBe(1);
    act(() => runNextFrame());

    expect(getTextEffectPreview('multi-a')?.shadow).toEqual({ offset: 12, blur: 80 });
    expect(getTextEffectPreview('multi-b')?.shadow).toEqual({ offset: 12, blur: 80 });
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('commits once and clears the preview on every selected layer', () => {
    const onUpdate = vi.fn();
    const { result } = renderHook(() =>
      useFrameBatchedTextEffectUpdate({
        enabled: true,
        layerIds: ['multi-a', 'multi-b'],
        kind: 'pattern',
        onUpdate,
      }),
    );

    act(() => result.current.updateLive({ scale: 180 }));
    act(() => runNextFrame());
    act(() => result.current.flush());

    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenCalledWith({ scale: 180 });
    expect(getTextEffectPreview('multi-a')?.pattern).toEqual({ scale: 180 });
    expect(getTextEffectPreview('multi-b')?.pattern).toEqual({ scale: 180 });

    act(() => runNextFrame());
    expect(getTextEffectPreview('multi-a')).toBeNull();
    expect(getTextEffectPreview('multi-b')).toBeNull();
  });

  it('drops the previews of the whole previous selection when it changes', () => {
    const onUpdate = vi.fn();
    const { result, rerender } = renderHook(
      ({ layerIds }) =>
        useFrameBatchedTextEffectUpdate({
          enabled: true,
          layerIds,
          kind: 'shadow',
          onUpdate,
        }),
      { initialProps: { layerIds: ['multi-a', 'multi-b'] } },
    );

    act(() => result.current.updateLive({ offset: 30 }));
    act(() => runNextFrame());
    expect(getTextEffectPreview('multi-b')?.shadow).toEqual({ offset: 30 });

    act(() => rerender({ layerIds: ['multi-a'] }));

    expect(getTextEffectPreview('multi-a')).toBeNull();
    expect(getTextEffectPreview('multi-b')).toBeNull();
    expect(frameCallbacks.size).toBe(0);
  });

  it('keeps a stable identity when the same ids arrive in a new array', () => {
    const onUpdate = vi.fn();
    const { result, rerender } = renderHook(
      ({ layerIds }) =>
        useFrameBatchedTextEffectUpdate({
          enabled: true,
          layerIds,
          kind: 'shadow',
          onUpdate,
        }),
      { initialProps: { layerIds: ['multi-a', 'multi-b'] } },
    );

    act(() => result.current.updateLive({ offset: 44 }));
    act(() => runNextFrame());
    act(() => rerender({ layerIds: ['multi-a', 'multi-b'] }));

    expect(getTextEffectPreview('multi-a')?.shadow).toEqual({ offset: 44 });
    expect(getTextEffectPreview('multi-b')?.shadow).toEqual({ offset: 44 });
  });

  it('stays on the immediate path when the selection is empty', () => {
    const onUpdate = vi.fn();
    const { result } = renderHook(() =>
      useFrameBatchedTextEffectUpdate({
        enabled: true,
        layerIds: [],
        kind: 'shadow',
        onUpdate,
      }),
    );

    act(() => result.current.updateLive({ offset: 5 }));

    expect(onUpdate).toHaveBeenCalledWith({ offset: 5 });
    expect(window.requestAnimationFrame).not.toHaveBeenCalled();
  });
});
