import { CONTENT_TYPE_BY_EXTENSION } from '@/constants/upload.constant';
import { extensionOf } from '@/utils/uploadValidation.util';

const ascii = (text: string) => Array.from(text, (char) => char.charCodeAt(0));

const SIGNATURE: Record<string, number[]> = {
  png: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  jpg: [0xff, 0xd8, 0xff, 0xe0],
  jpeg: [0xff, 0xd8, 0xff, 0xe0],
  webp: [...ascii('RIFF'), 0, 0, 0, 0, ...ascii('WEBP')],
  psd: ascii('8BPS'),
  ttf: [0x00, 0x01, 0x00, 0x00],
  otf: ascii('OTTO'),
  svg: ascii('<svg xmlns="http://www.w3.org/2000/svg"></svg>'),
};

export function signedFile(name: string, { size, type }: { size?: number; type?: string } = {}) {
  const extension = extensionOf(name);
  const head = SIGNATURE[extension] ?? [];
  const length = Math.max(size ?? head.length, head.length);
  const bytes = new Uint8Array(length);
  bytes.set(head);
  return new File([bytes], name, {
    type: type ?? CONTENT_TYPE_BY_EXTENSION[extension] ?? '',
  });
}
