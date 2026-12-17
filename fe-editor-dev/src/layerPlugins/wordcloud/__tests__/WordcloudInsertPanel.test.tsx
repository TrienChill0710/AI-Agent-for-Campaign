import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { WORDCLOUD_TEMPLATES } from '@makeit-pod/core/artwork/layers/wordcloud/templates';
import { wordcloudTemplateThumb } from '../ui/wordcloud-template-thumb';
import WordcloudInsertPanel from '../ui/WordcloudInsertPanel';

const prebake = vi.hoisted(() => vi.fn());

vi.mock('../ui/prebakeWordcloudTemplate', () => ({ prebakeWordcloudTemplate: prebake }));

describe('WordcloudInsertPanel', () => {
  it('adds a default layer from the CTA and a template from each tile', () => {
    const onAdd = vi.fn();
    render(<WordcloudInsertPanel onAdd={onAdd} onClose={vi.fn()} />);
    expect(screen.getByRole('region', { name: 'Word Cloud presets' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add word cloud' }));
    expect(onAdd).toHaveBeenCalledWith();
    for (const t of WORDCLOUD_TEMPLATES) {
      fireEvent.click(screen.getByRole('button', { name: t.name }));
      expect(onAdd).toHaveBeenLastCalledWith(t.id);
    }
  });

  it('shows each Figma tile image and prebakes a hovered tile', () => {
    render(<WordcloudInsertPanel onAdd={vi.fn()} onClose={vi.fn()} />);
    for (const t of WORDCLOUD_TEMPLATES) {
      const img = screen.getByRole('button', { name: t.name }).querySelector('img');
      expect(img?.getAttribute('src')).toBe(wordcloudTemplateThumb(t.id));
    }
    const second = WORDCLOUD_TEMPLATES[1];
    fireEvent.pointerEnter(screen.getByRole('button', { name: second.name }));
    expect(prebake).toHaveBeenCalledWith(second.id);
  });
});
