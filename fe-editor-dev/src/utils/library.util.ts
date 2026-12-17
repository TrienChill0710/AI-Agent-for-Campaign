import type { LibraryResponseDto } from '@/lib/api/types.gen';
import { mediaUrls } from '@/utils/libraryAsset.util';

/** The first cliparts a library holds, for the folder drawn beside its name. */
export function libraryPreviews(library: Pick<LibraryResponseDto, 'previewItems'>) {
  return mediaUrls(library.previewItems).slice(0, 3);
}
