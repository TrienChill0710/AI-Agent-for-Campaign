import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useArtworkTextureUrl } from '@/hooks/artwork/useArtworkTextureUrl';

const mocks = vi.hoisted(() => ({
  response: undefined as unknown,
  render: vi.fn(),
  prepare: vi.fn(),
}));

vi.mock('@tanstack/react-query', () => ({ useQuery: () => ({ data: mocks.response }) }));
vi.mock('@/lib/api/@tanstack/react-query.gen', () => ({
  artworkControllerFindOneOptions: () => ({}),
}));
vi.mock('@/lib/artwork/artworkTexture', () => ({ renderArtworkTexture: mocks.render }));
vi.mock('@/lib/artwork/runtimePlugins/prepare', () => ({
  prepareRuntimePluginsFor: mocks.prepare,
}));

const board = {
  id: 10,
  pageId: 1,
  name: 'Layout #1',
  isCanvas: false,
  xCoordinate: 0,
  yCoordinate: 0,
  zCoordinate: 0,
  width: 500,
  height: 500,
  layers: [],
};

beforeEach(() => {
  mocks.response = undefined;
  mocks.render.mockReset();
  mocks.render.mockResolvedValue({ canvas: { toDataURL: () => 'data:image/png;base64,ART' } });
  mocks.prepare.mockReset();
  mocks.prepare.mockResolvedValue(undefined);
});

describe('useArtworkTextureUrl', () => {
  it('shows the thumbnail until the artwork is painted, then the painted image', async () => {
    mocks.response = {
      data: { id: 7, pages: [{ id: 1, name: 'Page 1', sortOrder: 0 }], layouts: [board] },
    };
    const { result } = renderHook(() => useArtworkTextureUrl(7, 'https://cdn.test/thumb.png'));

    expect(result.current).toBe('https://cdn.test/thumb.png');
    await waitFor(() => expect(result.current).toBe('data:image/png;base64,ART'));
    expect(mocks.render).toHaveBeenCalledWith(expect.objectContaining({ width: 500 }), {
      width: 1024,
      height: 1024,
    });
  });

  it('paints a fetched artwork once for every hook that shows it', async () => {
    mocks.response = {
      data: { id: 7, pages: [{ id: 1, name: 'Page 1', sortOrder: 0 }], layouts: [board] },
    };
    const first = renderHook(() => useArtworkTextureUrl(7));
    const second = renderHook(() => useArtworkTextureUrl(7));

    await waitFor(() => expect(first.result.current).toBe('data:image/png;base64,ART'));
    await waitFor(() => expect(second.result.current).toBe('data:image/png;base64,ART'));
    expect(mocks.render).toHaveBeenCalledTimes(1);
  });

  it('loads the runtime plugins the artwork pins before reading it', async () => {
    let finishLoading = () => {};
    mocks.prepare.mockReturnValue(
      new Promise<void>((resolve) => {
        finishLoading = resolve;
      }),
    );
    const data = { id: 8, pages: [{ id: 1, name: 'Page 1', sortOrder: 0 }], layouts: [board] };
    mocks.response = { data };
    const { result } = renderHook(() => useArtworkTextureUrl(8));

    await waitFor(() => expect(mocks.prepare).toHaveBeenCalledWith([data]));
    expect(mocks.render).not.toHaveBeenCalled();
    finishLoading();
    await waitFor(() => expect(result.current).toBe('data:image/png;base64,ART'));
  });

  it('keeps the thumbnail when the artwork has no board', async () => {
    mocks.response = { data: { id: 7, pages: [], layouts: [] } };
    const { result } = renderHook(() => useArtworkTextureUrl(7, 'https://cdn.test/thumb.png'));

    expect(result.current).toBe('https://cdn.test/thumb.png');
    await waitFor(() => expect(mocks.prepare).toHaveBeenCalled());
    expect(mocks.render).not.toHaveBeenCalled();
  });
});
