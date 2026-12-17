export interface UploadedImage {
  id: string;
  file: File;
  preview: string;
  name: string;
  selected: boolean;
  uploading?: boolean;
  serverId?: number;
  serverUrl?: string;
  serverKey?: string;
  synced?: boolean;
}
