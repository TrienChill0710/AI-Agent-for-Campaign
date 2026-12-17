'use client';

import { useArtworkAssetMutations } from '@/hooks/artwork/editor/useArtworkAssetMutations';

const UPLOAD_VECTOR_MUTATION_KEY = 'upload-vector';
const DELETE_VECTOR_MUTATION_KEY = 'delete-vector';

export function useArtworkVectorAssets() {
  const { canUpload, upload, remove } = useArtworkAssetMutations({
    kind: 'vector',
    uploadKey: UPLOAD_VECTOR_MUTATION_KEY,
    deleteKey: DELETE_VECTOR_MUTATION_KEY,
    missingArtworkMessage: 'Save the artwork before uploading a vector.',
  });
  return { canUpload, uploadVector: upload, deleteVector: remove };
}
