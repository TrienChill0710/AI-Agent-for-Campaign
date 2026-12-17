import type { UploadFile } from '@/components/upload/UploadFileList';
import type { UploadedImage } from '@/interfaces/upload.interface';

export interface UploadedFileData {
  id: number;
  key: string;
  fileUrl: string;
  fileName: string;
  /** Original file name (without extension), set at upload time for reliable matching */
  originalName: string;
  /** "Folder/sub/file.png" when the file came from a folder pick; assets name collections by it. */
  relativePath?: string;
}

export interface ScreenedFiles {
  valid: File[];
  rejected: UploadFile[];
}

export interface UseUploadOptions {
  extensions?: string[];
  screen?: (files: File[], input: HTMLInputElement) => Promise<ScreenedFiles>;
  destinationOf?: (file: File, batch: File[]) => string | undefined;
  summary?: boolean;
  variant?: 'thumbnail' | 'standard' | 'high' | 'original';
  maxFileSize?: number;
  onAllCompleted?: (uploadedFiles: UploadedFileData[]) => void;
  defaultSelected?: boolean;
  images?: UploadedImage[];
  onImagesChange?: (images: UploadedImage[]) => void;
  maxImages?: number;
}

export interface HiddenFileInputsProps {
  imageInputRef: React.RefObject<HTMLInputElement | null>;
  folderInputRef: React.RefObject<HTMLInputElement | null>;
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  accept?: string;
}
