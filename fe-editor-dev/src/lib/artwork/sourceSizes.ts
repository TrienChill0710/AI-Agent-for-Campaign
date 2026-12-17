import {
  sourcesToMeasure,
  sourceSizeKey,
  type SourceSize,
  type SourceToMeasure,
} from '@makeit-pod/core/artwork/commands/sourceSizes';
import { collectPageLayoutItems } from '@makeit-pod/core/artwork/pages/artworkPages';
import { inspectImageSource } from '@/lib/artwork/imageSource';
import { inspectVectorSource } from '@/lib/artwork/vectorSource';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';

async function measure(source: SourceToMeasure): Promise<SourceSize | null> {
  if (source.kind === 'image') return inspectImageSource(source.src);
  return (await inspectVectorSource(source.src))?.size ?? null;
}

/**
 * Measures the loaded artwork's image/vector files whose natural size was never recorded
 * (saved before sizes were kept where the source is set) and writes the sizes in. Not an
 * edit: the sizes reach the server with the page's next save. A file that cannot be read
 * keeps its layer as it was.
 */
export async function fillSourceSizes(): Promise<void> {
  const pages = collectPageLayoutItems(useArtworkEditorStore.getState());
  const sources = sourcesToMeasure(pages.map((page) => page.layoutItems));
  if (sources.length === 0) return;
  const sizes = new Map<string, SourceSize>();
  await Promise.all(
    sources.map(async (source) => {
      const size = await measure(source);
      if (size) sizes.set(sourceSizeKey(source), size);
    }),
  );
  if (sizes.size > 0) useArtworkEditorStore.getState().applySourceSizes(sizes);
}
