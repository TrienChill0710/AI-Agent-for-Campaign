import {
  parseRuntimePluginManifest,
  type RuntimePluginManifest,
} from '@makeit-pod/core/artwork/plugin/runtime/manifest';

/**
 * The checks `POST /api/plugins/versions` makes on a new version that the browser can make
 * first, so a dev sees what is wrong under the field at fault before anything is uploaded.
 * File type and size of the bundle and icon are the upload validator's (`plugin_bundle`,
 * `plugin_icon` in `UPLOAD_KIND_RULES`).
 */

/** The backend's limit on the manifest text. */
const MAX_MANIFEST_BYTES = 64 * 1024;

export type PluginUploadField = 'manifest' | 'bundle' | 'icon';

export interface PluginUploadIssue {
  field: PluginUploadField;
  message: string;
}

export interface PluginUploadFiles {
  manifest: File;
  bundle: File;
  icon?: File | null;
}

export type PluginUploadCheck =
  | {
      ok: true;
      /** The manifest as uploaded: sent as text so its field names reach the server unchanged. */
      manifestText: string;
      manifest: RuntimePluginManifest;
    }
  | { ok: false; issues: PluginUploadIssue[] };

const manifestIssue = (message: string): PluginUploadCheck => ({
  ok: false,
  issues: [{ field: 'manifest', message }],
});

async function sha256Hex(file: File): Promise<string> {
  // A view rather than the buffer: WebCrypto refuses an ArrayBuffer from another realm (as a
  // File gives in some environments), and accepts a view over it everywhere.
  const digest = await crypto.subtle.digest('SHA-256', new Uint8Array(await file.arrayBuffer()));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function iconIssue(manifest: RuntimePluginManifest, icon: File | null | undefined) {
  if (!manifest.icon) {
    return icon ? 'The manifest names no icon; remove this file or add "icon" to it' : null;
  }
  if (!icon) return `The manifest names the icon "${manifest.icon}"; add that file`;
  if (icon.name !== manifest.icon) {
    return `The icon file must be named "${manifest.icon}", as the manifest says`;
  }
  return null;
}

export async function checkPluginUpload(files: PluginUploadFiles): Promise<PluginUploadCheck> {
  if (files.manifest.size > MAX_MANIFEST_BYTES) {
    return manifestIssue('The manifest must be 64 KB or smaller');
  }
  const manifestText = await files.manifest.text();
  let raw: unknown;
  try {
    raw = JSON.parse(manifestText);
  } catch {
    return manifestIssue('The manifest is not valid JSON');
  }
  const parsed = parseRuntimePluginManifest(raw);
  if (!parsed.ok) return manifestIssue(parsed.errors.join('\n'));
  const { manifest } = parsed;

  const issues: PluginUploadIssue[] = [];
  if ((await sha256Hex(files.bundle)) !== manifest.bundle.sha256) {
    issues.push({
      field: 'bundle',
      message: "The bundle's SHA-256 differs from bundle.sha256 in the manifest",
    });
  }
  const icon = iconIssue(manifest, files.icon);
  if (icon) issues.push({ field: 'icon', message: icon });

  return issues.length > 0 ? { ok: false, issues } : { ok: true, manifestText, manifest };
}
