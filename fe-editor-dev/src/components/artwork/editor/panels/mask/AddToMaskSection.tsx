'use client';

import type React from 'react';
import { useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Upload } from 'lucide-react';
import toast from '@/components/system/Toast/Toast';
import Button from '@/components/system/Button/Button';
import { uploadMutation } from '@/lib/upload/typedUpload';
import { RASTER_EXTENSIONS } from '@/constants/upload.constant';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { findNode } from '@makeit-pod/core/artwork/engines/scene/tree';
import { DEFAULT_IMAGE_SIZE } from '@makeit-pod/core/artwork/layers/image/defaults';
import type { ArtworkObjectLayer } from '@makeit-pod/core/artwork/layers/object/schema';
import { isSelectableArtworkLayer } from '@/lib/artwork/layerSet';
import { getMaskClipBBox } from '@/lib/artwork/maskClipPath';
import { normaliseImageFile } from '@/lib/artwork/imageSource';
import { acceptFor, validateUploadFile } from '@/utils/uploadValidation.util';

const MASK_IMAGE = { extensions: RASTER_EXTENSIONS };

interface AddToMaskSectionProps {
  layoutId: string;
  maskGroupId: string;
}

/**
 * US-12H Frame 2 — section "Add to mask": card hướng dẫn kéo thả + nút upload
 * ảnh (chèn ảnh vào vị trí trên cùng của Mask Stack của mask group).
 */
export default function AddToMaskSection({
  layoutId,
  maskGroupId,
}: AddToMaskSectionProps): React.ReactElement {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const imageUpload = useMutation(uploadMutation('image'));

  const handleFileChange = async (file: File | null) => {
    if (!file) return;
    // US-12H EC-12H-01: copy chuẩn spec cho cả format lẫn kích thước
    if (await validateUploadFile('image', file, MASK_IMAGE)) {
      toast.danger('Invalid image format or file exceeds 10MB limit');
      return;
    }

    setUploading(true);
    try {
      // The upright file (EXIF orientation applied) is what gets stored, with its size.
      const { file: upright, size: naturalSize } = await normaliseImageFile(file);
      const uploadResult = await imageUpload.mutateAsync({ files: [upright], variant: 'original' });
      const fileUrl = uploadResult[0]?.fileUrl;
      if (!fileUrl) throw new Error('Upload failed: no URL returned');

      const store = useArtworkEditorStore.getState();
      const layout = store.layoutItems.find((l) => String(l.id) === String(layoutId));
      // US-12H: đặt ảnh vào TÂM vùng shape mask (toạ độ GROUP-LOCAL). Đặt theo
      // layout coords (layout.x+40) sẽ nằm NGOÀI hình mask ⇒ bị clip hết, nhìn
      // như "biến mất". BBox lấy từ chính alpha của mask base (sync raster cache).
      let x = layout ? layout.xCoordinate + 40 : 40;
      let y = layout ? layout.yCoordinate + 40 : 40;
      let width = DEFAULT_IMAGE_SIZE;
      let height = DEFAULT_IMAGE_SIZE;
      const boardLayers = (layout?.layers ?? []).filter(isSelectableArtworkLayer);
      const maskGroup = findNode(boardLayers, maskGroupId) as ArtworkObjectLayer | null;
      const bbox = maskGroup ? getMaskClipBBox(maskGroup) : null;
      if (bbox) {
        // US-12H: scale "cover" — giữ tỷ lệ ảnh gốc, phóng tới mức phủ kín bbox
        // mask; phần thừa bị clip bởi chính alpha mask nên không bị méo. Fallback
        // khi không đọc được natural size: kéo giãn đúng bbox.
        if (naturalSize && naturalSize.width > 0 && naturalSize.height > 0) {
          const scale = Math.max(bbox.width / naturalSize.width, bbox.height / naturalSize.height);
          width = naturalSize.width * scale;
          height = naturalSize.height * scale;
        } else {
          width = bbox.width;
          height = bbox.height;
        }
        x = bbox.x + bbox.width / 2 - width / 2;
        y = bbox.y + bbox.height / 2 - height / 2;
      }
      const layerId = store.addImageLayer(
        layoutId,
        x,
        y,
        fileUrl,
        undefined,
        width,
        height,
        naturalSize
          ? { naturalWidth: naturalSize.width, naturalHeight: naturalSize.height }
          : undefined,
      );
      if (layerId) {
        store.moveLayerToGroup(layoutId, layerId, maskGroupId, 0);
        store.commitCanvas();
      }
      toast.success('Image added to mask');
    } catch {
      toast.danger('Action failed. Please try again.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className='flex flex-col items-center justify-center gap-4 rounded-lg bg-(--background-neutral-light) px-4 py-6'>
      <p className='t12-medium text-center text-(--content-neutral-strong)'>
        Drag an element into the mask stack or upload an image
      </p>
      <input
        ref={inputRef}
        type='file'
        accept={acceptFor('image', MASK_IMAGE)}
        className='hidden'
        onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
        aria-label='Upload image to mask'
      />
      <Button
        variant='fill'
        color='neutral'
        size='small'
        icon='left'
        iconElement={<Upload size={16} aria-hidden='true' />}
        isDisabled={uploading}
        onClick={() => inputRef.current?.click()}
      >
        {uploading ? 'Uploading...' : 'Upload image'}
      </Button>
    </div>
  );
}
