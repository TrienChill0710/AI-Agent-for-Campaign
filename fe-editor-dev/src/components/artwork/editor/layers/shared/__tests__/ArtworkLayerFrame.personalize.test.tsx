import { act, render } from '@testing-library/react';
import type React from 'react';
import { forwardRef, useImperativeHandle, useRef } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ArtworkLayerFrame from '@/components/artwork/editor/layers/shared/ArtworkLayerFrame';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

type FakeNode = {
  draggable: (value?: boolean) => boolean | undefined;
  opacity: (value?: number) => number | undefined;
};
type GroupProps = Record<string, unknown> & { id?: string; children?: React.ReactNode };

const layerNodes = new Map<string, FakeNode>();
const layerGroupProps = new Map<string, GroupProps>();
const chromeProps: Record<string, unknown>[] = [];
/** The content groups (the clipped node holding the layer's drawing), last rendered last. */
const contentGroups: { node: FakeNode; props: GroupProps }[] = [];
/** Layers `selectIsLayerDimmed` reports as dimmed; poke the store to apply a change. */
const dimmedIds = new Set<string>();

function createFakeNode(): FakeNode & Record<string, unknown> {
  let draggable = false;
  let opacity = 1;
  return {
    draggable: (value?: boolean) => {
      if (value === undefined) return draggable;
      draggable = value;
      return undefined;
    },
    opacity: (value?: number) => {
      if (value === undefined) return opacity;
      opacity = value;
      return undefined;
    },
    getLayer: () => null,
    getClientRect: () => ({ x: 0, y: 0, width: 0, height: 0 }),
    getParent: () => null,
    clearCache: () => {},
    cache: () => {},
  };
}

vi.mock('react-konva', () => ({
  Group: forwardRef<unknown, GroupProps>(function Group(props, ref) {
    const node = useRef(createFakeNode());
    useImperativeHandle(ref, () => node.current);
    const id = typeof props.id === 'string' ? props.id : null;
    if (id) {
      layerNodes.set(id, node.current);
      layerGroupProps.set(id, props);
    }
    if ('clipFunc' in props) contentGroups.push({ node: node.current, props });
    return <>{props.children}</>;
  }),
  Rect: () => null,
}));
vi.mock('@/hooks/artwork/editor/useArtworkPersonalizeMode', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/hooks/artwork/editor/useArtworkPersonalizeMode')>()),
  selectIsLayerDimmed: (_state: unknown, _layoutId: string, layerId: string) =>
    dimmedIds.has(layerId),
}));
vi.mock('@/components/artwork/editor/layers/text/ArtworkTextSelectionChrome', () => ({
  default: (props: Record<string, unknown>) => {
    chromeProps.push(props);
    return null;
  },
}));
vi.mock('@/components/artwork/editor/chrome/ArtworkHoverBorder', () => ({ default: () => null }));
vi.mock('@/hooks/useThemeTokenColor', () => ({ useThemeTokenColor: () => '#000' }));
vi.mock('@/lib/editor/loadRotateCcwKonvaIcon', () => ({ getRotateCcwKonvaIcon: () => null }));

const BOARD = { id: 'board', isCanvas: false, width: 500, height: 500, layers: [] };

const layerOf = (id: string, locked = false, opacity = 100) => ({
  id,
  opacity,
  type: 'IMAGE',
  xCoordinate: 0,
  yCoordinate: 0,
  width: 100,
  height: 100,
  rotation: 0,
  locked,
});

function renderFrame(
  id: string,
  { isSelected = false, locked = false, opacity = 100, onDoubleClick = vi.fn() } = {},
) {
  let renders = 0;
  render(
    <ArtworkLayerFrame
      layoutId='board'
      layer={layerOf(id, locked, opacity)}
      isSelected={isSelected}
      minSize={1}
      onSelect={() => {}}
      onDoubleClick={onDoubleClick}
      zoom={1}
    >
      {() => {
        renders += 1;
        return null;
      }}
    </ArtworkLayerFrame>,
  );
  return { renders: () => renders, onDoubleClick };
}

const setSelectOnly = (on: boolean) =>
  act(() => useArtworkEditorStore.setState({ sharedLayerPickLayoutId: on ? 'board' : null }));

describe('ArtworkLayerFrame on a select-only canvas', () => {
  beforeEach(() => {
    layerNodes.clear();
    layerGroupProps.clear();
    chromeProps.length = 0;
    contentGroups.length = 0;
    dimmedIds.clear();
    useArtworkEditorStore.setState({
      layoutItems: [BOARD] as never,
      sharedLayerPickLayoutId: null,
    });
  });

  it('turns dragging off and back on without re-rendering an unselected layer', () => {
    const frame = renderFrame('a');
    const rendersBefore = frame.renders();
    expect(layerNodes.get('a')?.draggable()).toBe(true);

    setSelectOnly(true);
    expect(layerNodes.get('a')?.draggable()).toBe(false);
    setSelectOnly(false);

    expect(layerNodes.get('a')?.draggable()).toBe(true);
    expect(frame.renders()).toBe(rendersBefore);
  });

  it('passes no draggable prop, which react-konva would write over the node', () => {
    renderFrame('a');

    expect(layerGroupProps.get('a')).not.toHaveProperty('draggable');
  });

  it('keeps a locked layer from dragging after select-only ends', () => {
    renderFrame('a', { locked: true });
    setSelectOnly(true);
    setSelectOnly(false);

    expect(layerNodes.get('a')?.draggable()).toBe(false);
  });

  it('hides the selected layer handles while select-only', () => {
    renderFrame('a', { isSelected: true });
    expect(chromeProps.at(-1)).toMatchObject({ showCornerHandles: true, showRotateHandle: true });

    setSelectOnly(true);

    expect(chromeProps.at(-1)).toMatchObject({
      showCornerHandles: false,
      showEdgeHandles: false,
      showRotateHandle: false,
    });
  });

  it('ignores a double-click while select-only', () => {
    const { onDoubleClick } = renderFrame('a');
    const dblClick = () =>
      (layerGroupProps.get('a')?.onDblClick as (event: unknown) => void)({ cancelBubble: false });

    setSelectOnly(true);
    dblClick();
    expect(onDoubleClick).not.toHaveBeenCalled();

    setSelectOnly(false);
    dblClick();
    expect(onDoubleClick).toHaveBeenCalledTimes(1);
  });
});

const setDimmed = (ids: string[]) =>
  act(() => {
    dimmedIds.clear();
    for (const id of ids) dimmedIds.add(id);
    useArtworkEditorStore.setState({});
  });

describe('ArtworkLayerFrame in Personalize mode', () => {
  beforeEach(() => {
    contentGroups.length = 0;
    dimmedIds.clear();
    useArtworkEditorStore.setState({
      layoutItems: [BOARD] as never,
      sharedLayerPickLayoutId: null,
    });
  });

  it('dims the content and restores it without re-rendering the layer', () => {
    const frame = renderFrame('a');
    const content = contentGroups.at(-1)?.node;
    const rendersBefore = frame.renders();
    expect(content?.opacity()).toBe(1);

    setDimmed(['a']);
    expect(content?.opacity()).toBeCloseTo(0.4);
    setDimmed([]);

    expect(content?.opacity()).toBe(1);
    expect(frame.renders()).toBe(rendersBefore);
  });

  it("dims the layer's own opacity", () => {
    renderFrame('a', { opacity: 50 });
    setDimmed(['a']);

    expect(contentGroups.at(-1)?.node.opacity()).toBeCloseTo(0.2);
  });

  it('passes no opacity prop, which react-konva would write over the node', () => {
    renderFrame('a');

    expect(contentGroups.at(-1)?.props).not.toHaveProperty('opacity');
  });
});
