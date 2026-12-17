import { describe, expect, it } from 'vitest';
import { addToLayerSet, addToLayerUI, pluginNames, scaffoldFiles } from '../scaffold.mjs';

const LAYER_SET = `import { BUILTIN_LAYERS, createLayerSet } from '@makeit-pod/core/artwork/layers/layerSet';
import { reportLayerPluginError } from '@/lib/artwork/layerPluginErrors';

export const artworkLayerSet = createLayerSet(
  { ...BUILTIN_LAYERS },
  { onPluginError: reportLayerPluginError },
);
`;

const LAYER_UI = `'use client';

import { BUILTIN_LAYER_UI } from '@/components/artwork/editor/layers/builtinLayerUI';
import { artworkLayerSet } from '@/lib/artwork/layerSet';

export const layerUI = createLayerUISet(artworkLayerSet, {
  ...BUILTIN_LAYER_UI,
} satisfies LayerUIByKind);
`;

describe('pluginNames', () => {
  it('derives every name of a namespaced kind', () => {
    expect(pluginNames({ kind: 'acme.badge' })).toEqual({
      kind: 'acme.badge',
      camel: 'acmeBadge',
      pascal: 'AcmeBadge',
      type: 'ACME_BADGE',
      idPrefix: 'acme.badge',
      label: 'Acme badge',
      dir: 'src/layerPlugins/acme.badge',
    });
  });

  it('takes an explicit type and label', () => {
    const names = pluginNames({ kind: 'qrcode', type: 'QR_CODE', label: 'QR code' });

    expect(names.type).toBe('QR_CODE');
    expect(names.label).toBe('QR code');
  });

  it('refuses a kind that is not lowercase words joined by dots or dashes', () => {
    expect(() => pluginNames({ kind: 'Acme Badge' })).toThrow('kind');
  });
});

describe('scaffoldFiles', () => {
  const files = scaffoldFiles(pluginNames({ kind: 'acme.badge' }));

  it('writes the data half, the UI half and a contract test', () => {
    expect(Object.keys(files).sort()).toEqual([
      'src/layerPlugins/acme.badge/__tests__/plugin.test.ts',
      'src/layerPlugins/acme.badge/data/bake.ts',
      'src/layerPlugins/acme.badge/data/defaults.ts',
      'src/layerPlugins/acme.badge/data/definition.ts',
      'src/layerPlugins/acme.badge/data/schema.ts',
      'src/layerPlugins/acme.badge/ui/AcmeBadgePropertyPanel.tsx',
      'src/layerPlugins/acme.badge/ui/ArtworkAcmeBadgeCanvasItem.tsx',
      'src/layerPlugins/acme.badge/ui/index.ts',
    ]);
  });

  it('keeps the data half on the plugin API of core', () => {
    const dataImports = Object.entries(files)
      .filter(([path]) => path.includes('/data/'))
      .flatMap(([, source]) => [...source.matchAll(/from '(@makeit-pod\/core\/[^']+)'/g)])
      .map((match) => match[1]);

    expect(new Set(dataImports)).toEqual(new Set(['@makeit-pod/core/artwork/plugin/api']));
  });

  it('declares the kind for the layer kind map', () => {
    expect(files['src/layerPlugins/acme.badge/data/schema.ts']).toContain(
      "declare module '@makeit-pod/core/artwork/plugin/kinds'",
    );
  });
});

describe('composition files', () => {
  const names = pluginNames({ kind: 'acme.badge' });

  it('adds the definition to the layer set once', () => {
    const once = addToLayerSet(LAYER_SET, names);

    expect(once).toContain(
      "import { acmeBadgeLayerDefinition } from '@/layerPlugins/acme.badge/data/definition';",
    );
    expect(once).toContain("{ ...BUILTIN_LAYERS, 'acme.badge': acmeBadgeLayerDefinition }");
    expect(addToLayerSet(once, names)).toBe(once);
  });

  it('adds the UI to the layer UI set once', () => {
    const once = addToLayerUI(LAYER_UI, names);

    expect(once).toContain("import { acmeBadgeLayerUI } from '@/layerPlugins/acme.badge/ui';");
    expect(once).toContain("  ...BUILTIN_LAYER_UI,\n  'acme.badge': acmeBadgeLayerUI,\n}");
    expect(addToLayerUI(once, names)).toBe(once);
  });
});
