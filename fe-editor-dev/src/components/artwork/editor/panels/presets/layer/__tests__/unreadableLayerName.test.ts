import { describe, expect, it } from 'vitest';
import { getLayerName } from '@/components/artwork/editor/panels/presets/layer/layerName';

describe('getLayerName for a runtime plugin layer the editor cannot read', () => {
  it('names the missing plugin version and says the layer is not displayed', () => {
    const layer = {
      type: 'UNKNOWN_KIND',
      id: '99',
      zCoordinate: 1,
      raw: {
        id: 99,
        type: 'PLUGIN',
        config: { pluginId: 'acme.badge', pluginVersion: '1.0.0', pluginSha256: 'a'.repeat(64) },
      },
    };
    expect(getLayerName(layer as never, [])).toBe("acme.badge 1.0.0 (can't be displayed)");
  });
});
