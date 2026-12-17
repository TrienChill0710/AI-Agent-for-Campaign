import { Upload } from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import Button from '@/components/system/Button/Button';
import type {
  ArtworkTextWarp,
  ArtworkTextWrapWarpPayload,
  WrapShapePreset,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import {
  fitWrapHeightScale,
  isWrapDefault,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapMath';
import { useArtworkTextPropertyActions } from '@/hooks/artwork/editor/useArtworkTextPropertyActions';
import { useArtworkShapeUpload } from '@/hooks/artwork/editor/useArtworkShapeUpload';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { createDefaultWrapWarpPayload } from '@makeit-pod/core/artwork/layers/text/warp/engine/wrap/wrapPresets';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import WarpShapeUploadModal from '@/components/artwork/editor/modals/WarpShapeUploadModal';
import EffectPresetButton from './EffectPresetButton';

const PRESETS: Array<{ id: WrapShapePreset; label: string }> = [
  { id: 'bow-tie', label: 'Bow Tie' },
  { id: 'arch', label: 'Arch' },
  { id: 'bubble', label: 'Bubble' },
];

const PRESET_IMAGES: Record<WrapShapePreset, string> = {
  'bow-tie': '/images/wrap-presets/bow-tie.svg',
  arch: '/images/wrap-presets/arch.svg',
  bubble: '/images/wrap-presets/bubble.svg',
  custom: '',
};

const MIME_BY_EXT: Record<string, string> = {
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

function mimeFromName(name: string | undefined): string | undefined {
  if (!name) return undefined;
  const ext = name.split('.').pop()?.toLowerCase();
  return ext ? MIME_BY_EXT[ext] : undefined;
}

export default function WrapEffectSection(): React.ReactElement {
  const { selectedTextLayer, targetLayers, layoutOf, selectedLayoutId } =
    useArtworkTextPropertyActions();
  const { uploadShape, deleteShape, isUploading } = useArtworkShapeUpload();
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  const uploaded =
    selectedTextLayer?.warp.type === 'wrap' ? selectedTextLayer.warp.payload.uploadedShape : null;
  const uploadedFileUrl = uploaded?.fileUrl;
  const uploadedMimeType = uploaded?.mimeType;
  const uploadedName = uploaded?.name;
  const thumbnailDataUrl = uploaded?.thumbnailDataUrl;

  // Preferred source: the client-side generated outline thumbnail (the backend
  // re-serves sanitized SVGs that render blank). Fallback for legacy layers:
  // re-blob the asset URL with the stored MIME type (or one derived from the
  // original file name) — the backend serves extension-less URLs as
  // `application/octet-stream` with `nosniff`, which browsers refuse to render
  // in <img> — and inject the SVG `xmlns` attribute when missing, which Chrome
  // requires to decode an SVG image. US-07D AC4.
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  useEffect(() => {
    if (thumbnailDataUrl) {
      setThumbnailUrl(thumbnailDataUrl);
      return;
    }
    if (!uploadedFileUrl) {
      setThumbnailUrl(null);
      return;
    }
    const ctrl = new AbortController();
    let objectUrl: string | null = null;
    let active = true;
    void fetch(uploadedFileUrl, { signal: ctrl.signal })
      .then((res) => (res.ok ? res.blob() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then(async (blob) => {
        const type = uploadedMimeType ?? mimeFromName(uploadedName);
        if (type === 'image/svg+xml') {
          const text = await blob.text();
          const fixed = text.includes('xmlns')
            ? text
            : text.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
          return new Blob([fixed], { type: 'image/svg+xml' });
        }
        return type && blob.type !== type ? new Blob([blob], { type }) : blob;
      })
      .then((typed) => {
        objectUrl = URL.createObjectURL(typed);
        if (active) setThumbnailUrl(objectUrl);
      })
      .catch(() => {
        if (active) setThumbnailUrl(null);
      });
    return () => {
      active = false;
      ctrl.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [thumbnailDataUrl, uploadedFileUrl, uploadedMimeType, uploadedName]);

  if (!selectedTextLayer || selectedTextLayer.warp.type !== 'wrap') {
    return <PanelSection title='Effect' />;
  }

  const payload = selectedTextLayer.warp.payload as ArtworkTextWrapWarpPayload;

  /**
   * Apply a built-in preset switch to every selected text layer, each with its
   * own DERIVED heightScale (fit → mesh == box, invariant §8B) so the result
   * equals an insert of that preset at the same box. Uploaded shape is kept so
   * the user can switch back; extraKnots are kept (cleared only by Reset).
   */
  const selectPreset = (preset: WrapShapePreset) => {
    if (preset === payload.preset && !payload.customKnots) return;
    const store = useArtworkEditorStore.getState();
    const edits: Array<{ layoutId: string; layerId: string; warp: ArtworkTextWarp }> = [];
    for (const layer of targetLayers) {
      const layoutId = layoutOf.get(layer.id) ?? selectedLayoutId;
      if (!layoutId) continue;
      const prev =
        layer.warp.type === 'wrap'
          ? (layer.warp.payload as ArtworkTextWrapWarpPayload)
          : createDefaultWrapWarpPayload();
      if (preset === 'custom') {
        // Carve-out: activating the uploaded shape fits the SHAPE to the box
        // (heightScale dropped to natural scale) — same behavior as before.
        edits.push({
          layoutId,
          layerId: layer.id,
          warp: {
            type: 'wrap',
            payload: {
              ...prev,
              preset: 'custom',
              curve: payload.curve,
              mode: 'normal',
              customKnots: undefined,
              uploadedShape: payload.uploadedShape,
              heightScale: undefined,
            },
          },
        });
        continue;
      }
      const next: ArtworkTextWrapWarpPayload = {
        ...prev,
        preset,
        curve: payload.curve,
        mode: 'normal',
        customKnots: undefined,
      };
      const heightScale = fitWrapHeightScale(next, layer.width, layer.height, layer.font.size);
      edits.push({
        layoutId,
        layerId: layer.id,
        warp: { type: 'wrap', payload: { ...next, heightScale } },
      });
    }
    store.batchUpdateTextLayers(edits);
    store.commitCanvas();
  };

  // Reset → Bow Tie + Curve 100 + normal mode, clears upload/custom/extras
  // ("xóa upload" — locked by tests), but heightScale is re-derived (fit) so the
  // glyph band keeps its size and the mesh still fills the box.
  const handleReset = () => {
    const store = useArtworkEditorStore.getState();
    const edits: Array<{ layoutId: string; layerId: string; warp: ArtworkTextWarp }> = [];
    for (const layer of targetLayers) {
      const layoutId = layoutOf.get(layer.id) ?? selectedLayoutId;
      if (!layoutId) continue;
      const next = createDefaultWrapWarpPayload();
      const heightScale = fitWrapHeightScale(next, layer.width, layer.height, layer.font.size);
      edits.push({
        layoutId,
        layerId: layer.id,
        warp: { type: 'wrap', payload: { ...next, heightScale } },
      });
    }
    store.batchUpdateTextLayers(edits);
    store.commitCanvas();
  };

  const hasUpload = !!uploaded;

  return (
    <PanelSection title='Effect'>
      <div className='grid grid-cols-4 gap-2'>
        {hasUpload && uploaded?.fileUrl ? (
          <EffectPresetButton
            variant='border'
            selected={payload.preset === 'custom'}
            ariaLabel={`Uploaded shape: ${uploaded.name} (click to activate)`}
            onClick={() => {
              if (payload.preset !== 'custom') {
                selectPreset('custom');
              }
            }}
            onDelete={() => void deleteShape()}
            deleteLabel={`Remove uploaded shape ${uploaded.name}`}
          >
            {thumbnailUrl ? (
              <Image
                src={thumbnailUrl}
                alt={uploaded.name}
                width={48}
                height={48}
                unoptimized
                draggable={false}
                className='object-contain'
              />
            ) : (
              <Upload size={16} className='text-(--content-neutral-medium)' />
            )}
          </EffectPresetButton>
        ) : (
          <EffectPresetButton
            variant='border'
            ariaLabel='Upload shape'
            onClick={() => setIsUploadOpen(true)}
            disabled={isUploading}
          >
            <Upload size={16} className='text-(--content-neutral-medium)' />
          </EffectPresetButton>
        )}
        {PRESETS.map((preset) => {
          const selected = payload.preset === preset.id;
          return (
            <EffectPresetButton
              key={preset.id}
              variant='border'
              selected={selected}
              ariaLabel={preset.label}
              onClick={() => selectPreset(preset.id)}
            >
              <Image
                src={PRESET_IMAGES[preset.id]}
                alt={preset.label}
                width={48}
                height={48}
                className='object-contain'
                draggable={false}
              />
            </EffectPresetButton>
          );
        })}
      </div>

      <Button
        variant='outline'
        color='neutral'
        size='medium'
        onPress={handleReset}
        isDisabled={isWrapDefault(payload)}
        className='w-full'
      >
        Reset
      </Button>

      <WarpShapeUploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onUpload={uploadShape}
      />
    </PanelSection>
  );
}
