import { beforeEach, describe, expect, it, vi } from 'vitest';

const sdk = vi.hoisted(() => ({
  runtimePluginsControllerListPlugins: vi.fn(),
  runtimePluginsControllerListVersions: vi.fn(),
  runtimePluginsControllerUploadVersion: vi.fn(),
}));
const stageFiles = vi.hoisted(() => vi.fn());

vi.mock('@/lib/api/sdk.gen', () => ({ RuntimePlugins: sdk }));
vi.mock('@/lib/services/upload.service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/services/upload.service')>()),
  stageFiles,
}));

import {
  fetchPluginVersions,
  fetchShopPlugins,
  uploadErrorMessage,
  uploadPluginVersion,
} from '@/lib/services/runtimePlugin.service';
import { StorageUploadError } from '@/lib/services/upload.service';
import { UploadValidationError } from '@/utils/uploadValidation.util';

const version = (pluginId: string, v: string) => ({
  pluginId,
  version: v,
  sha256: 'abc',
  manifest: { id: pluginId, version: v, name: 'Badge' },
  bundleUrl: `https://cdn/${pluginId}/${v}.js`,
  iconUrl: null,
  bundleSize: 1200,
  createdAt: '2026-11-30T00:00:00.000Z',
});

const page = (data: unknown[], nextPage?: number) => ({
  data: { data: { data, pagination: { nextPage } }, message: 'OK', timestamp: '' },
});

const apiError = (statusCode: number, message = 'refused') => ({
  timestamp: '',
  statusCode,
  error: 'Error',
  message,
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe('fetchShopPlugins', () => {
  it('reads every page of the shop plugins', async () => {
    sdk.runtimePluginsControllerListPlugins
      .mockResolvedValueOnce(page([version('acme.badge', '1.1.0')], 2))
      .mockResolvedValueOnce(page([version('acme.frame', '1.0.0')]));

    const plugins = await fetchShopPlugins();

    expect(plugins.map((plugin) => plugin.pluginId)).toEqual(['acme.badge', 'acme.frame']);
  });
});

describe('fetchPluginVersions', () => {
  it("reads every page of one plugin's versions, newest first as the server orders them", async () => {
    sdk.runtimePluginsControllerListVersions
      .mockResolvedValueOnce(page([version('acme.badge', '1.1.0')], 2))
      .mockResolvedValueOnce(page([version('acme.badge', '1.0.0')]));

    const versions = await fetchPluginVersions('acme.badge');

    expect(versions.map((entry) => entry.version)).toEqual(['1.1.0', '1.0.0']);
    expect(sdk.runtimePluginsControllerListVersions).toHaveBeenCalledWith(
      expect.objectContaining({ path: { pluginId: 'acme.badge' }, query: { page: 2, limit: 100 } }),
    );
  });
});

describe('uploadPluginVersion', () => {
  const bundle = new File(['var plugin = {};'], 'plugin.js');
  const icon = new File(['<svg/>'], 'icon.svg');

  it('stages the bundle and icon, then posts the manifest text with their refs', async () => {
    stageFiles
      .mockResolvedValueOnce([{ fileName: 'plugin.js', key: 'tmp/bundle' }])
      .mockResolvedValueOnce([{ fileName: 'icon.svg', key: 'tmp/icon' }]);
    sdk.runtimePluginsControllerUploadVersion.mockResolvedValue({
      data: { data: version('acme.badge', '1.2.0'), message: 'OK', timestamp: '' },
    });

    const created = await uploadPluginVersion({
      manifestText: '{"id":"acme.badge"}',
      bundle,
      icon,
    });

    expect(created.version).toBe('1.2.0');
    expect(stageFiles).toHaveBeenNthCalledWith(1, 'plugin_bundle', [bundle], { signal: undefined });
    expect(stageFiles).toHaveBeenNthCalledWith(2, 'plugin_icon', [icon], { signal: undefined });
    expect(sdk.runtimePluginsControllerUploadVersion).toHaveBeenCalledWith(
      expect.objectContaining({
        body: {
          manifest: '{"id":"acme.badge"}',
          bundle: { fileName: 'plugin.js', key: 'tmp/bundle' },
          icon: { fileName: 'icon.svg', key: 'tmp/icon' },
        },
        throwOnError: true,
      }),
    );
  });

  it('sends no icon when there is none', async () => {
    stageFiles.mockResolvedValueOnce([{ fileName: 'plugin.js', key: 'tmp/bundle' }]);
    sdk.runtimePluginsControllerUploadVersion.mockResolvedValue({
      data: { data: version('acme.badge', '1.2.0'), message: 'OK', timestamp: '' },
    });

    await uploadPluginVersion({ manifestText: '{}', bundle, icon: null });

    expect(stageFiles).toHaveBeenCalledTimes(1);
    expect(sdk.runtimePluginsControllerUploadVersion.mock.calls[0][0].body).not.toHaveProperty(
      'icon',
    );
  });
});

describe('uploadErrorMessage', () => {
  it('explains that a version cannot be uploaded twice', () => {
    expect(uploadErrorMessage(apiError(409))).toMatch(/already exists/);
  });

  it('explains the shop quota on 403', () => {
    expect(uploadErrorMessage(apiError(403))).toMatch(/200 versions/);
  });

  it('explains the file limits on 413', () => {
    expect(uploadErrorMessage(apiError(413))).toMatch(/5 MB/);
  });

  it("shows the server's reason for a refused manifest or bundle", () => {
    expect(uploadErrorMessage(apiError(400, 'propsSchema: unknown keyword'))).toBe(
      'propsSchema: unknown keyword',
    );
  });

  it('shows the file check message for a file the upload validator refused', () => {
    const error = new UploadValidationError('plugin.js', 'size', 'plugin.js: too big');

    expect(uploadErrorMessage(error)).toBe('plugin.js: too big');
  });

  it('asks to retry when storage refused a file', () => {
    expect(uploadErrorMessage(new StorageUploadError('plugin.js', 500))).toMatch(/try again/);
  });

  it('falls back to a generic message', () => {
    expect(uploadErrorMessage(new Error('boom'))).toBe('Upload failed. Please try again.');
  });
});
