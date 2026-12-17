import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import CardActionsMenu from '@/components/library/CardActionsMenu';

function renderMenu(items: Parameters<typeof CardActionsMenu>[0]['items'], onCardClick = vi.fn()) {
  render(
    <div className='group' onClick={onCardClick}>
      <CardActionsMenu name='Leaves' items={items} />
    </div>,
  );
  return { onCardClick, trigger: screen.getByRole('button', { name: 'Actions for Leaves' }) };
}

describe('CardActionsMenu', () => {
  it('keeps its trigger focusable while hidden, so Tab can reach it', () => {
    const { trigger } = renderMenu([{ key: 'rename', label: 'Rename', onAction: vi.fn() }]);

    // jsdom applies no Tailwind, so assert the one class that would make the
    // trigger unfocusable (`visibility: hidden`) is gone.
    expect(trigger).not.toHaveClass('invisible');
  });

  it('opens from the keyboard and runs the chosen action', async () => {
    const rename = vi.fn();
    const { trigger } = renderMenu([{ key: 'rename', label: 'Rename', onAction: rename }]);

    trigger.focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Rename' }));

    expect(rename).toHaveBeenCalledTimes(1);
  });

  it('does not open the card behind it', async () => {
    const { onCardClick, trigger } = renderMenu([
      { key: 'rename', label: 'Rename', onAction: vi.fn() },
    ]);

    await userEvent.click(trigger);
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Rename' }));

    expect(onCardClick).not.toHaveBeenCalled();
  });

  it('leaves out rows that have nothing to run', async () => {
    const { trigger } = renderMenu([
      { key: 'rename', label: 'Rename', onAction: vi.fn() },
      { key: 'change-thumbnail', label: 'Change thumbnail' },
    ]);

    await userEvent.click(trigger);

    expect(await screen.findByRole('menuitem', { name: 'Rename' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Change thumbnail' })).toBeNull();
  });
});
