import { beforeEach, describe, expect, it, vi } from 'vitest';

const toastDanger = vi.hoisted(() => vi.fn());
vi.mock('@/components/system/Toast/Toast', () => ({ default: { danger: toastDanger } }));

import {
  reportLayerPluginError,
  resetLayerPluginErrorReports,
} from '@/lib/artwork/layerPluginErrors';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { RuntimePluginError } from '@makeit-pod/core/artwork/plugin/runtime/runtime';

const error = new Error('boom');

beforeEach(() => {
  toastDanger.mockReset();
  resetLayerPluginErrorReports();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('reportLayerPluginError', () => {
  it('tells the user which kind failed and at what step', () => {
    reportLayerPluginError({ kind: 'acme.badge', stage: 'toApi', layerId: 'b1', error });

    expect(toastDanger).toHaveBeenCalledTimes(1);
    expect(toastDanger.mock.calls[0][0]).toContain('acme.badge');
    expect(toastDanger.mock.calls[0][0]).toContain('save');
  });

  it('shows one toast per kind and step, however many layers fail', () => {
    reportLayerPluginError({ kind: 'acme.badge', stage: 'bake', layerId: 'b1', error });
    reportLayerPluginError({ kind: 'acme.badge', stage: 'bake', layerId: 'b2', error });
    reportLayerPluginError({ kind: 'acme.badge', stage: 'fromApi', layerId: 'b3', error });

    expect(toastDanger).toHaveBeenCalledTimes(2);
  });

  it('logs every failure with its error', () => {
    reportLayerPluginError({ kind: 'acme.badge', stage: 'bake', layerId: 'b1', error });
    reportLayerPluginError({ kind: 'acme.badge', stage: 'bake', layerId: 'b2', error });

    expect(console.error).toHaveBeenCalledTimes(2);
    expect(vi.mocked(console.error).mock.calls[0]).toContain(error);
  });
});

describe('artworkLayerSet', () => {
  it('reports plugin failures to the editor', () => {
    artworkLayerSet.reportError({ kind: 'acme.badge', stage: 'load', error });

    expect(toastDanger).toHaveBeenCalledTimes(1);
  });
});

describe('reportLayerPluginError for runtime plugins', () => {
  it('names the plugin by its id and says what went wrong in the sandbox', () => {
    reportLayerPluginError({
      kind: 'plugin:acme.badge',
      stage: 'bake',
      layerId: 'b1',
      error: new RuntimePluginError('timeout', 'ran past its time budget'),
    });
    expect(toastDanger).toHaveBeenCalledWith(
      'Could not draw "acme.badge" layers.',
      'The plugin took too long. Other layers are not affected.',
    );
  });

  it.each([
    ['memory', 'The plugin ran out of memory.'],
    ['stack', 'The plugin ran out of memory.'],
    ['crashed', 'The plugin stopped working.'],
    ['threw', 'The plugin failed.'],
  ] as const)('explains a %s failure', (failure, sentence) => {
    reportLayerPluginError({
      kind: 'plugin:acme.badge',
      stage: 'hook',
      error: new RuntimePluginError(failure, 'x'),
    });
    expect(toastDanger.mock.calls[0]?.[1]).toBe(`${sentence} Other layers are not affected.`);
  });
});
