import { describe, expect, it } from 'vitest';
import type { ShopPluginVersion } from '@/lib/services/runtimePlugin.service';
import { formatBundleSize, pluginName } from '@/utils/plugin.util';

const entry = (manifest: Record<string, unknown>) =>
  ({ pluginId: 'acme.badge', manifest }) as unknown as ShopPluginVersion;

describe('pluginName', () => {
  it("uses the manifest's name", () => {
    expect(pluginName(entry({ name: 'Badge' }))).toBe('Badge');
  });

  it('falls back to the plugin id when the manifest has no usable name', () => {
    expect(pluginName(entry({}))).toBe('acme.badge');
    expect(pluginName(entry({ name: '  ' }))).toBe('acme.badge');
  });
});

describe('formatBundleSize', () => {
  it('words bytes, KB and MB', () => {
    expect(formatBundleSize(512)).toBe('512 B');
    expect(formatBundleSize(2048)).toBe('2 KB');
    expect(formatBundleSize(1.5 * 1024 * 1024)).toBe('1.5 MB');
  });
});
