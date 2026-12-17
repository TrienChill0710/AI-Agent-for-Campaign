import type { UploadKind } from '@/types/upload.types';

const MB = 1024 * 1024;

export const BULK_UPLOAD_LIMIT = 20;
export const ARTWORK_ASSET_UPLOAD_LIMIT = 5;
export const PUT_CONCURRENCY = 5;
export const FALLBACK_CONTENT_TYPE = 'application/octet-stream';

export const CONTENT_TYPE_BY_EXTENSION: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  psd: 'image/vnd.adobe.photoshop',
  ttf: 'font/ttf',
  otf: 'font/otf',
  js: 'text/javascript',
};

export interface UploadKindRule {
  extensions: string[];
  maxSize: number;
  maxFiles: number;
}

export const RASTER_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp'];

export const UPLOAD_KIND_RULES: Record<UploadKind, UploadKindRule> = {
  image: {
    extensions: [...RASTER_EXTENSIONS, 'svg'],
    maxSize: 10 * MB,
    maxFiles: BULK_UPLOAD_LIMIT,
  },
  pattern: {
    extensions: [...RASTER_EXTENSIONS, 'svg'],
    maxSize: 10 * MB,
    maxFiles: BULK_UPLOAD_LIMIT,
  },
  character: {
    extensions: [...RASTER_EXTENSIONS, 'svg'],
    maxSize: 10 * MB,
    maxFiles: BULK_UPLOAD_LIMIT,
  },
  shape: { extensions: ['png', 'svg'], maxSize: 10 * MB, maxFiles: BULK_UPLOAD_LIMIT },
  vector: { extensions: ['svg'], maxSize: 10 * MB, maxFiles: BULK_UPLOAD_LIMIT },
  font: { extensions: ['ttf', 'otf'], maxSize: 10 * MB, maxFiles: BULK_UPLOAD_LIMIT },
  psd: { extensions: ['psd'], maxSize: 50 * MB, maxFiles: 1 },
  personalization_image: { extensions: RASTER_EXTENSIONS, maxSize: 5 * MB, maxFiles: 1 },
  personalization_vector: { extensions: ['svg'], maxSize: 10 * MB, maxFiles: 1 },
  // Runtime layer plugins (POST /plugins/versions): the bundle and its toolbar icon.
  plugin_bundle: { extensions: ['js'], maxSize: 5 * MB, maxFiles: 1 },
  plugin_icon: { extensions: ['png', 'webp', 'svg'], maxSize: 256 * 1024, maxFiles: 1 },
};
