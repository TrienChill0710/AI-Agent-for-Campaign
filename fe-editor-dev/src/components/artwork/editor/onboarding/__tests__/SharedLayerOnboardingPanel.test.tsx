import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SharedLayerOnboardingPanel from '@/components/artwork/editor/onboarding/SharedLayerOnboardingPanel';
import { SHARED_LAYER_TUTORIAL_URL } from '@/constants/artwork.constants';

vi.mock('@/components/artwork/editor/onboarding/SharedLayerAnimation', () => ({
  default: ({ className }: { className?: string }) => (
    <div data-testid='shared-layer-animation' className={className} />
  ),
}));

function renderPanel() {
  const onGotIt = vi.fn();
  const onDismissForSession = vi.fn();
  render(
    <SharedLayerOnboardingPanel onGotIt={onGotIt} onDismissForSession={onDismissForSession} />,
  );
  return { onGotIt, onDismissForSession };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('SharedLayerOnboardingPanel', () => {
  it('renders the onboarding dialog with its copy and animation in a portal', () => {
    renderPanel();

    const dialog = screen.getByRole('dialog', { name: 'Shared layer onboarding' });
    expect(dialog).toHaveTextContent('Share layers');
    expect(dialog).toHaveTextContent('same personalization');
    expect(screen.getByTestId('shared-layer-animation')).toBeInTheDocument();
    expect(dialog.closest('body')).toBe(document.body);
  });

  it('"Got it" confirms and "View tutorial" opens the tutorial in a new tab', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    const { onGotIt, onDismissForSession } = renderPanel();

    await userEvent.click(screen.getByRole('button', { name: 'Got it' }));
    expect(onGotIt).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole('button', { name: 'View tutorial' }));
    expect(open).toHaveBeenCalledWith(SHARED_LAYER_TUTORIAL_URL, '_blank', 'noopener,noreferrer');
    expect(onDismissForSession).not.toHaveBeenCalled();
  });

  it('Escape dismisses for the session and is swallowed before the editor sees it', () => {
    const { onDismissForSession, onGotIt } = renderPanel();
    const editorKeyDown = vi.fn();
    document.addEventListener('keydown', editorKeyDown);

    fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(onDismissForSession).toHaveBeenCalledTimes(1);
    expect(onGotIt).not.toHaveBeenCalled();
    expect(editorKeyDown).not.toHaveBeenCalled();
    document.removeEventListener('keydown', editorKeyDown);
  });

  it('clicking the scrim dismisses for the session', () => {
    const { onDismissForSession } = renderPanel();
    const dialog = screen.getByRole('dialog', { name: 'Shared layer onboarding' });
    const scrim = dialog.previousElementSibling as HTMLElement;

    fireEvent.click(scrim);

    expect(onDismissForSession).toHaveBeenCalledTimes(1);
  });
});
