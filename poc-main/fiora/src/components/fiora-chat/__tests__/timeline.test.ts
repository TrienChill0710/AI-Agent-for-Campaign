import { describe, expect, it } from 'vitest';
import { needsTimeDivider } from '../compose/timeline';
import { formatChatTime } from '../parts/TimeDivider';

const at = (iso: string) => new Date(iso);

describe('needsTimeDivider', () => {
  it('shows before the first message', () => {
    expect(needsTimeDivider({ at: at('2026-12-14T10:00:00') })).toBe(true);
  });
  it('shows after 30+ minutes from the end of the last answer', () => {
    const previousUserAt = at('2026-12-14T10:00:00');
    expect(
      needsTimeDivider({
        at: at('2026-12-14T10:42:00'),
        previousUserAt,
        lastAnswerAt: at('2026-12-14T10:12:00'),
      }),
    ).toBe(true);
    expect(
      needsTimeDivider({
        at: at('2026-12-14T10:41:00'),
        previousUserAt,
        lastAnswerAt: at('2026-12-14T10:12:00'),
      }),
    ).toBe(false);
  });
  it('shows on a new day even after a few minutes', () => {
    expect(
      needsTimeDivider({
        at: at('2026-12-15T00:03:00'),
        previousUserAt: at('2026-12-14T23:57:00'),
        lastAnswerAt: at('2026-12-14T23:58:00'),
      }),
    ).toBe(true);
  });
  it('never shows for a button or Question answer', () => {
    expect(needsTimeDivider({ at: at('2026-12-15T09:00:00'), followUp: true })).toBe(false);
  });
});

describe('formatChatTime', () => {
  const now = at('2026-12-14T23:50:00');
  const fmt = (iso: string) => formatChatTime(at(iso), now, 'en-US');
  it('formats by age', () => {
    expect(fmt('2026-12-14T23:44:00')).toBe('11:44 PM');
    expect(fmt('2026-12-13T23:44:00')).toBe('Yesterday, 11:44 PM');
    expect(fmt('2026-12-08T23:44:00')).toBe('Tuesday, 11:44 PM');
    expect(fmt('2026-12-01T23:44:00')).toBe('Dec 1, 11:44 PM');
    expect(fmt('2025-12-12T23:44:00')).toBe('Dec 12, 2025, 11:44 PM');
  });
});
