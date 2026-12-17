import type { PresignedUploadResponseDto, PresignUploadDto } from '@/lib/api/types.gen';

export type UploadKind = PresignUploadDto['kind'];
export type UploadVariant = NonNullable<PresignUploadDto['variant']>;

export interface UploadOptions {
  variant?: UploadVariant;
  signal?: AbortSignal;
}

export type PresignedUpload = PresignedUploadResponseDto;

export interface UploadedMedia<K extends UploadKind = UploadKind> {
  mediaId: K extends 'psd' ? null : number;
  key: string;
  fileUrl: string;
  fileName: string;
}
