import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { fetchStorefrontSettings, renderView, updateStorefrontSettings } from './test-utils';

const SHOW_EDIT_BUTTON = 'Show Edit Personalization Button';

async function renderCartTab() {
  const view = await renderView();
  await view.user.click(screen.getByRole('tab', { name: 'Cart Page' }));
  await screen.findByRole('heading', { name: 'Edit personalization', level: 2 });
  return view;
}

async function enableEditButton(user: Awaited<ReturnType<typeof renderView>>['user']) {
  await user.click(screen.getByRole('switch', { name: SHOW_EDIT_BUTTON }));
}

describe('Storefront Settings — Cart Page', () => {
  it('opens the cart settings without requesting a cart record', async () => {
    await renderCartTab();

    expect(screen.getByRole('switch', { name: SHOW_EDIT_BUTTON })).not.toBeChecked();
    expect(screen.getByText('Your cart')).toBeInTheDocument();
    for (const [page] of fetchStorefrontSettings.mock.calls) {
      expect(page).toBe('product');
    }
  });

  it('keeps Save disabled on the cart tab, saying why', async () => {
    const { user } = await renderCartTab();
    await enableEditButton(user);

    const save = screen.getByRole('button', { name: 'Save' });
    expect(save).toBeDisabled();
    expect(save).toHaveAttribute('title', "Cart settings can't be saved yet.");
    expect(updateStorefrontSettings).not.toHaveBeenCalled();
  });

  it('shows the edit link in the preview only while the button is enabled', async () => {
    const { user } = await renderCartTab();
    expect(screen.queryByRole('button', { name: 'Edit personalization' })).not.toBeInTheDocument();

    await enableEditButton(user);
    expect(screen.getByRole('button', { name: 'Edit personalization' })).toBeInTheDocument();
  });

  it('reads the edit label, editor title and save label back live', async () => {
    const { user } = await renderCartTab();
    await enableEditButton(user);

    const labelField = screen.getByRole('textbox', { name: 'Edit button label' });
    await user.clear(labelField);
    await user.type(labelField, 'Change design');
    const titleField = screen.getByRole('textbox', { name: 'Editor title' });
    await user.clear(titleField);
    await user.type(titleField, 'Tweak your gift');

    await user.click(screen.getByRole('button', { name: 'Change design' }));
    const dialog = screen.getByRole('dialog', { name: 'Tweak your gift' });
    expect(within(dialog).getByRole('button', { name: 'Save changes' })).toBeInTheDocument();
  });

  it('opens the editor as a side drawer with Save in its header', async () => {
    const { user } = await renderCartTab();
    await enableEditButton(user);
    await user.click(screen.getByRole('tab', { name: 'Side drawer' }));

    await user.click(screen.getByRole('button', { name: 'Edit personalization' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog.parentElement).toHaveAttribute('data-variant', 'side_drawer');

    await user.click(within(dialog).getByRole('button', { name: 'Close editor' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('moves focus into the editor and closes it with Escape', async () => {
    const { user } = await renderCartTab();
    await enableEditButton(user);

    await user.click(screen.getByRole('button', { name: 'Edit personalization' }));
    expect(screen.getByRole('dialog')).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('uses the mobile layout setting on the mobile preview', async () => {
    const { user } = await renderCartTab();
    await enableEditButton(user);
    await user.click(screen.getByRole('tab', { name: 'Bottom sheet' }));
    await user.click(screen.getByRole('button', { name: 'Preview mobile layout' }));

    await user.click(screen.getByRole('button', { name: 'Edit personalization' }));
    expect(screen.getByRole('dialog').parentElement).toHaveAttribute(
      'data-variant',
      'bottom_sheet',
    );
  });

  it('validates a manual selector against the cart preview', async () => {
    const { user } = await renderCartTab();
    await enableEditButton(user);
    await user.click(screen.getByRole('radio', { name: /Manual selector/ }));

    const anchor = screen.getByRole('textbox', { name: 'Cart-item anchor' });
    await user.type(anchor, '.cart-item__details');
    await user.click(screen.getByRole('button', { name: 'Validate on published theme' }));
    expect(screen.getByRole('button', { name: 'Selector validated' })).toBeInTheDocument();

    // Any edit makes the result stale.
    await user.type(anchor, '-missing');
    expect(screen.getByRole('button', { name: 'Validate on published theme' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Validate on published theme' }));
    expect(screen.getByRole('button', { name: 'Selector not validated' })).toBeInTheDocument();
    expect(anchor).toHaveAttribute('aria-invalid', 'true');
  });

  it('derives the item count and totals from the demo quantity', async () => {
    const { user } = await renderCartTab();
    expect(screen.getByText('1 ITEMS')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Increase quantity' }));

    expect(screen.getByText('2 ITEMS')).toBeInTheDocument();
    // Subtotal and total both follow the unit price × quantity.
    expect(screen.getAllByText('$2,560')).toHaveLength(2);
  });

  it('rings the edit button while a control governing it is hovered', async () => {
    const { user } = await renderCartTab();
    await enableEditButton(user);
    const frame = () => screen.getByRole('button', { name: 'Edit personalization' }).parentElement;
    // The toggle that was just clicked governs the button too (pointer + focus).
    expect(frame()).toHaveAttribute('data-highlighted', 'true');

    // Leaving it (pointer and focus) clears the ring.
    await user.click(document.body);
    expect(frame()).not.toHaveAttribute('data-highlighted');

    await user.hover(screen.getByText('Choose where the edit button appears on cart'));
    expect(frame()).toHaveAttribute('data-highlighted', 'true');

    await user.unhover(screen.getByText('Choose where the edit button appears on cart'));
    expect(frame()).not.toHaveAttribute('data-highlighted');

    await user.hover(screen.getByRole('textbox', { name: 'Edit button label' }));
    expect(frame()).toHaveAttribute('data-highlighted', 'true');
  });

  it('rings the editor Save button while its label field is hovered', async () => {
    const { user } = await renderCartTab();
    await enableEditButton(user);
    await user.click(screen.getByRole('button', { name: 'Edit personalization' }));

    await user.hover(screen.getByRole('textbox', { name: 'Save button label' }));
    const save = within(screen.getByRole('dialog')).getByRole('button', { name: 'Save changes' });
    expect(save.parentElement).toHaveAttribute('data-highlighted', 'true');
  });

  it('does not reopen the editor when the edit button is switched off and on', async () => {
    const { user } = await renderCartTab();
    await enableEditButton(user);
    await user.click(screen.getByRole('button', { name: 'Edit personalization' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('switch', { name: SHOW_EDIT_BUTTON }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('switch', { name: SHOW_EDIT_BUTTON }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps cart edits when switching to the product tab and back', async () => {
    const { user } = await renderCartTab();
    await enableEditButton(user);

    await user.click(screen.getByRole('tab', { name: 'Product Page' }));
    await screen.findAllByRole('button', { name: /Preview image & interaction/ });
    await user.click(screen.getByRole('tab', { name: 'Cart Page' }));

    expect(await screen.findByRole('switch', { name: SHOW_EDIT_BUTTON })).toBeChecked();
  });
});
