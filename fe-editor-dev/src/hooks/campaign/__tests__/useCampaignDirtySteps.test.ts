import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useCampaignDirtySteps } from '../useCampaignDirtySteps';

describe('useCampaignDirtySteps', () => {
  it('starts clean and becomes dirty when a step changes', () => {
    const { result } = renderHook(() => useCampaignDirtySteps());
    expect(result.current.isDirty).toBe(false);

    act(() => result.current.markDirty('options'));

    expect(result.current.isDirty).toBe(true);
    expect([...result.current.dirtySteps]).toEqual(['options']);
  });

  it('marks clean the steps a successful save sent', () => {
    const { result } = renderHook(() => useCampaignDirtySteps());
    act(() => {
      result.current.markDirty('name');
      result.current.markDirty('options');
    });

    let saved: ReadonlySet<string> = new Set();
    act(() => {
      const finish = result.current.beginSave(new Set(['options']));
      saved = finish();
    });

    expect([...saved]).toEqual(['options']);
    expect([...result.current.dirtySteps]).toEqual(['name']);
  });

  it('keeps a step dirty when it changed again while the save was running', () => {
    const { result } = renderHook(() => useCampaignDirtySteps());
    act(() => {
      result.current.markDirty('name');
      result.current.markDirty('products');
    });

    let finish: () => ReadonlySet<string> = () => new Set();
    act(() => {
      finish = result.current.beginSave(new Set(['name', 'products']));
    });
    act(() => result.current.markDirty('name')); // title edited during the save

    let saved: ReadonlySet<string> = new Set();
    act(() => {
      saved = finish();
    });

    expect([...saved]).toEqual(['products']);
    expect([...result.current.dirtySteps]).toEqual(['name']);
  });

  it('stays dirty when the save never finishes (it failed)', () => {
    const { result } = renderHook(() => useCampaignDirtySteps());
    act(() => result.current.markDirty('artwork'));

    act(() => {
      result.current.beginSave(new Set(['artwork']));
    });

    expect(result.current.isDirty).toBe(true);
  });

  it('reset clears every dirty step', () => {
    const { result } = renderHook(() => useCampaignDirtySteps());
    act(() => {
      result.current.markDirty('artwork');
      result.current.markDirty('name');
    });

    act(() => result.current.reset());

    expect(result.current.isDirty).toBe(false);
  });
});
