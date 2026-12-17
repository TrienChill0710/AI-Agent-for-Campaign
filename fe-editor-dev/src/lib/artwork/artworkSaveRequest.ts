/**
 * Artwork save request — builds and sends the artwork save from live store state.
 *
 * Update (`PUT /artwork/update/:id`) sends ONLY the dirty pages; each sent page
 * carries its full layout list (the backend deletes omitted layouts of that
 * page only). No dirty page → name-only update (no `layouts` field).
 * Create (`POST /artwork/create`, no id) sends the active page's layouts flat;
 * the backend assigns them to the new artwork's "Page 1".
 * Both carry the first page's thumbnail layout ({@link pageThumbnailLayout}) painted
 * as the listing thumbnail, sent after the save by `saveThumbnailsInBackground` together
 * with the page thumbnails of the dirty pages and of pages that have none. Only a save
 * that asks for it waits for the dirty pages' thumbnails. A thumbnail failure never
 * fails the save.
 */

import type { ArtworkLayoutItem } from '@makeit-pod/core/artwork/model/layout';
import type { ArtworkPageDocument } from '@makeit-pod/core/artwork/pages/artworkPages';
import { buildPagesUpdateLayouts } from '@makeit-pod/core/artwork/serialization/artworkPagesApiAdapter';
import { snapshotToCreateDto } from '@makeit-pod/core/artwork/serialization/artworkSerialization';
import { ArtWork } from '@/lib/api/sdk.gen';
import type { ArtworkResponseDto } from '@/lib/api/types.gen';
import { readArtworkDocument, readArtworkSnapshot } from '@/lib/artwork/artworkDraftStorage';
import { withArtworkDpi } from '@/lib/artwork/artworkDpi';
import { uploadArtworkThumbnail } from '@/lib/artwork/artworkThumbnail';
import { pageThumbnailLayout } from '@/lib/artwork/pageThumbnailLayout';
import { withAbortTimeout } from '@/lib/artwork/thumbnailUpload';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { artworkLayerSet } from '@/lib/artwork/layerSet';
import { liftLayoutsLayerPersonalization } from '@/lib/artwork/layerPersonalizationDtoMapping';

export interface ArtworkSaveResult {
  artwork: ArtworkResponseDto | undefined;
  /** Pages whose content was persisted — their dirty flag can be cleared. */
  savedPageIds: number[];
  /** Content references at send time — unchanged on success ⇒ nothing was edited in flight. */
  sentContent: {
    layoutItems: ArtworkLayoutItem[];
    pageContents: Record<number, ArtworkLayoutItem[]>;
  };
  /** Saves the thumbnails this save left out, off the save path; resolves true when any was saved. */
  saveThumbnailsInBackground?: () => Promise<boolean>;
}

/** True when no content changed since `result` was sent (reference check, O(1)). */
export function isContentUnchangedSince(result: ArtworkSaveResult): boolean {
  const { layoutItems, pageContents } = useArtworkEditorStore.getState();
  return (
    layoutItems === result.sentContent.layoutItems &&
    pageContents === result.sentContent.pageContents
  );
}

const MAX_THUMBNAIL_BACKFILL_PAGES = 5;
const THUMBNAIL_SAVE_CONCURRENCY = 3;
const THUMBNAIL_REQUEST_TIMEOUT_MS = 20_000;

const pageThumbnailRevisions = new Map<number, number>();
const backfillingPageIds = new Set<number>();

const editorStore = () => useArtworkEditorStore.getState();

const thumbnailRevision = (pageId: number) => pageThumbnailRevisions.get(pageId) ?? 0;

function nextThumbnailRevision(pageId: number): number {
  const revision = thumbnailRevision(pageId) + 1;
  pageThumbnailRevisions.set(pageId, revision);
  return revision;
}

async function patchPageThumbnail(
  artworkId: number,
  pageId: number,
  thumbnail: string,
): Promise<string | null> {
  try {
    const { data } = await withAbortTimeout(
      (signal) =>
        ArtWork.artworkControllerUpdatePage({
          path: { artworkId, pageId },
          body: { thumbnail },
          signal,
          throwOnError: true,
        }),
      'Page thumbnail save',
      THUMBNAIL_REQUEST_TIMEOUT_MS,
    );
    return data.data.thumbnail ?? null;
  } catch (error) {
    console.error('Failed to save page thumbnail:', error);
    return null;
  }
}

function recordPageThumbnail(pageId: number, saved: boolean): void {
  const store = editorStore();
  if (!store.pageMeta.some((page) => page.id === pageId)) return;
  if (saved) store.setPageHasThumbnail(pageId, true);
  else store.markPageThumbnailFailed(pageId);
}

async function saveListingThumbnail(
  artworkId: number,
  pageId: number,
  thumbnail: string,
): Promise<boolean> {
  const { pageMeta, dirtyPageIds } = editorStore();
  const isOpen = pageMeta.some((page) => page.id === pageId);
  if (isOpen && (pageMeta[0]?.id !== pageId || dirtyPageIds.length > 0)) {
    editorStore().setListingThumbnailPageId(null);
    return false;
  }
  try {
    await withAbortTimeout(
      (signal) =>
        ArtWork.artworkControllerUpdate({
          path: { id: artworkId },
          body: { thumbnail },
          signal,
          throwOnError: true,
        }),
      'Artwork thumbnail save',
      THUMBNAIL_REQUEST_TIMEOUT_MS,
    );
  } catch (error) {
    console.error('Failed to save artwork thumbnail:', error);
    if (isOpen) editorStore().setListingThumbnailPageId(null);
    return false;
  }
  if (editorStore().pageMeta[0]?.id === pageId) editorStore().setListingThumbnailPageId(pageId);
  return true;
}

interface ThumbnailJob {
  pageId: number;
  board: ArtworkLayoutItem;
  revision: number;
  isBackfill: boolean;
  savesPage: boolean;
  savesListing: boolean;
  thumbnail?: string;
}

interface ThumbnailJobResult {
  thumbnail?: string;
  url?: string;
  changed: boolean;
}

async function runThumbnailJob(artworkId: number, job: ThumbnailJob): Promise<ThumbnailJobResult> {
  const isSuperseded = () => thumbnailRevision(job.pageId) !== job.revision;
  if (isSuperseded()) return { changed: false };
  const thumbnail = job.thumbnail ?? (await uploadArtworkThumbnail(job.board));
  if (isSuperseded()) return { changed: false };
  let url: string | null = null;
  if (job.savesPage) {
    url = thumbnail ? await patchPageThumbnail(artworkId, job.pageId, thumbnail) : null;
    if (!isSuperseded()) recordPageThumbnail(job.pageId, url !== null);
    if (url === null) return { changed: false };
  }
  const savedListing =
    job.savesListing && !!thumbnail && !isSuperseded()
      ? await saveListingThumbnail(artworkId, job.pageId, thumbnail)
      : false;
  return { thumbnail, url: url ?? undefined, changed: url !== null || savedListing };
}

async function runThumbnailJobs(
  artworkId: number,
  jobs: readonly ThumbnailJob[],
): Promise<ThumbnailJobResult[]> {
  const results = jobs.map((): ThumbnailJobResult => ({ changed: false }));
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const index = next++;
      const job = jobs[index];
      if (job.isBackfill && backfillingPageIds.has(job.pageId)) continue;
      if (job.isBackfill) backfillingPageIds.add(job.pageId);
      try {
        results[index] = await runThumbnailJob(artworkId, job);
      } catch (error) {
        console.error('Failed to save page thumbnail:', error);
      } finally {
        if (job.isBackfill) backfillingPageIds.delete(job.pageId);
      }
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(THUMBNAIL_SAVE_CONCURRENCY, jobs.length) }, worker),
  );
  return results;
}

function createThumbnailBatch(
  artworkId: number,
  jobs: readonly ThumbnailJob[],
): (() => Promise<boolean>) | undefined {
  if (jobs.length === 0) return undefined;
  return async () => {
    await Promise.resolve();
    return (await runThumbnailJobs(artworkId, jobs)).some((result) => result.changed);
  };
}

function withPageThumbnails(
  artwork: ArtworkResponseDto | undefined,
  thumbnails: ReadonlyMap<number, string>,
): ArtworkResponseDto | undefined {
  if (!artwork?.pages || thumbnails.size === 0) return artwork;
  return {
    ...artwork,
    pages: artwork.pages.map((page) =>
      thumbnails.has(page.id) ? { ...page, thumbnail: thumbnails.get(page.id) } : page,
    ),
  };
}

async function settleThumbnails(
  artworkId: number,
  artwork: ArtworkResponseDto | undefined,
  dirtyJobs: readonly ThumbnailJob[],
  laterJobs: readonly ThumbnailJob[],
  awaitsPageThumbnails: boolean,
): Promise<Pick<ArtworkSaveResult, 'artwork' | 'saveThumbnailsInBackground'>> {
  if (!awaitsPageThumbnails) {
    return {
      artwork,
      saveThumbnailsInBackground: createThumbnailBatch(artworkId, [...dirtyJobs, ...laterJobs]),
    };
  }
  const results = await runThumbnailJobs(
    artworkId,
    dirtyJobs.map((job) => ({ ...job, savesListing: false })),
  );
  const saved = new Map<number, string>();
  const listingJobs: ThumbnailJob[] = [];
  dirtyJobs.forEach((job, index) => {
    const { thumbnail, url } = results[index];
    if (!url) return;
    saved.set(job.pageId, url);
    if (job.savesListing) listingJobs.push({ ...job, thumbnail, savesPage: false });
  });
  return {
    artwork: withPageThumbnails(artwork, saved),
    saveThumbnailsInBackground: createThumbnailBatch(artworkId, [...listingJobs, ...laterJobs]),
  };
}

export async function sendArtworkSave(
  artworkId: number | null,
  name: string,
  dpi?: number,
  awaitsPageThumbnails = false,
): Promise<ArtworkSaveResult> {
  // Flush the debounced auto-commit: an edit made <100ms ago is not marked dirty yet.
  editorStore().commitCanvas();
  editorStore().resetPersonalizeConfigs();
  const { layoutItems, pageContents, thumbnailPageIds, failedThumbnailPageIds } = editorStore();
  const sentContent = { layoutItems, pageContents };
  if (artworkId === null) {
    const snapshot = readArtworkSnapshot();
    const created = snapshotToCreateDto(artworkLayerSet, snapshot, name);
    const { data } = await ArtWork.artworkControllerCreate({
      body: withArtworkDpi(
        {
          ...created,
          ...(created.layouts ? { layouts: liftLayoutsLayerPersonalization(created.layouts) } : {}),
        },
        dpi,
      ),
      throwOnError: true,
    });
    const artwork = data?.data;
    const createdPage = artwork?.pages?.[0];
    const board = pageThumbnailLayout(snapshot.layoutItems);
    editorStore().setListingThumbnailPageId(null);
    if (!artwork || !createdPage || !board) return { artwork, savedPageIds: [], sentContent };
    const job: ThumbnailJob = {
      pageId: createdPage.id,
      board,
      revision: nextThumbnailRevision(createdPage.id),
      isBackfill: false,
      savesPage: true,
      savesListing: true,
    };
    return {
      ...(await settleThumbnails(artwork.id, artwork, [job], [], awaitsPageThumbnails)),
      savedPageIds: [],
      sentContent,
    };
  }

  const doc = readArtworkDocument();
  const savedPageIds = [...doc.dirtyPageIds];
  const layouts = liftLayoutsLayerPersonalization(
    buildPagesUpdateLayouts(artworkLayerSet, doc.pages, savedPageIds),
  );
  const { data } = await ArtWork.artworkControllerUpdate({
    path: { id: artworkId },
    body: withArtworkDpi(layouts.length > 0 ? { name, layouts } : { name }, dpi),
    throwOnError: true,
  });

  const dirty = new Set(savedPageIds);
  const withThumbnail = new Set(thumbnailPageIds);
  const failed = new Set(failedThumbnailPageIds);
  const needsThumbnail = (page: ArtworkPageDocument) =>
    dirty.has(page.id) || !withThumbnail.has(page.id) || failed.has(page.id);
  const firstPage = doc.pages[0];
  const listingPage =
    firstPage &&
    (needsThumbnail(firstPage) || firstPage.id !== editorStore().listingThumbnailPageId)
      ? firstPage
      : undefined;
  const jobsOf = (pages: readonly ArtworkPageDocument[]) =>
    pages.flatMap((page): ThumbnailJob[] => {
      const board = pageThumbnailLayout(page.layoutItems);
      if (!board) return [];
      const isBackfill = !dirty.has(page.id);
      return [
        {
          pageId: page.id,
          board,
          revision: isBackfill ? thumbnailRevision(page.id) : nextThumbnailRevision(page.id),
          isBackfill,
          savesPage: needsThumbnail(page),
          savesListing: page === listingPage,
        },
      ];
    });
  const missing = doc.pages.filter(
    (page) =>
      page !== listingPage &&
      !dirty.has(page.id) &&
      needsThumbnail(page) &&
      !backfillingPageIds.has(page.id),
  );
  const laterJobs = jobsOf([
    ...(listingPage && !dirty.has(listingPage.id) ? [listingPage] : []),
    ...missing.filter((page) => !failed.has(page.id)),
    ...missing.filter((page) => failed.has(page.id)),
  ]).slice(0, MAX_THUMBNAIL_BACKFILL_PAGES);

  return {
    ...(await settleThumbnails(
      artworkId,
      data?.data,
      jobsOf(doc.pages.filter((page) => dirty.has(page.id))),
      laterJobs,
      awaitsPageThumbnails,
    )),
    savedPageIds,
    sentContent,
  };
}
