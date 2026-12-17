import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AddLayoutOnboardingPanel from '@/components/artwork/editor/onboarding/AddLayoutOnboardingPanel';
import { ADD_LAYOUT_TUTORIAL_URL } from '@/constants/artwork.constants';
import { ARTWORK_ONBOARDING_STORAGE_KEY } from '@/constants/editor.constants';
import { useAddLayoutOnboardingStore } from '@/stores/addLayoutOnboardingStore';

vi.mock('@/components/artwork/editor/onboarding/AddLayoutAnimation', () => ({
  default: ({ className }: { className?: string }) => (
    <div data-testid='add-layout-animation' className={className} />
  ),
}));

const onboarding = () => useAddLayoutOnboardingStore.getState();
const dialog = () => screen.getByRole('dialog', { name: 'Add layout onboarding' });

beforeEach(() => {
  localStorage.clear();
  useAddLayoutOnboardingStore.setState({ isPanelOpen: true, hiddenForSession: false });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('AddLayoutOnboardingPanel', () => {
  it('renders the add-layout copy and animation in a portal', () => {
    const { container } = render(<AddLayoutOnboardingPanel />);

    expect(dialog()).toHaveTextContent('Add layout');
    expect(dialog()).toHaveTextContent('Each layout becomes an option so your buyer can choose.');
    expect(screen.getByTestId('add-layout-animation')).toBeInTheDocument();
    expect(container).toBeEmptyDOMElement();
  });

  it('"Got it" closes the panel for good', async () => {
    render(<AddLayoutOnboardingPanel />);

    await userEvent.click(screen.getByRole('button', { name: 'Got it' }));

    expect(onboarding().isPanelOpen).toBe(false);
    expect(onboarding().hiddenForSession).toBe(false);
    expect(JSON.parse(localStorage.getItem(ARTWORK_ONBOARDING_STORAGE_KEY) ?? '{}')).toEqual({
      'addLayout-panel': true,
    });
  });

  it('"View tutorial" opens the tutorial in a new tab and keeps the panel open', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    render(<AddLayoutOnboardingPanel />);

    await userEvent.click(screen.getByRole('button', { name: 'View tutorial' }));

    expect(open).toHaveBeenCalledWith(ADD_LAYOUT_TUTORIAL_URL, '_blank', 'noopener,noreferrer');
    expect(onboarding().isPanelOpen).toBe(true);
  });

  it('Escape dismisses for the session and is swallowed before the editor sees it', () => {
    render(<AddLayoutOnboardingPanel />);
    const editorKeyDown = vi.fn();
    document.addEventListener('keydown', editorKeyDown);

    fireEvent.keyDown(document.body, { key: 'Escape' });
    document.removeEventListener('keydown', editorKeyDown);

    expect(onboarding()).toMatchObject({ isPanelOpen: false, hiddenForSession: true });
    expect(localStorage.getItem(ARTWORK_ONBOARDING_STORAGE_KEY)).toBeNull();
    expect(editorKeyDown).not.toHaveBeenCalled();
  });

  it('ignores other keys', () => {
    render(<AddLayoutOnboardingPanel />);

    fireEvent.keyDown(document.body, { key: 'Enter' });

    expect(onboarding().isPanelOpen).toBe(true);
  });

  it('clicking the scrim dismisses for the session', () => {
    render(<AddLayoutOnboardingPanel />);

    fireEvent.click(dialog().previousElementSibling as HTMLElement);

    expect(onboarding()).toMatchObject({ isPanelOpen: false, hiddenForSession: true });
  });

  it('stops listening for Escape once unmounted', () => {
    const { unmount } = render(<AddLayoutOnboardingPanel />);
    unmount();

    fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(onboarding().hiddenForSession).toBe(false);
  });
});
