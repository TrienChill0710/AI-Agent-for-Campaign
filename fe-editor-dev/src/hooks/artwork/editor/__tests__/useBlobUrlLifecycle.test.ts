import { describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useBlobUrlLifecycle } from '@/hooks/artwork/editor/useBlobUrlLifecycle';

// jsdom không implement URL.createObjectURL/revokeObjectURL — stub để spy hoạt động.
if (!('createObjectURL' in URL)) {
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    value: () => 'blob:jsdom',
  });
}
if (!('revokeObjectURL' in URL)) {
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    value: () => {},
  });
}

function makeFile(name = 'a.png'): File {
  return new File(['x'], name, { type: 'image/png' });
}

describe('useBlobUrlLifecycle', () => {
  it('does not revoke tracked blobs when the hook unmounts', () => {
    const createObjectUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test-img');
    const revokeObjectUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const { result, unmount } = renderHook(() => useBlobUrlLifecycle());

    act(() => {
      result.current.createObjectUrl(makeFile());
    });

    unmount();

    // Toolbar image unmount khi bắt đầu drag/resize — nếu revoke ở cleanup,
    // blob đang là src của layer sẽ hỏng giữa chừng và ảnh "Test with image"
    // biến mất sau resize. Blob chỉ được revoke chủ động (replace/remove).
    expect(revokeObjectUrl).not.toHaveBeenCalled();
    createObjectUrl.mockRestore();
    revokeObjectUrl.mockRestore();
  });

  it('revokes a tracked blob on explicit revokeObjectUrl', () => {
    const createObjectUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test-img');
    const revokeObjectUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const { result } = renderHook(() => useBlobUrlLifecycle());

    let url = '';
    act(() => {
      url = result.current.createObjectUrl(makeFile());
    });
    act(() => {
      result.current.revokeObjectUrl(url);
    });

    expect(revokeObjectUrl).toHaveBeenCalledWith('blob:test-img');
    createObjectUrl.mockRestore();
    revokeObjectUrl.mockRestore();
  });

  it('ignores non-tracked / non-blob urls in revokeObjectUrl', () => {
    const revokeObjectUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const { result } = renderHook(() => useBlobUrlLifecycle());

    act(() => {
      result.current.revokeObjectUrl('/images/static.png');
      result.current.revokeObjectUrl('blob:not-created-here');
    });

    expect(revokeObjectUrl).not.toHaveBeenCalled();
    revokeObjectUrl.mockRestore();
  });
});
