import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkColor } from '@makeit-pod/core/artwork/model/layer.base';
import type { ArtworkLayoutBackgroundConfig } from '@makeit-pod/core/artwork/model/layout';
import { DEFAULT_LAYOUT_BACKGROUND } from '@makeit-pod/core/artwork/model/layoutDefaults';
import LayoutBackgroundPanel from '@/components/artwork/editor/panels/layout/LayoutBackgroundPanel';
import { layout } from '@/stores/artwork/__tests__/artworkPagesTestFixtures';
import { useLayoutBackgroundPanelStore } from '@/stores/artwork/layoutBackgroundPanelStore';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

type PickerProps = {
  color: ArtworkColor;
  selectedColor: ArtworkColor | undefined;
  onChange: (color: ArtworkColor) => void;
};

let picker: PickerProps;
vi.mock('@/components/artwork/editor/panels/presets/color/SolidColorPicker', () => ({
  default: (props: PickerProps) => {
    picker = props;
    return <div data-testid='solid-color-picker' />;
  },
}));

const RED: Partial<ArtworkLayoutBackgroundConfig> = {
  mode: 'custom',
  customMode: 'solid',
  customColorHex: '#FF0000',
  customOpacity: 100,
};
const TRANSPARENT: Partial<ArtworkLayoutBackgroundConfig> = {
  mode: 'transparent',
  customColorHex: '#FF0000',
};

const editor = () => useArtworkEditorStore.getState();
const panel = () => useLayoutBackgroundPanelStore.getState();
const background = (id = 'layout-1') =>
  editor().layoutItems.find((item) => item.id === id)?.background;

function setup(overrides: Partial<ArtworkLayoutBackgroundConfig> = RED) {
  editor().hydrate({
    layoutItems: [
      layout({ id: 'layout-1', background: { ...DEFAULT_LAYOUT_BACKGROUND, ...overrides } }),
      layout({ id: 'layout-2', xCoordinate: 1000 }),
    ],
    activeLayoutId: 'layout-1',
    selectedLayoutIds: ['layout-1'],
  });
  panel().toggle('layout-1');
  return render(<LayoutBackgroundPanel />);
}

const change = (color: ArtworkColor) => act(() => picker.onChange(color));

beforeEach(() => {
  useLayoutBackgroundPanelStore.setState({ layoutId: null });
});

describe('LayoutBackgroundPanel', () => {
  it('renders nothing while closed', () => {
    editor().hydrate({
      layoutItems: [layout({ id: 'layout-1' })],
      activeLayoutId: 'layout-1',
      selectedLayoutIds: ['layout-1'],
    });
    const { container } = render(<LayoutBackgroundPanel />);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows the "Choose color" panel with the layout colour selected', () => {
    setup();

    expect(screen.getByRole('complementary', { name: 'Choose color' })).toBeInTheDocument();
    expect(picker.color).toEqual({ hex: '#FF0000', alpha: 100 });
    expect(picker.selectedColor).toEqual({ hex: '#FF0000', alpha: 100 });
  });

  it('selects no swatch for a transparent layout', () => {
    setup(TRANSPARENT);

    expect(picker.color).toEqual({ hex: '#FF0000', alpha: 0 });
    expect(picker.selectedColor).toBeUndefined();
  });

  it('closes from the header button', () => {
    const { container } = setup();

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(panel().layoutId).toBeNull();
    expect(container).toBeEmptyDOMElement();
  });

  it('writes a new colour to the layout as a custom solid background', () => {
    setup();

    change({ hex: '#00FF00', alpha: 60 });

    expect(background()).toMatchObject({
      mode: 'custom',
      customMode: 'solid',
      customColorHex: '#00FF00',
      customOpacity: 60,
    });
    expect(background('layout-2')).toEqual(DEFAULT_LAYOUT_BACKGROUND);
  });

  it('ignores a change that keeps the same colour and opacity', () => {
    setup({ mode: 'white' });
    const before = editor().layoutItems;

    change({ hex: '#ffffff', alpha: 100 });
    change({ hex: '#FFFFFF' });

    expect(editor().layoutItems).toBe(before);
    expect(background()?.mode).toBe('white');
  });

  it('switches to the transparent background at 0% opacity and keeps the hex', () => {
    setup();

    change({ hex: '#FF0000', alpha: 0 });

    expect(background()).toMatchObject({ mode: 'transparent', customColorHex: '#FF0000' });
    expect(picker.color).toEqual({ hex: '#FF0000', alpha: 0 });
  });

  it('reveals a colour picked on a transparent layout at full opacity', () => {
    setup(TRANSPARENT);

    change({ hex: '#0000FF', alpha: 0 });

    expect(background()).toMatchObject({
      mode: 'custom',
      customColorHex: '#0000FF',
      customOpacity: 100,
    });
  });

  it('keeps an explicit opacity chosen on a transparent layout', () => {
    setup(TRANSPARENT);

    change({ hex: '#FF0000', alpha: 35 });

    expect(background()).toMatchObject({
      mode: 'custom',
      customColorHex: '#FF0000',
      customOpacity: 35,
    });
  });

  it('closes when another layout becomes the selection', () => {
    const { container } = setup();

    act(() =>
      useArtworkEditorStore.setState({
        activeLayoutId: 'layout-2',
        selectedLayoutIds: ['layout-2'],
      }),
    );

    expect(panel().layoutId).toBeNull();
    expect(container).toBeEmptyDOMElement();
  });

  it('closes when several layouts are selected', () => {
    setup();

    act(() => useArtworkEditorStore.setState({ selectedLayoutIds: ['layout-1', 'layout-2'] }));

    expect(panel().layoutId).toBeNull();
  });

  it('closes when a layer is selected', () => {
    setup();

    act(() => useArtworkEditorStore.setState({ primarySelectedLayerId: 'layer-1' }));

    expect(panel().layoutId).toBeNull();
  });

  it('closes when the layout is deleted', () => {
    setup();

    act(() =>
      useArtworkEditorStore.setState({
        layoutItems: editor().layoutItems.filter((item) => item.id !== 'layout-1'),
      }),
    );

    expect(panel().layoutId).toBeNull();
  });
});
