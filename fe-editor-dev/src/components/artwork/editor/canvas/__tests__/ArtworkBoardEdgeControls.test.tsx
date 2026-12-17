import { act, fireEvent, render, screen } from '@testing-library/react';
import type React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ArtworkBoardEdgeControls from '@/components/artwork/editor/canvas/ArtworkBoardEdgeControls';
import { useAddLayoutOnboardingStore } from '@/stores/addLayoutOnboardingStore';
import { layout } from '@/stores/artwork/__tests__/artworkPagesTestFixtures';
import type { ArtworkLayoutDirection } from '@/stores/artworkEditorStore';

const BOARD = layout({ id: 'layout-1', width: 500, height: 400 });
const DIRECTIONS: ArtworkLayoutDirection[] = ['top', 'right', 'bottom', 'left'];

type Props = React.ComponentProps<typeof ArtworkBoardEdgeControls>;

function renderControls(overrides: Partial<Props> = {}) {
  const handlers = {
    onHoveredButtonChange: vi.fn(),
    onCreateLayout: vi.fn(),
    onPreviewLayout: vi.fn(),
    onClearPreviewLayout: vi.fn(),
  };
  const canvas = { onClick: vi.fn(), onPointerDown: vi.fn() };
  const props: Props = {
    board: BOARD,
    blockedDirections: new Set(),
    isActive: false,
    isLayerDragging: false,
    hoverEdge: 'right',
    isBoardHovered: false,
    hoveredButton: null,
    zoom: 1,
    ...handlers,
    ...overrides,
  };
  const view = render(
    <div onClick={canvas.onClick} onPointerDown={canvas.onPointerDown}>
      <ArtworkBoardEdgeControls {...props} />
    </div>,
  );
  const buttons = () => screen.queryAllByRole('button', { name: 'Add layout', hidden: true });
  const button = (direction: ArtworkLayoutDirection) => {
    const index = DIRECTIONS.filter((d) => !props.blockedDirections.has(d)).indexOf(direction);
    return buttons()[index];
  };
  return { ...view, ...handlers, canvas, buttons, button };
}

const onboarding = () => useAddLayoutOnboardingStore.getState();

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  useAddLayoutOnboardingStore.setState({ isPanelOpen: false, hiddenForSession: false });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('ArtworkBoardEdgeControls', () => {
  it('renders nothing when the board is inactive and no edge is hovered', () => {
    const { buttons } = renderControls({ hoverEdge: null });
    expect(buttons()).toHaveLength(0);
  });

  it('renders nothing while suppressed on an inactive board', () => {
    const { buttons } = renderControls({ isLayerDragging: true });
    expect(buttons()).toHaveLength(0);
  });

  it('shows only the button on the hovered edge', () => {
    const { button } = renderControls({ hoverEdge: 'right' });

    expect(button('right')).toHaveStyle({ opacity: '1', pointerEvents: 'auto' });
    for (const direction of ['top', 'bottom', 'left'] as const) {
      expect(button(direction)).toHaveStyle({ opacity: '0', pointerEvents: 'none' });
    }
  });

  it('hides every button on an active board while suppressed', () => {
    const { buttons } = renderControls({ isActive: true, isLayerDragging: true });

    expect(buttons()).toHaveLength(4);
    for (const element of buttons()) {
      expect(element).toHaveStyle({ opacity: '0', pointerEvents: 'none' });
    }
  });

  it('omits the buttons for blocked directions', () => {
    const { buttons } = renderControls({ blockedDirections: new Set(['right', 'top']) });
    expect(buttons()).toHaveLength(2);
  });

  it('centres the button on its edge at a constant on-screen size', () => {
    const { button } = renderControls({ zoom: 0.5, hoverEdge: 'top' });

    expect(button('top')).toHaveStyle({ top: '-22px', transform: 'scale(2)' });
    expect(button('top').className).toContain('left-1/2');
    expect(button('right')).toHaveStyle({ right: '-22px' });
    expect(button('bottom')).toHaveStyle({ bottom: '-22px' });
    expect(button('left')).toHaveStyle({ left: '-22px' });
  });

  it('highlights the hovered button', () => {
    const { button } = renderControls({ hoveredButton: 'right' });

    expect(button('right').className).toContain('bg-(--background-info-default)');
    expect(button('top').className).toContain('bg-(--background-white-default)');
  });

  it('previews the layout and reports the hovered button on pointer enter', () => {
    const { button, onHoveredButtonChange, onPreviewLayout } = renderControls();

    fireEvent.pointerEnter(button('right'));

    expect(onHoveredButtonChange).toHaveBeenCalledWith('right');
    expect(onPreviewLayout).toHaveBeenCalledWith(BOARD, 'right');
  });

  it('clears the preview and the hovered button on pointer leave', () => {
    const { button, onHoveredButtonChange, onClearPreviewLayout } = renderControls();

    fireEvent.pointerEnter(button('right'));
    fireEvent.pointerLeave(button('right'));

    expect(onHoveredButtonChange).toHaveBeenLastCalledWith(null);
    expect(onClearPreviewLayout).toHaveBeenCalledTimes(1);
  });

  it('creates the layout, resets the hover state and clears the preview on click', () => {
    const { button, canvas, onHoveredButtonChange, onCreateLayout, onClearPreviewLayout } =
      renderControls();

    fireEvent.click(button('right'));

    expect(onCreateLayout).toHaveBeenCalledWith('layout-1', 'right');
    expect(onHoveredButtonChange).toHaveBeenCalledWith(null);
    expect(onClearPreviewLayout).toHaveBeenCalledTimes(1);
    expect(canvas.onClick).not.toHaveBeenCalled();
  });

  it('does not let pointer down reach the canvas', () => {
    const { button, canvas } = renderControls();

    fireEvent.pointerDown(button('right'));

    expect(canvas.onPointerDown).not.toHaveBeenCalled();
  });

  it('opens the onboarding panel after hovering the button for 300ms', () => {
    const { button } = renderControls();

    fireEvent.pointerEnter(button('right'));
    act(() => vi.advanceTimersByTime(299));
    expect(onboarding().isPanelOpen).toBe(false);

    act(() => vi.advanceTimersByTime(1));
    expect(onboarding().isPanelOpen).toBe(true);
  });

  it('does not open the onboarding when the pointer leaves early', () => {
    const { button } = renderControls();

    fireEvent.pointerEnter(button('right'));
    act(() => vi.advanceTimersByTime(200));
    fireEvent.pointerLeave(button('right'));
    act(() => vi.advanceTimersByTime(500));

    expect(onboarding().isPanelOpen).toBe(false);
  });

  it('does not open the onboarding when the button is clicked or unmounted first', () => {
    const { button, unmount } = renderControls();

    fireEvent.pointerEnter(button('right'));
    fireEvent.click(button('right'));
    act(() => vi.advanceTimersByTime(500));
    expect(onboarding().isPanelOpen).toBe(false);

    fireEvent.pointerEnter(button('right'));
    unmount();
    act(() => vi.advanceTimersByTime(500));
    expect(onboarding().isPanelOpen).toBe(false);
  });
});
