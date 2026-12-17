import { describe, expect, it, vi } from 'vitest';
import {
  notifyUnreadableRuntimeLayers,
  unreadableRuntimeLayerOf,
  unreadableRuntimeLayers,
  unreadableRuntimeLayersNotice,
} from '../unreadable';

const toastWarn = vi.hoisted(() => vi.fn());
vi.mock('@/components/system/Toast/Toast', () => ({ default: { warn: toastWarn } }));

const pluginRaw = (id: number, pluginId: string, pluginVersion: string) => ({
  id,
  type: 'PLUGIN',
  config: { pluginId, pluginVersion, pluginSha256: 'a'.repeat(64) },
});
const unknown = (raw: object, id = 'u') => ({ type: 'UNKNOWN_KIND', id, zCoordinate: 1, raw });

describe('unreadableRuntimeLayers', () => {
  it('finds the runtime plugin layers that loaded as unknown kinds, inside objects too', () => {
    const document = {
      pages: [
        {
          layoutItems: [
            {
              layers: [
                unknown(pluginRaw(1, 'acme.badge', '1.0.0'), 'a'),
                unknown({ id: 2, type: 'HOLOGRAM' }, 'b'),
                {
                  type: 'OBJECT',
                  id: 'o',
                  layers: [unknown(pluginRaw(3, 'acme.cal', '2.1.0'), 'c')],
                },
                { type: 'TEXT', id: 't' },
              ],
            },
          ],
        },
      ],
    };
    expect(unreadableRuntimeLayers(document)).toEqual([
      { layerId: 'a', pluginId: 'acme.badge', version: '1.0.0' },
      { layerId: 'c', pluginId: 'acme.cal', version: '2.1.0' },
    ]);
  });
});

describe('unreadableRuntimeLayersNotice', () => {
  it('is null when every layer can be displayed', () => {
    expect(unreadableRuntimeLayersNotice([])).toBeNull();
  });

  it('says how many layers, which plugin versions, and that they are kept on save', () => {
    expect(
      unreadableRuntimeLayersNotice([
        { layerId: 'a', pluginId: 'acme.badge', version: '1.0.0' },
        { layerId: 'b', pluginId: 'acme.badge', version: '1.0.0' },
        { layerId: 'c', pluginId: 'acme.cal', version: '2.1.0' },
      ]),
    ).toEqual({
      title: "3 layers can't be displayed",
      description:
        'acme.badge 1.0.0 and acme.cal 2.1.0 are not available. These layers are kept unchanged when you save.',
    });
    expect(
      unreadableRuntimeLayersNotice([{ layerId: 'a', pluginId: 'acme.badge', version: '1.0.0' }])
        ?.title,
    ).toBe("1 layer can't be displayed");
  });
});

describe('unreadableRuntimeLayerOf', () => {
  it('gives the plugin pin of an unknown runtime layer, and null for anything else', () => {
    const layer = unknown(pluginRaw(1, 'acme.badge', '1.0.0'), 'a');
    expect(unreadableRuntimeLayerOf(layer)).toEqual({
      layerId: 'a',
      pluginId: 'acme.badge',
      version: '1.0.0',
      layer,
    });
    expect(unreadableRuntimeLayerOf(unknown({ type: 'HOLOGRAM' }))).toBeNull();
    expect(unreadableRuntimeLayerOf({ type: 'TEXT' })).toBeNull();
  });
});

describe('notifyUnreadableRuntimeLayers', () => {
  it('warns once with the notice, and stays quiet when all is readable', () => {
    notifyUnreadableRuntimeLayers({ pages: [{ layoutItems: [{ layers: [] }] }] });
    expect(toastWarn).not.toHaveBeenCalled();
    notifyUnreadableRuntimeLayers({
      pages: [{ layoutItems: [{ layers: [unknown(pluginRaw(1, 'acme.badge', '1.0.0'))] }] }],
    });
    expect(toastWarn).toHaveBeenCalledWith(
      "1 layer can't be displayed",
      'acme.badge 1.0.0 is not available. These layers are kept unchanged when you save.',
    );
  });
});
