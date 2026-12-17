import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useArtworkKeyboardShortcuts } from '@/hooks/artwork/editor/useArtworkKeyboardShortcuts';

function renderLayerOrder() {
  const onBringToFront = vi.fn();
  const onSendToBack = vi.fn();
  renderHook(() =>
    useArtworkKeyboardShortcuts({
      activeLayoutId: 'layout-a',
      selectedLayoutIds: [],
      selectedLayerId: 'layer-1',
      onBringToFront,
      onSendToBack,
    } as unknown as Parameters<typeof useArtworkKeyboardShortcuts>[0]),
  );
  return { onBringToFront, onSendToBack };
}

function press(
  key: string,
  modifiers: { metaKey?: boolean; ctrlKey?: boolean; altKey?: boolean; shiftKey?: boolean } = {},
) {
  window.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...modifiers }),
  );
}

afterEach(() => {
  // The hook's window keydown listener is removed on unmount; keep the suite
  // isolated between tests.
  document.body.innerHTML = '';
});

describe('useArtworkKeyboardShortcuts — layer order', () => {
  it('sends the layer to back on plain [', () => {
    const { onSendToBack } = renderLayerOrder();
    act(() => press('['));
    expect(onSendToBack).toHaveBeenCalledTimes(1);
  });

  it('brings the layer to front on plain ]', () => {
    const { onBringToFront } = renderLayerOrder();
    act(() => press(']'));
    expect(onBringToFront).toHaveBeenCalledTimes(1);
  });

  it('does not fire when a modifier key is held', () => {
    const { onBringToFront, onSendToBack } = renderLayerOrder();
    act(() => press(']', { metaKey: true }));
    act(() => press(']', { shiftKey: true }));
    act(() => press('[', { ctrlKey: true }));
    act(() => press('[', { altKey: true }));
    expect(onBringToFront).not.toHaveBeenCalled();
    expect(onSendToBack).not.toHaveBeenCalled();
  });
});

function renderZoomShortcuts() {
  const onZoomIn = vi.fn();
  const onZoomOut = vi.fn();
  const onZoomTo100 = vi.fn();
  const onZoomToFit = vi.fn();
  const onZoomToSelection = vi.fn();
  renderHook(() =>
    useArtworkKeyboardShortcuts({
      activeLayoutId: 'layout-a',
      selectedLayoutIds: [],
      selectedLayerId: null,
      onZoomIn,
      onZoomOut,
      onZoomTo100,
      onZoomToFit,
      onZoomToSelection,
    } as unknown as Parameters<typeof useArtworkKeyboardShortcuts>[0]),
  );
  return { onZoomIn, onZoomOut, onZoomTo100, onZoomToFit, onZoomToSelection };
}

describe('useArtworkKeyboardShortcuts — zoom', () => {
  it('zooms in on Cmd+= and Cmd++', () => {
    const { onZoomIn } = renderZoomShortcuts();
    act(() => press('=', { metaKey: true }));
    act(() => press('+', { metaKey: true }));
    expect(onZoomIn).toHaveBeenCalledTimes(2);
  });

  it('zooms out on Cmd+-', () => {
    const { onZoomOut } = renderZoomShortcuts();
    act(() => press('-', { metaKey: true }));
    expect(onZoomOut).toHaveBeenCalledTimes(1);
  });

  it('resets to 100% on Cmd+0', () => {
    const { onZoomTo100 } = renderZoomShortcuts();
    act(() => press('0', { metaKey: true }));
    expect(onZoomTo100).toHaveBeenCalledTimes(1);
  });

  it('zooms to fit on Cmd+1 and to selection on Cmd+2', () => {
    const { onZoomToFit, onZoomToSelection } = renderZoomShortcuts();
    act(() => press('1', { metaKey: true }));
    expect(onZoomToFit).toHaveBeenCalledTimes(1);
    act(() => press('2', { metaKey: true }));
    expect(onZoomToSelection).toHaveBeenCalledTimes(1);
  });

  it('ignores zoom shortcuts while typing in an input', () => {
    const { onZoomIn } = renderZoomShortcuts();
    const input = document.createElement('input');
    document.body.appendChild(input);
    act(() => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: '+', metaKey: true, bubbles: true }));
    });
    expect(onZoomIn).not.toHaveBeenCalled();
  });

  it('ignores zoom keys without a modifier', () => {
    const { onZoomIn, onZoomOut } = renderZoomShortcuts();
    act(() => press('+'));
    act(() => press('-'));
    act(() => press('0'));
    expect(onZoomIn).not.toHaveBeenCalled();
    expect(onZoomOut).not.toHaveBeenCalled();
  });
});

function renderPersonalizeShortcuts(isPersonalizeMode: boolean) {
  const handlers = {
    onDeleteLayer: vi.fn(),
    onDuplicateLayer: vi.fn(),
    onSelectAll: vi.fn(),
    onZoomToFit: vi.fn(),
    onZoomToSelection: vi.fn(),
    onToggleHidden: vi.fn(),
    onToggleLayerLocked: vi.fn(),
    onActivateTextTool: vi.fn(),
    onUndo: vi.fn(),
    onRedo: vi.fn(),
    onZoomIn: vi.fn(),
    onSelectTool: vi.fn(),
    onEscape: vi.fn(() => true),
  };
  renderHook(() =>
    useArtworkKeyboardShortcuts({
      activeLayoutId: 'layout-a',
      selectedLayoutIds: ['layout-a'],
      selectedLayerId: 'layer-1',
      isPersonalizeMode,
      ...handlers,
    } as unknown as Parameters<typeof useArtworkKeyboardShortcuts>[0]),
  );
  return handlers;
}

describe('useArtworkKeyboardShortcuts — personalize mode', () => {
  it('ignores editing shortcuts while personalize mode is active', () => {
    const h = renderPersonalizeShortcuts(true);
    act(() => press('Delete'));
    act(() => press('Backspace'));
    act(() => press('d', { metaKey: true }));
    act(() => press('a', { metaKey: true }));
    act(() => press('1', { metaKey: true }));
    act(() => press('2', { metaKey: true }));
    act(() => press('h', { metaKey: true, altKey: true }));
    act(() => press('l', { metaKey: true, altKey: true }));
    act(() => press('t'));
    act(() => press('z', { metaKey: true }));
    act(() => press('z', { metaKey: true, shiftKey: true }));
    expect(h.onDeleteLayer).not.toHaveBeenCalled();
    expect(h.onDuplicateLayer).not.toHaveBeenCalled();
    expect(h.onSelectAll).not.toHaveBeenCalled();
    expect(h.onZoomToFit).not.toHaveBeenCalled();
    expect(h.onZoomToSelection).not.toHaveBeenCalled();
    expect(h.onToggleHidden).not.toHaveBeenCalled();
    expect(h.onToggleLayerLocked).not.toHaveBeenCalled();
    expect(h.onActivateTextTool).not.toHaveBeenCalled();
    expect(h.onUndo).not.toHaveBeenCalled();
    expect(h.onRedo).not.toHaveBeenCalled();
  });

  it('keeps zoom, tool and escape shortcuts in personalize mode', () => {
    const h = renderPersonalizeShortcuts(true);
    act(() => press('+', { metaKey: true }));
    act(() => press('h'));
    act(() => press('Escape'));
    expect(h.onZoomIn).toHaveBeenCalledTimes(1);
    expect(h.onSelectTool).toHaveBeenCalledWith('hand');
    expect(h.onEscape).toHaveBeenCalledTimes(1);
  });

  it('runs the same shortcuts outside personalize mode', () => {
    const h = renderPersonalizeShortcuts(false);
    act(() => press('Delete'));
    act(() => press('d', { metaKey: true }));
    act(() => press('t'));
    act(() => press('z', { metaKey: true }));
    expect(h.onDeleteLayer).toHaveBeenCalledTimes(1);
    expect(h.onUndo).toHaveBeenCalledTimes(1);
    expect(h.onDuplicateLayer).toHaveBeenCalledTimes(1);
    expect(h.onActivateTextTool).toHaveBeenCalledTimes(1);
  });
});

function renderPasteShortcuts(
  options: { hasLayerClipboard?: boolean; isPersonalizeMode?: boolean } = {},
) {
  const handlers = { onPaste: vi.fn(), onPasteLayer: vi.fn(), onPasteFiles: vi.fn() };
  const { unmount } = renderHook(() =>
    useArtworkKeyboardShortcuts({
      activeLayoutId: 'layout-a',
      selectedLayoutIds: ['layout-a'],
      selectedLayerId: null,
      ...options,
      ...handlers,
    } as unknown as Parameters<typeof useArtworkKeyboardShortcuts>[0]),
  );
  return { ...handlers, unmount };
}

function paste(files: File[], target: EventTarget = document.body): Event {
  const event = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'clipboardData', { value: { files } });
  act(() => {
    target.dispatchEvent(event);
  });
  return event;
}

function pressPaste(modifiers: { metaKey?: boolean; ctrlKey?: boolean }): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    key: 'v',
    bubbles: true,
    cancelable: true,
    ...modifiers,
  });
  act(() => {
    window.dispatchEvent(event);
  });
  return event;
}

const stubPlatform = (platform: string) =>
  vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);

describe('useArtworkKeyboardShortcuts — paste', () => {
  const png = new File(['png'], 'photo.png', { type: 'image/png' });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('hands clipboard files to onPasteFiles ahead of the editor clipboard', () => {
    const h = renderPasteShortcuts({ hasLayerClipboard: true });
    const event = paste([png]);
    expect(h.onPasteFiles).toHaveBeenCalledWith([png]);
    expect(h.onPasteLayer).not.toHaveBeenCalled();
    expect(h.onPaste).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(true);
    h.unmount();
  });

  it('pastes the copied layer when the clipboard holds no files', () => {
    const h = renderPasteShortcuts({ hasLayerClipboard: true });
    paste([]);
    expect(h.onPasteLayer).toHaveBeenCalledTimes(1);
    expect(h.onPaste).not.toHaveBeenCalled();
    expect(h.onPasteFiles).not.toHaveBeenCalled();
    h.unmount();
  });

  it('pastes the copied layouts when there is no layer clipboard', () => {
    const h = renderPasteShortcuts();
    paste([]);
    expect(h.onPaste).toHaveBeenCalledTimes(1);
    expect(h.onPasteLayer).not.toHaveBeenCalled();
    h.unmount();
  });

  it('leaves a paste into a text field to the browser', () => {
    const h = renderPasteShortcuts({ hasLayerClipboard: true });
    const input = document.createElement('input');
    document.body.appendChild(input);
    const event = paste([png], input);
    expect(h.onPasteFiles).not.toHaveBeenCalled();
    expect(h.onPasteLayer).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
    h.unmount();
  });

  it('ignores files pasted while a dialog has focus', () => {
    const h = renderPasteShortcuts();
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    const inner = document.createElement('button');
    dialog.appendChild(inner);
    document.body.appendChild(dialog);
    const event = paste([png], inner);
    expect(h.onPasteFiles).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
    h.unmount();
  });

  it('blocks every paste in personalize mode', () => {
    const h = renderPasteShortcuts({ hasLayerClipboard: true, isPersonalizeMode: true });
    const withFiles = paste([png]);
    paste([]);
    expect(h.onPasteFiles).not.toHaveBeenCalled();
    expect(h.onPasteLayer).not.toHaveBeenCalled();
    expect(h.onPaste).not.toHaveBeenCalled();
    expect(withFiles.defaultPrevented).toBe(true);
    h.unmount();
  });

  it('leaves Cmd+V on macOS to the paste event', () => {
    stubPlatform('MacIntel');
    const h = renderPasteShortcuts({ hasLayerClipboard: true });
    const event = pressPaste({ metaKey: true });
    expect(h.onPasteLayer).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
    h.unmount();
  });

  it('pastes from the editor clipboard on Ctrl+V on macOS, where no paste event fires', () => {
    stubPlatform('MacIntel');
    const h = renderPasteShortcuts({ hasLayerClipboard: true });
    const event = pressPaste({ ctrlKey: true });
    expect(h.onPasteLayer).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
    h.unmount();
  });

  it('leaves Ctrl+V on other platforms to the paste event', () => {
    stubPlatform('Win32');
    const h = renderPasteShortcuts({ hasLayerClipboard: true });
    const event = pressPaste({ ctrlKey: true });
    expect(h.onPasteLayer).not.toHaveBeenCalled();
    expect(h.onPaste).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
    h.unmount();
  });

  it('stops listening for paste after unmount', () => {
    const h = renderPasteShortcuts();
    h.unmount();
    paste([png]);
    expect(h.onPasteFiles).not.toHaveBeenCalled();
  });
});
