import type { useArtworkVectorAssets } from '@/hooks/artwork/editor/useArtworkVectorAssets';
import type { MediaToolbarPlaceholderConfig } from '@/lib/artwork/assets/testAsset';
import { inspectVectorSource, normaliseVectorFile } from '@/lib/artwork/vectorSource';
import { validateVectorFile } from '@/lib/artwork/vectorUploadValidation';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { isArtworkVectorLayer } from '@makeit-pod/core/artwork/layers/vector/schema';

type VectorTestAssetApi = Pick<
  ReturnType<typeof useArtworkVectorAssets>,
  'uploadVector' | 'deleteVector'
>;

export function createVectorTestAssetConfig({
  uploadVector,
  deleteVector,
}: VectorTestAssetApi): MediaToolbarPlaceholderConfig {
  return {
    testedFlag: 'testedWithImage',
    clearKeys: ['testedWithImage', 'fillLibrary', 'colorCollections', 'allowAdjustColor'],
    validateFile: validateVectorFile,
    // Everything after this sees the normalised SVG: the preview, the upload and its size.
    // A file it cannot normalise (no size, not an SVG) goes on as picked.
    prepareFile: async (file) => (await normaliseVectorFile(file))?.file ?? file,
    extraValidate: async (_file, objectUrl) => {
      const ok = (await inspectVectorSource(objectUrl)) !== null;
      return ok
        ? { ok: true }
        : {
            ok: false,
            message: 'Could not display this vector. The file may not be a valid SVG.',
          };
    },
    uploadKind: 'vector',
    // The normalised SVG is what gets stored, so its size and colour type travel with it.
    upload: async (file) => {
      const normalised = await normaliseVectorFile(file);
      const asset = await uploadVector(
        normalised?.file ?? file,
        normalised
          ? { colorType: normalised.vector.isSingleColour ? 'single_color' : 'multi_color' }
          : undefined,
      );
      return {
        src: asset.url,
        artworkAssetId: asset.id,
        isMonochrome: asset.isMonochrome,
        naturalWidth: normalised?.vector.width,
        naturalHeight: normalised?.vector.height,
      };
    },
    uploadFailedMessage: 'Could not upload the vector. Please try again.',
    applySource: async (layoutId, layer, uploaded) => {
      if (!isArtworkVectorLayer(layer)) return;
      const measured =
        uploaded.naturalWidth && uploaded.naturalHeight
          ? { width: uploaded.naturalWidth, height: uploaded.naturalHeight }
          : (await inspectVectorSource(uploaded.src))?.size;
      useArtworkEditorStore.getState().replaceVectorSource(layoutId, layer.id, {
        src: uploaded.src,
        artworkAssetId: uploaded.artworkAssetId,
        naturalWidth: measured?.width ?? layer.width,
        naturalHeight: measured?.height ?? layer.height,
        isMonochrome: uploaded.isMonochrome ?? layer.isMonochrome,
      });
    },
    resetFields: { isMonochrome: false, colorMode: 'full', fill: undefined },
    deleteAsset: deleteVector,
  };
}
