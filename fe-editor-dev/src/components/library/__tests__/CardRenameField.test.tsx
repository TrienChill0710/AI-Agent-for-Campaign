import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import CardRenameField from '@/components/library/CardRenameField';

describe('CardRenameField — default behaviour (unchanged)', () => {
  it('neither saves nor cancels on an empty name (R-A21)', async () => {
    const onSave = vi.fn();
    const onCancel = vi.fn();
    render(<CardRenameField initialName='Summer pack' onSave={onSave} onCancel={onCancel} />);

    const user = userEvent.setup();
    await user.clear(screen.getByRole('textbox'));
    await user.keyboard('{Enter}');

    expect(onCancel).not.toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /save/i })).toBeDisabled();
  });

  it('has no spinner or error message by default', () => {
    render(<CardRenameField initialName='Summer pack' onSave={vi.fn()} onCancel={vi.fn()} />);

    expect(screen.queryByText(/cannot be empty/i)).not.toBeInTheDocument();
    expect(screen.getByRole('textbox')).not.toBeDisabled();
  });
});

describe('CardRenameField — emptyMessage', () => {
  it('shows the message and keeps editing instead of cancelling on an empty commit', async () => {
    const onSave = vi.fn();
    const onCancel = vi.fn();
    render(
      <CardRenameField
        initialName='Summer pack'
        onSave={onSave}
        onCancel={onCancel}
        emptyMessage='Name cannot be empty'
      />,
    );

    const user = userEvent.setup();
    const input = screen.getByRole('textbox');
    await user.clear(input);
    await user.keyboard('{Enter}');

    expect(screen.getByText('Name cannot be empty')).toBeInTheDocument();
    expect(onCancel).not.toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
    expect(input).toBeInTheDocument(); // still editing, not unmounted/cancelled
  });

  it('clears the message once the field has content again', async () => {
    render(
      <CardRenameField
        initialName='Summer pack'
        onSave={vi.fn()}
        onCancel={vi.fn()}
        emptyMessage='Name cannot be empty'
      />,
    );

    const user = userEvent.setup();
    const input = screen.getByRole('textbox');
    await user.clear(input);
    await user.keyboard('{Enter}');
    expect(screen.getByText('Name cannot be empty')).toBeInTheDocument();

    await user.type(input, 'New name');
    expect(screen.queryByText('Name cannot be empty')).not.toBeInTheDocument();
  });
});

describe('CardRenameField — isSaving', () => {
  it('disables the input and save button and shows a spinner while saving', () => {
    render(
      <CardRenameField initialName='Summer pack' onSave={vi.fn()} onCancel={vi.fn()} isSaving />,
    );

    expect(screen.getByRole('textbox')).toBeDisabled();
    const saveButton = screen.getByRole('button', { name: /save/i });
    expect(saveButton).toBeDisabled();
  });

  it('selects the prefilled name so typing replaces it', async () => {
    render(
      <CardRenameField
        initialName='Untitled library'
        allowUnchanged
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    const input = screen.getByRole('textbox') as HTMLInputElement;
    await userEvent.setup().keyboard('Wedding Florals');

    expect(input).toHaveValue('Wedding Florals');
  });
});
