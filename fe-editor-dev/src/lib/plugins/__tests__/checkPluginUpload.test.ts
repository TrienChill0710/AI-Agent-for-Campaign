import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { checkPluginUpload } from '../checkPluginUpload';

const BUNDLE = 'var plugin = { bake: function () { return null; } };';
const sha256 = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex');

const manifestOf = (overrides: Record<string, unknown> = {}) => ({
  id: 'acme.badge',
  version: '1.2.0',
  protocol: 1,
  type: 'ACME_BADGE',
  name: 'Badge',
  defaultSize: { width: 240, height: 240 },
  defaults: { label: 'Hi' },
  propsSchema: {
    type: 'object',
    required: ['label'],
    properties: { label: { type: 'string', title: 'Label' } },
  },
  bundle: { sha256: sha256(BUNDLE) },
  ...overrides,
});

const fileOf = (content: string, name: string) => new File([content], name);
const manifestFile = (overrides?: Record<string, unknown>) =>
  fileOf(JSON.stringify(manifestOf(overrides)), 'manifest.json');
const bundleFile = (content = BUNDLE) => fileOf(content, 'plugin.js');

describe('checkPluginUpload', () => {
  it('accepts a valid manifest and bundle, keeping the manifest text as uploaded', async () => {
    const manifest = manifestFile();

    const result = await checkPluginUpload({ manifest, bundle: bundleFile() });

    expect(result).toMatchObject({
      ok: true,
      manifestText: await manifest.text(),
      manifest: { id: 'acme.badge', version: '1.2.0' },
    });
  });

  it('rejects a manifest that is not JSON', async () => {
    const result = await checkPluginUpload({
      manifest: fileOf('{ not json', 'manifest.json'),
      bundle: bundleFile(),
    });

    expect(result).toEqual({
      ok: false,
      issues: [{ field: 'manifest', message: expect.stringMatching(/not valid JSON/) }],
    });
  });

  it('rejects a manifest over 64 KB', async () => {
    const result = await checkPluginUpload({
      manifest: fileOf(' '.repeat(64 * 1024 + 1), 'manifest.json'),
      bundle: bundleFile(),
    });

    expect(result).toEqual({
      ok: false,
      issues: [{ field: 'manifest', message: expect.stringMatching(/64 KB/) }],
    });
  });

  it("lists core's errors for a manifest that does not check", async () => {
    const result = await checkPluginUpload({
      manifest: manifestFile({ id: 'no-vendor' }),
      bundle: bundleFile(),
    });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0].field).toBe('manifest');
    expect(result.issues[0].message).toMatch(/id/);
  });

  it('rejects a bundle whose SHA-256 differs from the manifest', async () => {
    const result = await checkPluginUpload({
      manifest: manifestFile(),
      bundle: bundleFile(`${BUNDLE}\n// changed`),
    });

    expect(result).toEqual({
      ok: false,
      issues: [{ field: 'bundle', message: expect.stringMatching(/SHA-256/) }],
    });
  });

  it('requires an icon when the manifest names one', async () => {
    const result = await checkPluginUpload({
      manifest: manifestFile({ icon: 'icon.svg' }),
      bundle: bundleFile(),
    });

    expect(result).toEqual({
      ok: false,
      issues: [{ field: 'icon', message: expect.stringMatching(/icon\.svg/) }],
    });
  });

  it('rejects an icon whose file name is not the one the manifest names', async () => {
    const result = await checkPluginUpload({
      manifest: manifestFile({ icon: 'icon.svg' }),
      bundle: bundleFile(),
      icon: fileOf('<svg/>', 'badge.svg'),
    });

    expect(result).toEqual({
      ok: false,
      issues: [{ field: 'icon', message: expect.stringMatching(/icon\.svg/) }],
    });
  });

  it('rejects an icon when the manifest names none', async () => {
    const result = await checkPluginUpload({
      manifest: manifestFile(),
      bundle: bundleFile(),
      icon: fileOf('<svg/>', 'icon.svg'),
    });

    expect(result).toEqual({
      ok: false,
      issues: [{ field: 'icon', message: expect.stringMatching(/no icon/) }],
    });
  });

  it('accepts the icon the manifest names', async () => {
    const result = await checkPluginUpload({
      manifest: manifestFile({ icon: 'icon.svg' }),
      bundle: bundleFile(),
      icon: fileOf('<svg/>', 'icon.svg'),
    });

    expect(result.ok).toBe(true);
  });

  it('reports bundle and icon issues together', async () => {
    const result = await checkPluginUpload({
      manifest: manifestFile({ icon: 'icon.svg' }),
      bundle: bundleFile('changed'),
    });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues.map((issue) => issue.field)).toEqual(['bundle', 'icon']);
  });
});
