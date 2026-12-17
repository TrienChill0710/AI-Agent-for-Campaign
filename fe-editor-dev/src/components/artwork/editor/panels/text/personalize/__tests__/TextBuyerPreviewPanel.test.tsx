import { fireEvent, render, screen } from '@testing-library/react';
import type React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import TextBuyerPreviewPanel from '@/components/artwork/editor/panels/text/personalize/TextBuyerPreviewPanel';

const state = vi.hoisted(() => ({
  pickColor: vi.fn(),
  pickPattern: vi.fn(),
  enabled: { font: false, color: true, pattern: true },
}));

const layer = { id: 'txt', type: 'TEXT', font: { family: 'Inter', weight: 400 } };

vi.mock('@/hooks/artwork/editor/useSelectedArtworkTextLayer', () => ({
  useSelectedArtworkTextLayer: () => ({ selectedLayoutId: 'board-1', selectedTextLayer: layer }),
}));
vi.mock('@/stores/artworkEditorStore', () => ({
  useArtworkEditorStore: (select: (s: unknown) => unknown) =>
    select({ layoutItems: [{ id: 'board-1', layers: [] }] }),
}));
vi.mock('@/components/artwork/editor/panels/shared/buyerPreview/useBuyerPreviewPlacement', () => ({
  useBuyerPreviewPlacement: () => ({ frameRef: { current: null }, onPointerDown: vi.fn() }),
}));
vi.mock('@/components/artwork/editor/panels/shared/buyerPreview/BuyerPreviewLayoutStage', () => ({
  default: () => <div data-testid='stage' />,
}));
vi.mock('@/components/artwork/editor/panels/shared/buyerPreview/resolvePreviewLayers', () => ({
  resolvePreviewLayers: () => [],
}));
vi.mock('@/components/system/Select/Select', () => ({
  default: ({ label }: { label: string }) => <section aria-label={label} />,
  SelectItem: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('@/components/artwork/editor/panels/text/personalize/useTextBuyerPreviewState', () => ({
  useTextBuyerPreviewState: () => ({
    label: '',
    setLabel: vi.fn(),
    previewLayer: layer,
    fonts: {
      isEnabled: state.enabled.font,
      isLoading: false,
      items: [],
      picked: null,
      pick: vi.fn(),
    },
    colors: {
      isEnabled: state.enabled.color,
      isLoading: false,
      items: ['#ff0000', '#00ff00'],
      picked: null,
      pick: state.pickColor,
    },
    patterns: {
      isEnabled: state.enabled.pattern,
      isLoading: false,
      items: [{ id: 7, name: 'Dots', src: '/dots.png' }],
      picked: null,
      pick: state.pickPattern,
    },
  }),
}));

describe('TextBuyerPreviewPanel', () => {
  beforeEach(() => {
    state.pickColor.mockClear();
    state.pickPattern.mockClear();
    state.enabled = { font: false, color: true, pattern: true };
  });

  it('always offers the label and shows the options the seller turned on', () => {
    render(<TextBuyerPreviewPanel />);

    expect(screen.getByTestId('stage')).toBeInTheDocument();
    expect(screen.getByLabelText('Label')).toBeInTheDocument();
    expect(screen.getByText('Color')).toBeInTheDocument();
    expect(screen.getByText('Pattern')).toBeInTheDocument();
    expect(screen.queryByLabelText('Font')).not.toBeInTheDocument();
  });

  it('leaves out an option the seller turned off', () => {
    state.enabled = { font: false, color: false, pattern: true };
    render(<TextBuyerPreviewPanel />);

    expect(screen.queryByText('Color')).not.toBeInTheDocument();
    expect(screen.getByText('Pattern')).toBeInTheDocument();
  });

  it('hands the picked color and pattern to the preview', () => {
    render(<TextBuyerPreviewPanel />);

    fireEvent.click(screen.getByRole('button', { name: '#00ff00' }));
    fireEvent.click(screen.getByRole('button', { name: 'Dots' }));

    expect(state.pickColor).toHaveBeenCalledWith('#00ff00');
    expect(state.pickPattern).toHaveBeenCalledWith({ id: 7, name: 'Dots', src: '/dots.png' });
  });
});
