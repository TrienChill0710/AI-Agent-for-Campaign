import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CanvasToolbar } from '@/components/common/CanvasToolbar';

const baseProps = {
  activeTool: 'select',
  canUndo: true,
  canRedo: true,
  onSelectTool: vi.fn(),
  onUndo: vi.fn(),
  onRedo: vi.fn(),
  zoomPercent: 100,
  onZoomChange: vi.fn(),
  onZoomToFit: vi.fn(),
} as const;

describe('CanvasToolbar', () => {
  it('renders tool, undo/redo, zoom and help controls', () => {
    render(<CanvasToolbar {...baseProps} />);
    expect(screen.getByRole('button', { name: 'Select (V)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Hand tool (H)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Undo (⌘Z)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Redo (⌘⇧Z)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '100%' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Help' })).toBeInTheDocument();
  });

  it('calls onSelectTool for select and hand', () => {
    const onSelectTool = vi.fn();
    render(<CanvasToolbar {...baseProps} onSelectTool={onSelectTool} />);
    fireEvent.click(screen.getByRole('button', { name: 'Select (V)' }));
    expect(onSelectTool).toHaveBeenCalledWith('select');
    fireEvent.click(screen.getByRole('button', { name: 'Hand tool (H)' }));
    expect(onSelectTool).toHaveBeenCalledWith('hand');
  });

  it('wires undo/redo handlers and disables them when unavailable', () => {
    const onUndo = vi.fn();
    const onRedo = vi.fn();
    const { rerender } = render(<CanvasToolbar {...baseProps} onUndo={onUndo} onRedo={onRedo} />);
    fireEvent.click(screen.getByRole('button', { name: 'Undo (⌘Z)' }));
    expect(onUndo).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Redo (⌘⇧Z)' }));
    expect(onRedo).toHaveBeenCalledTimes(1);

    rerender(
      <CanvasToolbar
        {...baseProps}
        canUndo={false}
        canRedo={false}
        onUndo={onUndo}
        onRedo={onRedo}
      />,
    );
    expect(screen.getByRole('button', { name: 'Undo (⌘Z)' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Redo (⌘⇧Z)' })).toBeDisabled();
  });

  it('hides tool buttons when hideToolButtons is set', () => {
    render(<CanvasToolbar {...baseProps} hideToolButtons />);
    expect(screen.queryByRole('button', { name: 'Select (V)' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Hand tool (H)' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Undo (⌘Z)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '100%' })).toBeInTheDocument();
  });

  it('forwards zoom handlers to the zoom menu', () => {
    const onZoomToFit = vi.fn();
    render(<CanvasToolbar {...baseProps} onZoomToFit={onZoomToFit} />);
    fireEvent.click(screen.getByRole('button', { name: '100%' }));
    fireEvent.click(screen.getByRole('button', { name: 'Zoom to fit' }));
    expect(onZoomToFit).toHaveBeenCalledTimes(1);
  });

  it('appends the className prop for editor-specific positioning', () => {
    const { container } = render(<CanvasToolbar {...baseProps} className='translate-y-1' />);
    expect(container.firstChild).toHaveClass('translate-y-1');
  });
});
