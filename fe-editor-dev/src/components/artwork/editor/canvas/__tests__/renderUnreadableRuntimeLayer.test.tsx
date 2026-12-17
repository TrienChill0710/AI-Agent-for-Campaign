import { isValidElement } from 'react';
import { describe, expect, it } from 'vitest';
import UnreadableRuntimeLayer from '@/components/artwork/editor/layers/runtimePlugin/UnreadableRuntimeLayer';
import { renderLayer } from '@/components/artwork/editor/canvas/artworkLayerRenderers';

const board = { id: '10', layers: [] } as never;
const noop = () => {};

describe('renderLayer for layers the editor cannot read', () => {
  it('marks where an unreadable runtime plugin layer sits', () => {
    const layer = {
      type: 'UNKNOWN_KIND',
      id: '99',
      zCoordinate: 1,
      raw: {
        id: 99,
        type: 'PLUGIN',
        xCoordinate: 10,
        yCoordinate: 20,
        width: 100,
        height: 50,
        config: { pluginId: 'acme.badge', pluginVersion: '1.0.0', pluginSha256: 'a'.repeat(64) },
      },
    };
    const node = renderLayer(board, layer as never, 0, {} as never, () => undefined, noop);
    expect(isValidElement(node) && node.type).toBe(UnreadableRuntimeLayer);
    expect(isValidElement(node) && (node.props as { label: string }).label).toBe(
      "acme.badge 1.0.0 can't be displayed",
    );
  });

  it('draws nothing for another unknown kind', () => {
    const layer = {
      type: 'UNKNOWN_KIND',
      id: '5',
      zCoordinate: 1,
      raw: { id: 5, type: 'HOLOGRAM' },
    };
    expect(renderLayer(board, layer as never, 0, {} as never, () => undefined, noop)).toBeNull();
  });
});
