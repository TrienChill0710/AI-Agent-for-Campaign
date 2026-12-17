import { createHash } from 'node:crypto';
import type { RuntimePluginPin } from '@makeit-pod/core/artwork/plugin/runtime/layer';
import {
  parseRuntimePluginManifest,
  type RuntimePluginManifest,
} from '@makeit-pod/core/artwork/plugin/runtime/manifest';
import type { RuntimePluginVersionResponseDto } from '@/lib/api/types.gen';
import type { RuntimePluginApi, RuntimePluginRef } from '../source';

/**
 * Sample runtime plugins for tests, built in memory as the registry would publish them
 * (manifest + bundle, the bundle pinned by its sha256). The editor ships none.
 *
 * - `acme.badge` 1.0.0 and 1.1.0: core's sample (`src/artwork/plugin/runtime/__tests__/
 *   badgePlugin.ts` in core): a label laid out by the host, rings, a buyer-editable label.
 *   1.1.0 adds `rings` and migrates 1.0.0 props.
 * - `acme.photo-frame` 1.0.0: a coloured frame around a photo the buyer may upload
 *   (`PERSONALIZATION_UPLOAD` / `IMAGE_UPLOAD`), with an optional logo (an artwork upload;
 *   asked for, not drawn).
 */

export type BadgeVersion = '1.0.0' | '1.1.0';

const sha256 = (code: string) => createHash('sha256').update(code, 'utf8').digest('hex');

const badgeBundle = (version: BadgeVersion) => `var plugin = (function () {
  var VERSION = '${version}';
  function circle(cx, cy, r) {
    var k = 0.5522847498 * r;
    return [
      { type: 'M', x: cx + r, y: cy },
      { type: 'C', x1: cx + r, y1: cy + k, x2: cx + k, y2: cy + r, x: cx, y: cy + r },
      { type: 'C', x1: cx - k, y1: cy + r, x2: cx - r, y2: cy + k, x: cx - r, y: cy },
      { type: 'C', x1: cx - r, y1: cy - k, x2: cx - k, y2: cy - r, x: cx, y: cy - r },
      { type: 'C', x1: cx + k, y1: cy - r, x2: cx + r, y2: cy - k, x: cx + r, y: cy },
      { type: 'Z' },
    ];
  }
  function hex(color) {
    var n = parseInt(color.slice(1), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: 1 };
  }
  var base = { transform: [1, 0, 0, 1, 0, 0], opacity: 1, composite: 'source-over' };
  function node(fields) { var out = {}; for (var k in base) out[k] = base[k]; for (var f in fields) out[f] = fields[f]; return out; }
  return {
    prepare: function (props, frame) {
      return {
        texts: [{ text: props.label, font: { family: props.fontFamily, weight: 600 }, fontSize: 40, align: 'center' }],
        images: props.background ? [{ ref: 'bg', src: props.background }] : [],
      };
    },
    bake: function (props, frame, resolved) {
      var children = [];
      var bg = resolved.images.bg;
      if (bg) children.push(node({ kind: 'image', assetId: 'ref:bg', width: frame.width, height: frame.height }));
      var rings = VERSION === '1.0.0' ? 1 : props.rings;
      for (var i = 0; i < rings; i++) {
        var r = Math.min(frame.width, frame.height) / 2 - 4 - i * 8;
        children.push(node({ kind: 'path', d: circle(frame.width / 2, frame.height / 2, r), fillRule: 'nonzero',
          stroke: { paint: { type: 'solid', color: hex(props.color) }, width: 3, join: 'miter', cap: 'butt', miterLimit: 4 } }));
      }
      var text = resolved.texts[0];
      if (text && text.glyphs.length > 0) {
        var dx = (frame.width - text.bounds.width) / 2 - text.bounds.x;
        var dy = (frame.height - text.bounds.height) / 2 - text.bounds.y;
        children.push(node({ kind: 'glyphs', items: [[0, dx, dy]], fillRule: 'nonzero',
          fill: { type: 'solid', color: hex(props.color) } }));
      }
      return node({ kind: 'group', children: children });
    },
    migrate: function (props, fromVersion) {
      var next = {};
      for (var k in props) next[k] = props[k];
      if (fromVersion === '1.0.0') next.rings = 2;
      return next;
    },
    personalization: {
      enabled: function (props) { return props.allowPersonalize === true; },
      options: function () { return [{ facet: 'BASELINE', type: 'TEXT_INPUT' }]; },
      apply: function (props, frame, values) {
        var text = values.BASELINE && values.BASELINE.text;
        if (typeof text !== 'string') return props;
        var next = {};
        for (var k in props) next[k] = props[k];
        next.label = text.slice(0, 40);
        return next;
      },
    },
  };
})();
`;

const badgeSchema = (version: BadgeVersion) => ({
  type: 'object',
  required: ['label', 'color', 'fontFamily'],
  properties: {
    label: { type: 'string', maxLength: 40, title: 'Label' },
    color: { type: 'string', 'x-makeit': 'color', title: 'Colour' },
    fontFamily: { type: 'string', 'x-makeit': 'fontFamily', title: 'Font' },
    background: { type: 'string', 'x-makeit': 'patternImage', title: 'Background' },
    allowPersonalize: { type: 'boolean', title: 'Buyers can change the label' },
    ...(version === '1.1.0'
      ? { rings: { type: 'integer', minimum: 1, maximum: 5, title: 'Rings' } }
      : {}),
  },
});

const badgeDefaults = (version: BadgeVersion) => ({
  label: 'Hello',
  color: '#112233',
  fontFamily: 'Inter',
  ...(version === '1.1.0' ? { rings: 2 } : {}),
});

const PHOTO_FRAME_BUNDLE = `var plugin = (function () {
  var base = { transform: [1, 0, 0, 1, 0, 0], opacity: 1, composite: 'source-over' };
  function node(fields) { var out = {}; for (var k in base) out[k] = base[k]; for (var f in fields) out[f] = fields[f]; return out; }
  function hex(color) {
    var n = parseInt(color.slice(1), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: 1 };
  }
  function rect(x, y, w, h) {
    return [
      { type: 'M', x: x, y: y }, { type: 'L', x: x + w, y: y },
      { type: 'L', x: x + w, y: y + h }, { type: 'L', x: x, y: y + h }, { type: 'Z' },
    ];
  }
  return {
    prepare: function (props) {
      var images = props.photo ? [{ ref: 'photo', src: props.photo }] : [];
      if (props.logo > 0) images.push({ ref: 'logo', artworkAssetId: props.logo });
      return { images: images };
    },
    bake: function (props, frame, resolved) {
      var pad = Math.min(frame.width, frame.height) * props.border / 100;
      var w = frame.width - 2 * pad;
      var h = frame.height - 2 * pad;
      var children = [
        node({ kind: 'path', d: rect(0, 0, frame.width, frame.height), fillRule: 'nonzero',
          fill: { type: 'solid', color: hex(props.color) } }),
        node({ kind: 'path', d: rect(pad, pad, w, h), fillRule: 'nonzero',
          fill: { type: 'solid', color: { r: 240, g: 240, b: 240, a: 1 } } }),
      ];
      var photo = resolved.images.photo;
      if (photo) {
        // Contain-fit when the size is known, else fill the opening.
        var s = photo.width && photo.height ? Math.min(w / photo.width, h / photo.height) : 0;
        var iw = s ? photo.width * s : w;
        var ih = s ? photo.height * s : h;
        children.push(node({ kind: 'image', assetId: 'ref:photo', width: iw, height: ih,
          transform: [1, 0, 0, 1, pad + (w - iw) / 2, pad + (h - ih) / 2] }));
      }
      return node({ kind: 'group', children: children });
    },
    personalization: {
      enabled: function (props) { return props.allowPersonalize === true; },
      options: function () { return [{ facet: 'PERSONALIZATION_UPLOAD', type: 'IMAGE_UPLOAD' }]; },
      apply: function (props, frame, values) {
        var upload = values.PERSONALIZATION_UPLOAD;
        if (!upload || typeof upload.src !== 'string') return props;
        var next = {};
        for (var k in props) next[k] = props[k];
        next.photo = upload.src;
        return next;
      },
    },
  };
})();
`;

const photoFrameManifest = () => ({
  id: 'acme.photo-frame',
  version: '1.0.0',
  protocol: 1,
  type: 'ACME_PHOTO_FRAME',
  name: 'Photo frame',
  defaultSize: { width: 300, height: 240 },
  defaults: { color: '#d4a373', border: 8, photo: '', logo: 0, allowPersonalize: false },
  propsSchema: {
    type: 'object',
    required: ['color', 'border', 'photo'],
    properties: {
      color: { type: 'string', 'x-makeit': 'color', title: 'Frame colour' },
      border: { type: 'integer', minimum: 0, maximum: 30, title: 'Border (%)' },
      photo: { type: 'string', 'x-makeit': 'patternImage', title: 'Photo' },
      logo: { type: 'integer', 'x-makeit': 'artworkAsset', title: 'Logo' },
      allowPersonalize: { type: 'boolean', title: 'Buyers can upload a photo' },
    },
  },
  personalization: true,
  bundle: { sha256: sha256(PHOTO_FRAME_BUNDLE) },
});

const badgeManifest = (version: BadgeVersion) => ({
  id: 'acme.badge',
  version,
  protocol: 1,
  type: 'ACME_BADGE',
  name: 'Badge',
  defaultSize: { width: 240, height: 240 },
  defaults: badgeDefaults(version),
  propsSchema: badgeSchema(version),
  personalization: true,
  bundle: { sha256: sha256(badgeBundle(version)) },
});

/** Every sample version: its raw manifest (as served) and bundle, by `id@version`. */
const SAMPLES: Record<string, { raw: object; code: string }> = {
  'acme.badge@1.0.0': { raw: badgeManifest('1.0.0'), code: badgeBundle('1.0.0') },
  'acme.badge@1.1.0': { raw: badgeManifest('1.1.0'), code: badgeBundle('1.1.0') },
  'acme.photo-frame@1.0.0': { raw: photoFrameManifest(), code: PHOTO_FRAME_BUNDLE },
};

/** The published files of a sample plugin version, its manifest parsed by core. */
export function pluginFiles(
  id: string,
  version: string,
): { manifest: RuntimePluginManifest; code: string } {
  const sample = SAMPLES[`${id}@${version}`];
  if (!sample) throw new Error(`no sample plugin ${id}@${version}`);
  const parsed = parseRuntimePluginManifest(sample.raw);
  if (!parsed.ok) throw new Error(parsed.errors.join('\n'));
  return { manifest: parsed.manifest, code: sample.code };
}

/** The published files of `acme.badge@version`. */
export function badgeFiles(version: BadgeVersion): {
  manifest: RuntimePluginManifest;
  code: string;
} {
  return pluginFiles('acme.badge', version);
}

/**
 * A `fetch` serving the samples as the static plugin source lays them out
 * (`<base>/<id>/<version>/{manifest.json,plugin.js}`), recording each request; any other
 * URL is a 404.
 */
export function fixtureFetch(base = '/runtime-plugins') {
  const requests: string[] = [];
  const fetcher = async (input: RequestInfo | URL): Promise<Response> => {
    const url = String(input);
    requests.push(url);
    const match = url.startsWith(`${base}/`)
      ? /^([^/]+)\/([^/]+)\/(manifest\.json|plugin\.js)$/.exec(url.slice(base.length + 1))
      : null;
    const sample = match ? SAMPLES[`${match[1]}@${match[2]}`] : undefined;
    if (!match || !sample) return new Response('not found', { status: 404 });
    return new Response(match[3] === 'plugin.js' ? sample.code : JSON.stringify(sample.raw), {
      status: 200,
    });
  };
  return { fetcher: fetcher as typeof fetch, requests };
}

/** The registry entry of a sample version, its bundle served by `fixtureFetch`. */
export function sampleEntry(
  id: string,
  version: string,
  base = '/runtime-plugins',
): RuntimePluginVersionResponseDto {
  const sample = SAMPLES[`${id}@${version}`];
  if (!sample) throw new Error(`no sample plugin ${id}@${version}`);
  const sha256 = createHash('sha256').update(sample.code, 'utf8').digest('hex');
  return {
    pluginId: id,
    version,
    sha256,
    manifest: sample.raw as Record<string, unknown>,
    bundleUrl: `${base}/${id}/${version}/plugin.js`,
    iconUrl: null,
    bundleSize: sample.code.length,
    createdAt: '2026-11-27T00:00:00.000Z',
  };
}

/**
 * The backend registry over the samples: `enabled` are the shop's plugins (`GET /plugins`),
 * and every sample version can be resolved by its pin (`POST /plugins/resolve`).
 */
export function sampleApi(enabled: readonly RuntimePluginRef[] = []): RuntimePluginApi {
  return {
    listPlugins: async () => enabled.map((ref) => sampleEntry(ref.id, ref.version)),
    resolvePins: async (pins: readonly RuntimePluginPin[]) => {
      const versions: RuntimePluginVersionResponseDto[] = [];
      const missing: RuntimePluginPin[] = [];
      for (const pin of pins) {
        const entry = SAMPLES[`${pin.id}@${pin.version}`] ? sampleEntry(pin.id, pin.version) : null;
        if (entry && entry.sha256 === pin.sha256) versions.push(entry);
        else missing.push(pin);
      }
      return { versions, missing };
    },
  };
}

/** Load options over the samples: the registry (`sampleApi`) and their bundles. */
export function sampleSource(enabled: readonly RuntimePluginRef[] = []) {
  const { fetcher, requests } = fixtureFetch();
  return { api: sampleApi(enabled), fetcher, requests };
}

/** `options` with the sample registry, `enabled` as the shop's plugins. */
export function withSamples(
  enabled: readonly RuntimePluginRef[],
  options: object = {},
): { api: RuntimePluginApi } & Record<string, unknown> {
  return { ...options, api: sampleApi(enabled) };
}
