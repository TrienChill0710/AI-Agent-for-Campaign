export type MediaLayerUploadResult = {
  src: string;
  artworkAssetId?: number;
  isMonochrome?: boolean;
  /** The stored file's natural size, when the upload measured it (vectors). */
  naturalWidth?: number;
  naturalHeight?: number;
};
