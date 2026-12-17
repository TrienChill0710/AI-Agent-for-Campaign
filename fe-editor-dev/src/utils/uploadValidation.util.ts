import { CONTENT_TYPE_BY_EXTENSION, UPLOAD_KIND_RULES } from '@/constants/upload.constant';
import type { UploadKind } from '@/types/upload.types';

export type UploadRejection = 'format' | 'empty' | 'size' | 'content';

export interface UploadConstraint {
  extensions?: readonly string[];
  maxSize?: number;
}

export interface RejectedUpload {
  file: File;
  reason: UploadRejection;
}

export interface UploadScreening {
  valid: File[];
  rejected: RejectedUpload[];
}

const MB = 1024 * 1024;
const BINARY_HEAD_BYTES = 16;
const TEXT_HEAD_BYTES = 8 * 1024;

export const extensionOf = (fileName: string) => {
  const dot = fileName.lastIndexOf('.');
  return dot <= 0 ? '' : fileName.slice(dot + 1).toLowerCase();
};

export const extensionOfContentType = (contentType: string) =>
  Object.entries(CONTENT_TYPE_BY_EXTENSION).find(([, type]) => type === contentType)?.[0];

export function uploadRule(kind: UploadKind, constraint: UploadConstraint = {}) {
  const rule = UPLOAD_KIND_RULES[kind];
  return {
    extensions: constraint.extensions
      ? rule.extensions.filter((extension) => constraint.extensions?.includes(extension))
      : rule.extensions,
    maxSize: Math.min(rule.maxSize, constraint.maxSize ?? Number.POSITIVE_INFINITY),
  };
}

export const acceptFor = (kind: UploadKind, constraint?: UploadConstraint) =>
  Array.from(
    new Set(
      uploadRule(kind, constraint).extensions.flatMap((extension) => [
        `.${extension}`,
        CONTENT_TYPE_BY_EXTENSION[extension],
      ]),
    ),
  ).join(',');

const bytesAt = (bytes: Uint8Array, offset: number, expected: number[]) =>
  expected.every((value, index) => bytes[offset + index] === value);

const asciiAt = (bytes: Uint8Array, offset: number, text: string) =>
  bytesAt(
    bytes,
    offset,
    Array.from(text, (char) => char.charCodeAt(0)),
  );

const isSfnt = (bytes: Uint8Array) =>
  bytesAt(bytes, 0, [0x00, 0x01, 0x00, 0x00]) ||
  asciiAt(bytes, 0, 'OTTO') ||
  asciiAt(bytes, 0, 'true') ||
  asciiAt(bytes, 0, 'ttcf');

const BINARY_SIGNATURES: Record<string, (bytes: Uint8Array) => boolean> = {
  png: (bytes) => bytesAt(bytes, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  jpg: (bytes) => bytesAt(bytes, 0, [0xff, 0xd8, 0xff]),
  jpeg: (bytes) => bytesAt(bytes, 0, [0xff, 0xd8, 0xff]),
  webp: (bytes) => asciiAt(bytes, 0, 'RIFF') && asciiAt(bytes, 8, 'WEBP'),
  psd: (bytes) => asciiAt(bytes, 0, '8BPS'),
  ttf: isSfnt,
  otf: isSfnt,
};

const looksLikeSvg = (head: string, truncated: boolean) => {
  const text = head.replace(/^\uFEFF/, '').trimStart();
  const svgAt = text.search(/<svg[\s>/]/i);
  const htmlAt = text.search(/<html[\s>]/i);
  if (htmlAt !== -1 && (svgAt === -1 || htmlAt < svgAt)) return false;
  if (svgAt !== -1) return true;
  return truncated && /^(<\?xml|<!--|<!DOCTYPE\s+svg)/i.test(text);
};

const readHead = async (file: File, length: number) =>
  new Uint8Array(await file.slice(0, length).arrayBuffer());

/** Plain-text kinds with no signature to sniff; the server checks what they hold. */
const UNSIGNED_TEXT_EXTENSIONS = new Set(['js']);

export async function contentMatchesExtension(file: File): Promise<boolean> {
  const extension = extensionOf(file.name);
  if (UNSIGNED_TEXT_EXTENSIONS.has(extension)) return true;
  if (extension === 'svg') {
    const head = await readHead(file, TEXT_HEAD_BYTES);
    return looksLikeSvg(new TextDecoder().decode(head), head.length === TEXT_HEAD_BYTES);
  }
  const check = BINARY_SIGNATURES[extension];
  if (!check) return false;
  return check(await readHead(file, BINARY_HEAD_BYTES));
}

export function rejectUploadFile(
  kind: UploadKind,
  file: File,
  constraint?: UploadConstraint,
): Exclude<UploadRejection, 'content'> | null {
  const rule = uploadRule(kind, constraint);
  if (!rule.extensions.includes(extensionOf(file.name))) return 'format';
  if (file.size === 0) return 'empty';
  if (file.size > rule.maxSize) return 'size';
  return null;
}

export async function validateUploadFile(
  kind: UploadKind,
  file: File,
  constraint?: UploadConstraint,
): Promise<UploadRejection | null> {
  const reason = rejectUploadFile(kind, file, constraint);
  if (reason) return reason;
  return (await contentMatchesExtension(file)) ? null : 'content';
}

export async function screenFilesForKind(
  kind: UploadKind,
  files: File[],
  constraint?: UploadConstraint,
): Promise<UploadScreening> {
  const valid: File[] = [];
  const rejected: RejectedUpload[] = [];
  const reasons = await Promise.all(
    files.map((file) => validateUploadFile(kind, file, constraint)),
  );
  files.forEach((file, index) => {
    const reason = reasons[index];
    if (reason) rejected.push({ file, reason });
    else valid.push(file);
  });
  return { valid, rejected };
}

const sizeLabel = (bytes: number) =>
  bytes < MB ? `${Math.round(bytes / 1024)}KB` : `${Math.round(bytes / MB)}MB`;

const DISPLAY_NAME: Record<string, string> = { jpeg: 'JPG' };

export const formatLabel = (extensions: readonly string[]) => {
  const names = Array.from(
    new Set(extensions.map((extension) => DISPLAY_NAME[extension] ?? extension.toUpperCase())),
  );
  if (names.length <= 1) return names[0] ?? '';
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`;
};

export const EMPTY_FILE_MESSAGE = 'File is empty or corrupted. Please choose another file.';
export const CONTENT_MISMATCH_MESSAGE =
  'File content does not match its extension. Please choose another file.';

export function uploadRejectionMessage(
  kind: UploadKind,
  reason: UploadRejection,
  constraint?: UploadConstraint,
): string {
  const rule = uploadRule(kind, constraint);
  switch (reason) {
    case 'format':
      return `Only ${formatLabel(rule.extensions)} files are supported`;
    case 'empty':
      return EMPTY_FILE_MESSAGE;
    case 'size':
      return `File size exceeds ${sizeLabel(rule.maxSize)} limit`;
    case 'content':
      return CONTENT_MISMATCH_MESSAGE;
  }
}

export class UploadValidationError extends Error {
  constructor(
    public readonly fileName: string,
    public readonly reason: UploadRejection,
    message: string,
  ) {
    super(message);
    this.name = 'UploadValidationError';
  }
}

export async function assertUploadable(kind: UploadKind, files: File[]): Promise<void> {
  const { rejected } = await screenFilesForKind(kind, files);
  const first = rejected[0];
  if (!first) return;
  throw new UploadValidationError(
    first.file.name,
    first.reason,
    `${first.file.name}: ${uploadRejectionMessage(kind, first.reason)}`,
  );
}
