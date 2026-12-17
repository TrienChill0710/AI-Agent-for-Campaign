import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkCrosswordLayer } from '@makeit-pod/core/artwork/layers/crossword/defaults';
import { createDefaultArtworkImageLayer } from '@makeit-pod/core/artwork/layers/image/defaults';
import { createDefaultArtworkStarMapLayer } from '@makeit-pod/core/artwork/layers/starmap/defaults';
import { createDefaultArtworkTextLayer } from '@makeit-pod/core/artwork/layers/text/defaults';
import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import ArtworkRightPropertyPanels from '@/components/artwork/editor/panels/ArtworkRightPropertyPanels';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

// The panel comes from the kind's layer UI, so stand-ins prove the wiring without the
// real panels' own dependencies.
vi.mock('@/components/artwork/editor/layerKinds', () => {
  const panel = (name: string) => () => <div>{name} panel</div>;
  const ui = (kind: string, withPanel = true) => ({
    kind,
    label: kind,
    icon: () => null,
    CanvasItem: () => null,
    PropertyPanel: withPanel ? panel(kind) : undefined,
  });
  return {
    layerUI: {
      text: {
        ...ui('text'),
        personalize: {
          BuyerPreview: ({ mode }: { mode: { layerKind: string; layerId: string } }) => (
            <div>
              {mode.layerKind} preview of {mode.layerId}
            </div>
          ),
          Connector: ({ layerId }: { layerId: string }) => <div>connector to {layerId}</div>,
        },
      },
      image: {
        ...ui('image'),
        personalize: {
          BuyerPreview: ({ mode }: { mode: { mediaKind: string | null } }) => (
            <div>{mode.mediaKind} preview</div>
          ),
        },
      },
      vector: ui('vector'),
      object: ui('object', false),
      starmap: ui('starmap'),
      crossword: ui('crossword'),
    },
  };
});

// The shared connector measures the DOM; a stand-in shows it was chosen.
vi.mock('@/components/artwork/editor/panels/personalize/PersonalizeConnector', () => ({
  default: ({ layerId }: { layerId: string }) => <div>default connector to {layerId}</div>,
}));

const dynamicImage = {
  ...createDefaultArtworkImageLayer({ x: 0, y: 0, zCoordinate: 4 }),
  id: 'img',
  config: { dynamic: true },
};
const starMap = {
  ...createDefaultArtworkStarMapLayer({ x: 0, y: 0, zCoordinate: 1, diameter: 100 }),
  id: 'sky',
};
const crossword = {
  ...createDefaultArtworkCrosswordLayer({ x: 0, y: 0, zCoordinate: 2 }),
  id: 'words',
};
const text = createDefaultArtworkTextLayer({ id: 'txt', x: 0, y: 0, zCoordinate: 3 });

const board: ArtworkLayoutItem = {
  id: 'board-1',
  name: 'Board',
  xCoordinate: 0,
  yCoordinate: 0,
  width: 600,
  height: 400,
  zCoordinate: 1,
  hidden: false,
  locked: false,
  background: { ...DEFAULT_LAYOUT_BACKGROUND },
  layers: [starMap, crossword, text, dynamicImage],
};

const store = () => useArtworkEditorStore.getState();

beforeEach(() => {
  store().hydrate({
    layoutItems: [board],
    activeLayoutId: 'board-1',
    selectedLayoutIds: ['board-1'],
  });
});

describe('ArtworkRightPropertyPanels', () => {
  it('shows the star map UI panel when a star map is selected', () => {
    store().selectLayer('board-1', 'sky', 'starmap');

    render(<ArtworkRightPropertyPanels />);

    expect(screen.getByText('starmap panel')).toBeInTheDocument();
    expect(screen.queryByText('crossword panel')).not.toBeInTheDocument();
  });

  it('shows the crossword UI panel when a crossword is selected', () => {
    store().selectLayer('board-1', 'words', 'crossword');

    render(<ArtworkRightPropertyPanels />);

    expect(screen.getByText('crossword panel')).toBeInTheDocument();
  });

  it('shows no kind panel when nothing is selected', () => {
    render(<ArtworkRightPropertyPanels />);

    expect(screen.queryByText(/ panel$/)).not.toBeInTheDocument();
  });
});

describe('ArtworkRightPropertyPanels — personalize mode', () => {
  it('shows the buyer preview and connector of the layer kind', () => {
    store().selectLayer('board-1', 'txt', 'text');
    store().setPropertyPanelActiveTab('personalize');

    render(<ArtworkRightPropertyPanels />);

    expect(screen.getByText('text preview of txt')).toBeInTheDocument();
    expect(screen.getByText('connector to txt')).toBeInTheDocument();
  });

  it('draws the shared connector for a kind that brings none', () => {
    store().selectLayer('board-1', 'img', 'image');
    store().setPropertyPanelActiveTab('personalize');

    render(<ArtworkRightPropertyPanels />);

    expect(screen.getByText('dynamic-image preview')).toBeInTheDocument();
    expect(screen.getByText('default connector to img')).toBeInTheDocument();
  });

  it('shows no buyer preview on the design tab', () => {
    store().selectLayer('board-1', 'txt', 'text');

    render(<ArtworkRightPropertyPanels />);

    expect(screen.queryByText(/preview of/)).not.toBeInTheDocument();
  });
});

describe('ArtworkRightPropertyPanels — shared layer pick mode', () => {
  it('shows the property panel of the selected layer outside pick mode', () => {
    store().selectLayer('board-1', 'txt', 'text');

    render(<ArtworkRightPropertyPanels />);

    expect(screen.getByText('text panel')).toBeInTheDocument();
  });

  it('hides every property panel while picking layers to share', () => {
    store().enterSharedLayerPick('board-1');
    store().appendLayerSelection('board-1', 'txt', 'text');

    const { container } = render(<ArtworkRightPropertyPanels />);

    expect(container).toBeEmptyDOMElement();
  });

  it('brings the panel back once pick mode ends with the selection kept', () => {
    store().enterSharedLayerPick('board-1');
    store().appendLayerSelection('board-1', 'txt', 'text');
    const { container } = render(<ArtworkRightPropertyPanels />);
    expect(container).toBeEmptyDOMElement();

    act(() => store().exitSharedLayerPick({ keepSelection: true }));

    expect(screen.getByText('text panel')).toBeInTheDocument();
  });
});
