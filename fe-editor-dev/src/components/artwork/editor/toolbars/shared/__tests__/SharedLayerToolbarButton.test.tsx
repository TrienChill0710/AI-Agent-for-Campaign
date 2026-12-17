import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SharedLayerToolbarButton from '@/components/artwork/editor/toolbars/shared/SharedLayerToolbarButton';
import { useSharedLayerOnboardingStore } from '@/stores/sharedLayerOnboardingStore';

const onboarding = () => useSharedLayerOnboardingStore.getState();
const TOOLTIP = 'What are share layers?';

function renderButton(props: Partial<React.ComponentProps<typeof SharedLayerToolbarButton>> = {}) {
  render(<SharedLayerToolbarButton label='Create shared layer' {...props} />);
  const button = screen.getByRole('button', { name: 'Create shared layer' });
  const hoverArea = button.parentElement as HTMLElement;
  return { button, hoverArea };
}

beforeEach(() => {
  vi.useFakeTimers();
  useSharedLayerOnboardingStore.setState({
    isPanelOpen: false,
    hoverRequestCount: 0,
    createdTooltip: null,
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('SharedLayerToolbarButton', () => {
  it('fires onClick and reflects the active state', () => {
    const onClick = vi.fn();
    const { button } = renderButton({ onClick, active: true });

    fireEvent.click(button);

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(button).toHaveAttribute('aria-pressed', 'true');
  });

  it('requests the hover onboarding after a short hover, then shows the tooltip', () => {
    const { hoverArea } = renderButton();

    fireEvent.mouseEnter(hoverArea);
    expect(onboarding().hoverRequestCount).toBe(0);
    expect(screen.queryByText(TOOLTIP)).toBeNull();

    act(() => vi.advanceTimersByTime(300));
    expect(onboarding().hoverRequestCount).toBe(1);
    expect(screen.queryByText(TOOLTIP)).toBeNull();

    act(() => vi.advanceTimersByTime(1300));
    expect(screen.getByText(TOOLTIP)).toBeInTheDocument();
  });

  it('cancels both timers when the pointer leaves early', () => {
    const { hoverArea } = renderButton();

    fireEvent.mouseEnter(hoverArea);
    act(() => vi.advanceTimersByTime(200));
    fireEvent.mouseLeave(hoverArea);
    act(() => vi.advanceTimersByTime(5000));

    expect(onboarding().hoverRequestCount).toBe(0);
    expect(screen.queryByText(TOOLTIP)).toBeNull();
  });

  it('hides the tooltip on leave and never shows it while the onboarding panel is open', () => {
    const { hoverArea } = renderButton();

    fireEvent.mouseEnter(hoverArea);
    act(() => vi.advanceTimersByTime(1600));
    expect(screen.getByText(TOOLTIP)).toBeInTheDocument();
    fireEvent.mouseLeave(hoverArea);
    expect(screen.queryByText(TOOLTIP)).toBeNull();

    act(() => onboarding().openPanel());
    fireEvent.mouseEnter(hoverArea);
    act(() => vi.advanceTimersByTime(1600));
    expect(screen.queryByText(TOOLTIP)).toBeNull();
  });

  it('closes the tooltip as soon as the onboarding panel opens', () => {
    const { hoverArea } = renderButton();
    fireEvent.mouseEnter(hoverArea);
    act(() => vi.advanceTimersByTime(1600));
    expect(screen.getByText(TOOLTIP)).toBeInTheDocument();

    act(() => onboarding().openPanel());

    expect(screen.queryByText(TOOLTIP)).toBeNull();
  });

  it('clicking the tooltip opens the onboarding panel without triggering the action', () => {
    const onClick = vi.fn();
    const { hoverArea } = renderButton({ onClick });
    fireEvent.mouseEnter(hoverArea);
    act(() => vi.advanceTimersByTime(1600));

    fireEvent.click(screen.getByText(TOOLTIP));

    expect(onboarding().isPanelOpen).toBe(true);
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.queryByText(TOOLTIP)).toBeNull();
  });
});
