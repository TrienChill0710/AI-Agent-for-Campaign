import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import AssetCard, {
  AssetCardFooter,
  AssetCardMedia,
  type CardSelection,
} from '@/components/assets/AssetCard';
import CardActionsMenu from '@/components/library/CardActionsMenu';

/** Counts clicks that reach the card's link; jsdom cannot navigate, so default is stopped. */
function spyOnLink(link: HTMLElement) {
  const onClick = vi.fn((event: Event) => event.preventDefault());
  link.addEventListener('click', onClick);
  return onClick;
}

function renderCard({
  href,
  onPress,
  selection,
  onRename = vi.fn(),
}: {
  href?: string;
  onPress?: () => void;
  selection?: CardSelection;
  onRename?: (name: string) => void;
} = {}) {
  render(
    <AssetCard name='Summer pack' href={href} onPress={onPress} selection={selection}>
      <AssetCardMedia aspect='folder'>
        <span>artwork</span>
      </AssetCardMedia>
      <AssetCardFooter
        subtitle='3 collections'
        menu={
          <CardActionsMenu
            name='Summer pack'
            items={[{ key: 'rename', label: 'Rename', onAction: vi.fn() }]}
          />
        }
        rename={{ isEditing: false, onSave: onRename, onCancel: vi.fn() }}
      />
    </AssetCard>,
  );
}

describe('AssetCard', () => {
  it('names its link after the asset and points it at the route', () => {
    renderCard({ href: '/assets/vector/1' });

    expect(screen.getByRole('link', { name: 'Summer pack' })).toHaveAttribute(
      'href',
      '/assets/vector/1',
    );
  });

  it('opens from the keyboard through its title link', async () => {
    renderCard({ href: '/assets/vector/1' });
    const link = screen.getByRole('link', { name: 'Summer pack' });
    const onLinkClick = spyOnLink(link);

    await userEvent.tab();
    expect(link).toHaveFocus();

    await userEvent.keyboard('{Enter}');
    expect(onLinkClick).toHaveBeenCalledTimes(1);
  });

  it('forwards a click on the artwork to its link', async () => {
    renderCard({ href: '/assets/vector/1' });
    const onLinkClick = spyOnLink(screen.getByRole('link', { name: 'Summer pack' }));

    await userEvent.click(screen.getByText('artwork'));

    expect(onLinkClick).toHaveBeenCalledTimes(1);
  });

  it('keeps nested controls from opening the card', async () => {
    renderCard({ href: '/assets/vector/1' });
    const onLinkClick = spyOnLink(screen.getByRole('link', { name: 'Summer pack' }));

    await userEvent.click(screen.getByRole('button', { name: 'Actions for Summer pack' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Rename' }));

    expect(onLinkClick).not.toHaveBeenCalled();
  });

  it('runs an action card from its title button and from the card surface', async () => {
    const onPress = vi.fn();
    renderCard({ onPress });

    await userEvent.click(screen.getByRole('button', { name: 'Summer pack' }));
    await userEvent.click(screen.getByText('artwork'));

    expect(onPress).toHaveBeenCalledTimes(2);
  });

  it('shows the name as plain text when the card has nothing to open', () => {
    renderCard();

    expect(screen.getByText('Summer pack')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Summer pack' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Summer pack' })).toBeNull();
  });

  it('toggles selection instead of opening while a selection runs', async () => {
    const onCheckedChange = vi.fn();
    renderCard({
      href: '/assets/vector/1',
      selection: { isChecked: false, onCheckedChange, isSelectionMode: true },
    });
    const onLinkClick = spyOnLink(screen.getByRole('link', { name: 'Summer pack' }));

    await userEvent.click(screen.getByText('artwork'));
    await userEvent.click(screen.getByRole('link', { name: 'Summer pack' }));

    expect(onCheckedChange).toHaveBeenNthCalledWith(1, true, false);
    expect(onCheckedChange).toHaveBeenNthCalledWith(2, true, false);
    expect(onLinkClick).toHaveBeenCalledTimes(1);
  });

  it('selects through its checkbox without opening', async () => {
    const onCheckedChange = vi.fn();
    renderCard({
      href: '/assets/vector/1',
      selection: { isChecked: false, onCheckedChange, isSelectionMode: false },
    });
    const onLinkClick = spyOnLink(screen.getByRole('link', { name: 'Summer pack' }));

    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Summer pack' }));

    expect(onCheckedChange).toHaveBeenCalledWith(true, false);
    expect(onLinkClick).not.toHaveBeenCalled();
  });

  it('forwards isSaving and emptyMessage to the rename field', () => {
    render(
      <AssetCard name='Summer pack'>
        <AssetCardMedia aspect='folder'>
          <span>artwork</span>
        </AssetCardMedia>
        <AssetCardFooter
          rename={{
            isEditing: true,
            onSave: vi.fn(),
            onCancel: vi.fn(),
            isSaving: true,
            emptyMessage: 'Name cannot be empty',
          }}
        />
      </AssetCard>,
    );

    expect(screen.getByRole('textbox')).toBeDisabled();
    expect(screen.getByRole('button', { name: /save/i })).toBeDisabled();
  });
});
