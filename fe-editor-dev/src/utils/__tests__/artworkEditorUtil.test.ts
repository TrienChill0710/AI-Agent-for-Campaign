import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearSystemClipboard,
  isBoardSelectionHighlighted,
  sanitizeLayoutTitle,
} from '@/utils/artworkEditor.util';

// US-03D — the rename input strips angle brackets to prevent stored XSS markup.
describe('sanitizeLayoutTitle (US-03D)', () => {
  it('removes angle brackets from the name', () => {
    expect(sanitizeLayoutTitle('<script>alert(1)</script>')).toBe('scriptalert(1)/script');
  });

  it('strips a partial tag while keeping the readable text', () => {
    expect(sanitizeLayoutTitle('My <b>Board')).toBe('My bBoard');
  });

  it('leaves a clean name untouched (including spaces)', () => {
    expect(sanitizeLayoutTitle('Summer Sale 2026')).toBe('Summer Sale 2026');
  });

  it('returns an empty string when the input is only brackets', () => {
    expect(sanitizeLayoutTitle('<<>>')).toBe('');
  });
});

// Issue #635 — selecting a layer also puts its layout in selectedLayoutIds; the
// layout border must only turn blue when the layout itself is the selection.
describe('isBoardSelectionHighlighted (#635)', () => {
  it('highlights a selected layout when no layer is selected', () => {
    expect(isBoardSelectionHighlighted('a', ['a'], [])).toBe(true);
  });

  it('highlights every layout of a multi-layout selection', () => {
    expect(isBoardSelectionHighlighted('b', ['a', 'b'], [])).toBe(true);
  });

  it('does not highlight a layout that is not selected', () => {
    expect(isBoardSelectionHighlighted('b', ['a'], [])).toBe(false);
  });

  it('does not highlight the layout of a selected layer', () => {
    expect(isBoardSelectionHighlighted('a', ['a'], ['text-1'])).toBe(false);
  });

  it('does not highlight layouts while layers on several layouts are selected', () => {
    expect(isBoardSelectionHighlighted('b', ['a', 'b'], ['text-1', 'image-2'])).toBe(false);
  });
});

describe('clearSystemClipboard', () => {
  const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

  afterEach(() => {
    if (original) Object.defineProperty(navigator, 'clipboard', original);
    else Reflect.deleteProperty(navigator, 'clipboard');
  });

  const stubClipboard = (value: unknown) =>
    Object.defineProperty(navigator, 'clipboard', { value, configurable: true });

  it('writes an empty string to the system clipboard', () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard({ writeText });
    clearSystemClipboard();
    expect(writeText).toHaveBeenCalledWith('');
  });

  it('swallows a rejected write', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    stubClipboard({ writeText });
    expect(() => clearSystemClipboard()).not.toThrow();
    await Promise.resolve();
    expect(writeText).toHaveBeenCalledTimes(1);
  });

  it('does nothing when the clipboard API is unavailable', () => {
    stubClipboard(undefined);
    expect(() => clearSystemClipboard()).not.toThrow();
  });
});
