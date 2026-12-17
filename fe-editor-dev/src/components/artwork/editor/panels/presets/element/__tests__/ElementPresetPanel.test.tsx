import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ElementPresetPanel from '@/components/artwork/editor/panels/presets/element/ElementPresetPanel';

const preloadStarMap = vi.fn();

// The menu lists the kinds whose layer UI has an `insert`; a plugin kind shows up with no
// change to the menu itself.
vi.mock('@/components/artwork/editor/layerKinds', () => {
  const card = { bgColor: '#fff', iconBgColor: '#eee', textColor: '#000' };
  const base = (kind: string, label: string) => ({
    kind,
    label,
    icon: () => null,
    CanvasItem: () => null,
  });
  return {
    layerUI: {
      text: base('text', 'Text'),
      crossword: {
        ...base('crossword', 'Crossword'),
        insert: { group: 'element', order: 10, card, create: vi.fn() },
      },
      wordcloud: {
        ...base('wordcloud', 'Word Cloud'),
        insert: { group: 'element', order: 20, menuLabel: 'Wordcloud', card, create: vi.fn() },
      },
      calendar: {
        ...base('calendar', 'Calendar'),
        insert: { group: 'element', order: 50, card, create: vi.fn() },
      },
      starmap: {
        ...base('starmap', 'Starmap'),
        insert: {
          group: 'element',
          order: 60,
          card,
          create: vi.fn(),
          preload: () => preloadStarMap(),
        },
      },
      'acme.badge': {
        ...base('acme.badge', 'Badge'),
        insert: { group: 'element', card, create: vi.fn() },
      },
    },
  };
});

describe('ElementPresetPanel', () => {
  it('lists the kinds by their order, kinds without one last', () => {
    render(<ElementPresetPanel onClose={() => {}} onSelectElement={() => {}} />);

    const rows = screen
      .getAllByRole('button')
      .filter((b) => b.getAttribute('aria-label') !== 'Close');
    expect(rows.map((button) => button.getAttribute('aria-label'))).toEqual([
      'Crossword',
      'Wordcloud',
      'Calendar',
      'Starmap',
      'Badge',
    ]);
    // Built now: its design label, insertable.
    expect(screen.getByRole('button', { name: 'Wordcloud' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Calendar' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Starmap' })).toBeEnabled();
  });

  it('reports the kind of the chosen card', () => {
    const onSelectElement = vi.fn();
    render(<ElementPresetPanel onClose={() => {}} onSelectElement={onSelectElement} />);

    fireEvent.click(screen.getByRole('button', { name: 'Badge' }));

    expect(onSelectElement).toHaveBeenCalledWith('acme.badge');
  });

  it('lets each listed kind preload what it needs when the menu opens', () => {
    preloadStarMap.mockClear();
    render(<ElementPresetPanel onClose={() => {}} onSelectElement={() => {}} />);

    expect(preloadStarMap).toHaveBeenCalledTimes(1);
  });
});
