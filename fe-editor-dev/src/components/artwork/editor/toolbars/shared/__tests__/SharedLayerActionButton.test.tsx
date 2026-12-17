import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import SharedLayerActionButton from '@/components/artwork/editor/toolbars/shared/SharedLayerActionButton';

describe('SharedLayerActionButton', () => {
  it('offers "Create shared layer" for an unshared layer', async () => {
    const onCreate = vi.fn();
    const onDetach = vi.fn();
    render(<SharedLayerActionButton onCreate={onCreate} onDetach={onDetach} />);

    await userEvent.click(screen.getByRole('button', { name: 'Create shared layer' }));

    expect(onCreate).toHaveBeenCalledTimes(1);
    expect(onDetach).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Detach shared layer' })).toBeNull();
  });

  it('offers "Detach shared layer" for a shared layer', async () => {
    const onCreate = vi.fn();
    const onDetach = vi.fn();
    render(<SharedLayerActionButton isSharedLayer onCreate={onCreate} onDetach={onDetach} />);

    await userEvent.click(screen.getByRole('button', { name: 'Detach shared layer' }));

    expect(onDetach).toHaveBeenCalledTimes(1);
    expect(onCreate).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Create shared layer' })).toBeNull();
  });

  it('uses the custom labels', () => {
    render(
      <SharedLayerActionButton
        onCreate={() => {}}
        createLabel='Create multiple shared layers'
        detachLabel='Detach multiple shared layers'
      />,
    );
    expect(
      screen.getByRole('button', { name: 'Create multiple shared layers' }),
    ).toBeInTheDocument();
  });

  it('renders nothing when the matching handler is missing', () => {
    const { container, rerender } = render(<SharedLayerActionButton onDetach={() => {}} />);
    expect(container).toBeEmptyDOMElement();

    rerender(<SharedLayerActionButton isSharedLayer onCreate={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
});
