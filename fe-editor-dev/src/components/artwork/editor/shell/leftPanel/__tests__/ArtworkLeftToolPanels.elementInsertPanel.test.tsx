import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ArtworkLeftToolPanels from '../ArtworkLeftToolPanels';

const { handleSelectElement, card } = vi.hoisted(() => ({
  handleSelectElement: vi.fn(),
  card: { bgColor: '#fff', iconBgColor: '#000', textColor: '#000' },
}));

// One kind that inserts on click, one with its own insert panel (the real QR panel).
vi.mock('@/components/artwork/editor/layerKinds', async () => {
  const { default: QrcodeInsertPanel } = await import('@/layerPlugins/qrcode/ui/QrcodeInsertPanel');
  return {
    layerUI: {
      crossword: { kind: 'crossword', label: 'Crossword', insert: { group: 'element', card } },
      qrcode: {
        kind: 'qrcode',
        label: 'QR Code',
        insert: { group: 'element', card, panel: QrcodeInsertPanel },
      },
    },
  };
});
vi.mock('@/hooks/artwork/editor/useArtworkElementPlacement', () => ({
  useArtworkElementPlacement: () => ({ handleSelectElement }),
}));
vi.mock('@/hooks/artwork/editor/useArtworkTextInsertion', () => ({
  useArtworkTextInsertion: () => ({ addPlainText: vi.fn(), addSpecialText: vi.fn() }),
}));
vi.mock('@/hooks/artwork/editor/useImagePresetPlacement', () => ({
  useImagePresetPlacement: () => ({ addPresetAtCenter: vi.fn() }),
}));
vi.mock('@/hooks/artwork/editor/useVectorPresetPlacement', () => ({
  useVectorPresetPlacement: () => ({ addVectorAtCenter: vi.fn() }),
}));

function renderPanels(activePanel: 'element' | 'text' | null = 'element', onClosePanel = vi.fn()) {
  const props = {
    activePanel,
    onClosePanel,
    sharedLayerPickLayoutId: null,
    onExitSharedLayerPick: vi.fn(),
    onCreateSharedLayers: vi.fn(),
    onManageObjects: vi.fn(),
    onSelectObject: vi.fn(),
    onObjectPointerDown: vi.fn(),
    resolveInsertTargetBoard: () => null,
    viewportSize: { width: 1200, height: 800 },
    cancelTextPlacement: vi.fn(),
    beginTextPlacement: vi.fn(),
  };
  const view = render(<ArtworkLeftToolPanels {...props} />);
  return {
    onClosePanel,
    switchTo: (panel: 'element' | null) =>
      view.rerender(<ArtworkLeftToolPanels {...props} activePanel={panel} />),
  };
}

beforeEach(() => vi.clearAllMocks());

describe('ArtworkLeftToolPanels element insert panels', () => {
  it('inserts a kind without an insert panel on click, as before', () => {
    renderPanels();
    fireEvent.click(screen.getByRole('button', { name: 'Crossword' }));
    expect(handleSelectElement).toHaveBeenCalledWith('crossword');
    expect(screen.getByRole('region', { name: 'Element presets' })).toBeTruthy();
  });

  it('opens the QR panel instead of inserting, and its button inserts a QR code', () => {
    renderPanels();
    fireEvent.click(screen.getByRole('button', { name: 'QR Code' }));
    expect(handleSelectElement).not.toHaveBeenCalled();
    expect(screen.getByRole('region', { name: 'QR Code presets' })).toBeTruthy();
    expect(screen.getByText('Template')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Add a QR Code' }));
    expect(handleSelectElement).toHaveBeenCalledWith('qrcode');
    // Stays open for more inserts, like the Text panel.
    expect(screen.getByRole('region', { name: 'QR Code presets' })).toBeTruthy();
  });

  it('forwards a template id from a panel to handleSelectElement, never a press event', async () => {
    const { default: Panel } = await import('@/layerPlugins/wordsearch/ui/WordsearchInsertPanel');
    const { layerUI } = await import('@/components/artwork/editor/layerKinds');
    (layerUI as unknown as Record<string, unknown>).wordsearch = {
      kind: 'wordsearch',
      label: 'Word Search',
      insert: { group: 'element', menuLabel: 'Wordsearch', card, panel: Panel },
    };
    renderPanels();
    fireEvent.click(screen.getByRole('button', { name: 'Wordsearch' }));
    fireEvent.click(screen.getByRole('button', { name: 'Halloween' }));
    expect(handleSelectElement).toHaveBeenCalledWith('wordsearch', 'ws-tpl-halloween');
    fireEvent.click(screen.getByRole('button', { name: 'Add word search' }));
    expect(handleSelectElement).toHaveBeenLastCalledWith('wordsearch');
    delete (layerUI as unknown as Record<string, unknown>).wordsearch;
  });

  it('closes the QR panel with ×, and shows the Element list again next time', () => {
    const { onClosePanel, switchTo } = renderPanels();
    fireEvent.click(screen.getByRole('button', { name: 'QR Code' }));
    fireEvent.click(screen.getAllByRole('button', { name: /close/i })[0]);
    expect(onClosePanel).toHaveBeenCalled();

    switchTo(null);
    switchTo('element');
    expect(screen.getByRole('region', { name: 'Element presets' })).toBeTruthy();
  });
});
