import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BakedMediaNode } from '@/components/artwork/editor/layers/shared/BakedMediaNode';
import type { BakedLayerContent } from '@/lib/artwork/bakedLayerSpec';

const mocks = vi.hoisted(() => ({ refresh: vi.fn(), anchor: { name: 'anchor' } }));

vi.mock('react-konva', async () => {
  const { forwardRef, useImperativeHandle } = await import('react');
  return {
    Group: forwardRef(function Group(_props, ref) {
      useImperativeHandle(ref, () => mocks.anchor);
      return null;
    }),
    Rect: () => null,
  };
});
vi.mock('@/components/artwork/editor/layers/shared/BakedContentShape', () => ({
  BakedContentShape: () => null,
}));
vi.mock('@/components/artwork/editor/layers/shared/LayerShimmerAnchor', () => ({
  default: () => <span data-testid='shimmer' />,
}));
vi.mock('@/components/artwork/editor/layers/shared/refreshKonvaAncestorCache', () => ({
  refreshKonvaAncestorCache: mocks.refresh,
}));

const content = () => ({ placed: {}, assets: new Map() }) as unknown as BakedLayerContent;
const size = { width: 100, height: 80 };

beforeEach(() => mocks.refresh.mockReset());

describe('BakedMediaNode', () => {
  it('shows a shimmer until there is content, then bakes the frame cache again', () => {
    const { rerender, queryByTestId } = render(
      <BakedMediaNode content={null} status='loading' {...size} />,
    );
    expect(queryByTestId('shimmer')).not.toBeNull();

    rerender(<BakedMediaNode content={content()} status='ready' {...size} />);
    expect(queryByTestId('shimmer')).toBeNull();
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
    expect(mocks.refresh).toHaveBeenCalledWith(mocks.anchor);
  });

  it('keeps the last content while a new colour loads, then bakes the cache with the new one', () => {
    const first = content();
    const { rerender, queryByTestId } = render(
      <BakedMediaNode content={first} status='ready' {...size} />,
    );
    rerender(<BakedMediaNode content={first} status='loading' {...size} />);
    expect(queryByTestId('shimmer')).toBeNull();
    expect(mocks.refresh).not.toHaveBeenCalled();

    rerender(<BakedMediaNode content={content()} status='ready' {...size} />);
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });

  it('bakes the cache again when a load fails, so the old content does not stay', () => {
    const first = content();
    const { rerender } = render(<BakedMediaNode content={first} status='ready' {...size} />);
    rerender(<BakedMediaNode content={first} status='loading' {...size} />);
    rerender(<BakedMediaNode content={null} status='failed' {...size} />);
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
    expect(mocks.refresh).toHaveBeenCalledWith(mocks.anchor);
  });

  it('does not bake the cache again for a resize, which only re-bakes the content', () => {
    const { rerender } = render(<BakedMediaNode content={content()} status='ready' {...size} />);
    rerender(<BakedMediaNode content={content()} status='ready' width={120} height={90} />);
    expect(mocks.refresh).not.toHaveBeenCalled();
  });
});
