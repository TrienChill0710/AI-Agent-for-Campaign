import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ZoomControl } from '@/components/common/ZoomControl';

describe('ZoomControl', () => {
  it('shows the rounded zoom percent', () => {
    render(<ZoomControl zoomPercent={87.6} onZoomChange={vi.fn()} onZoomToFit={vi.fn()} />);
    expect(screen.getByRole('button', { name: '88%' })).toBeInTheDocument();
  });

  it('opens the zoom menu with fit / levels / in / out actions', () => {
    render(<ZoomControl zoomPercent={100} onZoomChange={vi.fn()} onZoomToFit={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '100%' }));
    expect(screen.getByRole('button', { name: 'Zoom to fit' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '150%' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Zoom out' })).toBeInTheDocument();
  });

  it('calls onZoomToFit and closes the menu', () => {
    const onZoomToFit = vi.fn();
    render(<ZoomControl zoomPercent={75} onZoomChange={vi.fn()} onZoomToFit={onZoomToFit} />);
    fireEvent.click(screen.getByRole('button', { name: '75%' }));
    fireEvent.click(screen.getByRole('button', { name: 'Zoom to fit' }));
    expect(onZoomToFit).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Zoom in' })).not.toBeInTheDocument();
  });

  it('calls onZoomChange with the selected level and closes the menu', () => {
    const onZoomChange = vi.fn();
    render(<ZoomControl zoomPercent={100} onZoomChange={onZoomChange} onZoomToFit={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '100%' }));
    fireEvent.click(screen.getByRole('button', { name: '150%' }));
    expect(onZoomChange).toHaveBeenCalledWith(150);
    expect(screen.queryByRole('button', { name: 'Zoom in' })).not.toBeInTheDocument();
  });

  it('zooms out to the previous level', () => {
    const onZoomChange = vi.fn();
    render(<ZoomControl zoomPercent={100} onZoomChange={onZoomChange} onZoomToFit={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '100%' }));
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
    expect(onZoomChange).toHaveBeenCalledWith(75);
  });

  it('clamps zoom in at MAX_ZOOM', () => {
    const onZoomChange = vi.fn();
    render(<ZoomControl zoomPercent={200} onZoomChange={onZoomChange} onZoomToFit={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '200%' }));
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(onZoomChange).toHaveBeenCalledWith(200);
  });

  it('closes the menu when clicking outside', () => {
    render(<ZoomControl zoomPercent={100} onZoomChange={vi.fn()} onZoomToFit={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '100%' }));
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('button', { name: 'Zoom in' })).not.toBeInTheDocument();
  });
});
