import { parse } from 'opentype.js/dist/opentype.mjs';
import type { Font } from 'opentype.js/dist/opentype.mjs';
import { primeFontBuffer } from '../fontBufferCache';
import {
  type CatalogFont,
  fontsourceCatalogProvider,
  registerCatalogFont,
} from './fontCatalogProvider';
import type { FontCategory, FontEntry } from '@makeit-pod/core/artwork/engines/font/types';
import { ARTWORK_ASSET_UPLOAD_LIMIT, UPLOAD_KIND_RULES } from '@/constants/upload.constant';
import { ArtworkAssets } from '@/lib/api/sdk.gen';
import { stageFiles } from '@/lib/services/upload.service';
import type { ArtworkAssetResponseDto } from '@/lib/api/types.gen';
import { listArtworkAssets } from '@/lib/artwork/assets/listArtworkAssets';
import {
  getFontEntry,
  listFontEntries,
  registerFont,
  replaceUserFonts,
  unregisterUserFont,
} from '@/stores/artwork/fontRegistryStore';
import {
  acceptFor,
  uploadRejectionMessage,
  validateUploadFile,
} from '@/utils/uploadValidation.util';

export type UserFont = {
  family: string;
  category: FontCategory;
  weights: number[];
  isVariable: boolean;
  minWeight?: number;
  maxWeight?: number;
  url?: string;
  assetId?: number;
};

type UserFontMeta = Omit<UserFont, 'url' | 'assetId'>;

export type UserFontList = { fonts: UserFont[]; incomplete: boolean };

export type UploadedUserFont = { font: UserFont; duplicate: boolean; fileName?: string };

export type UploadFontsResult = { uploaded: UploadedUserFont[]; failed: File[] };

export interface FontBackend {
  uploadFonts(artworkId: number, files: File[]): Promise<UploadFontsResult>;
  listUserFonts(artworkId: number): Promise<UserFontList>;
}

export const ACCEPTED_FONT_ACCEPT_ATTR = acceptFor('font');
export const MAX_FONT_FILE_SIZE = UPLOAD_KIND_RULES.font.maxSize;
const MAX_FONT_FILES_PER_REQUEST = ARTWORK_ASSET_UPLOAD_LIMIT;
const USER_FONT_LIST_TTL_MS = 5 * 60 * 1000;
const FONT_ASSET_RETRY_DELAYS_MS = [500, 1500];
const USER_FONT_LIST_RETRY_DELAYS_MS = [5000, 15000, 30000];
const CATALOG_LOOKUP_TIMEOUT_MS = 3000;

export const validateFontFile = async (file: File): Promise<string | null> => {
  const reason = await validateUploadFile('font', file);
  if (reason === 'format') return 'Unsupported file format. Please select an .otf or .ttf file.';
  if (reason === 'size') {
    return `File size is too large. Please select a file under ${MAX_FONT_FILE_SIZE / (1024 * 1024)}MB.`;
  }
  return reason ? uploadRejectionMessage('font', reason) : null;
};

type FontNameRecord = Record<string, string>;
type FontNameTable = Record<string, FontNameRecord | undefined>;

const NAME_PLATFORMS = ['windows', 'macintosh', 'unicode'] as const;
const BOLD_FONT_WEIGHT = 700;
const OPTICAL_SIZE_SUFFIX = /\s+\d{1,3}pt$/i;

function readEnglishName(font: Font, key: string): string | undefined {
  const names = (font as unknown as { names?: Record<string, unknown> }).names ?? {};
  const tables = [...NAME_PLATFORMS.map((platform) => names[platform]), names] as Array<
    FontNameTable | undefined
  >;
  for (const table of tables) {
    const record = table?.[key];
    const value = record?.en ?? (record ? Object.values(record)[0] : undefined);
    if (typeof value === 'string' && value.trim()) return value;
  }
  return undefined;
}

function readFontMeta(buffer: ArrayBuffer, fallbackName: string): UserFontMeta {
  const font = parse(buffer);
  const tables = (font as unknown as { tables?: Record<string, unknown> }).tables ?? {};
  const fsSelection = (tables.os2 as { fsSelection?: number } | undefined)?.fsSelection ?? 0;
  const macStyle = (tables.head as { macStyle?: number } | undefined)?.macStyle ?? 0;
  const isItalic = (fsSelection & 1) === 1 || (macStyle & 2) === 2;
  const baseFamily =
    readEnglishName(font, 'fontFamily')?.trim().replace(OPTICAL_SIZE_SUFFIX, '') || fallbackName;
  const family = isItalic && !/italic$/i.test(baseFamily) ? `${baseFamily} Italic` : baseFamily;

  const fvar = tables.fvar as { axes?: Array<{ tag: string; minValue: number; maxValue: number }> };
  const wghtAxis = fvar?.axes?.find((axis) => axis.tag === 'wght');

  if (wghtAxis) {
    const min = Math.round(wghtAxis.minValue);
    const max = Math.round(wghtAxis.maxValue);
    const steps = [100, 200, 300, 400, 500, 600, 700, 800, 900].filter(
      (weight) => weight >= min && weight <= max,
    );
    return {
      family,
      category: 'other',
      isVariable: true,
      minWeight: min,
      maxWeight: max,
      weights: steps.length > 0 ? steps : [400],
    };
  }

  const os2 = tables.os2 as { usWeightClass?: number } | undefined;
  const declaredWeight =
    os2?.usWeightClass && os2.usWeightClass > 0 ? Math.round(os2.usWeightClass) : 400;
  const isBold =
    (fsSelection & 0x20) !== 0 ||
    (macStyle & 1) === 1 ||
    /bold/i.test(readEnglishName(font, 'fontSubfamily') ?? '');
  const weight = isBold && declaredWeight < BOLD_FONT_WEIGHT ? BOLD_FONT_WEIGHT : declaredWeight;
  return { family, category: 'other', isVariable: false, weights: [weight] };
}

const META_DB_NAME = 'makeit-font-meta';
const META_DB_VERSION = 2;
const META_STORE = 'meta';

type CachedFontMeta = UserFontMeta & { contentHash: string };

function openMetaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(META_DB_NAME, META_DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (db.objectStoreNames.contains(META_STORE)) db.deleteObjectStore(META_STORE);
      db.createObjectStore(META_STORE, { keyPath: 'contentHash' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readCachedMeta(contentHash: string): Promise<UserFontMeta | null> {
  if (!contentHash || typeof indexedDB === 'undefined') return null;
  try {
    const db = await openMetaDb();
    const record = await new Promise<CachedFontMeta | undefined>((resolve, reject) => {
      const request = db
        .transaction(META_STORE, 'readonly')
        .objectStore(META_STORE)
        .get(contentHash);
      request.onsuccess = () => resolve(request.result as CachedFontMeta | undefined);
      request.onerror = () => reject(request.error);
    });
    db.close();
    if (!record) return null;
    const { contentHash: _hash, ...meta } = record;
    return meta;
  } catch {
    return null;
  }
}

async function writeCachedMeta(contentHash: string, meta: UserFontMeta): Promise<void> {
  if (!contentHash || typeof indexedDB === 'undefined') return;
  try {
    const db = await openMetaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(META_STORE, 'readwrite');
      tx.objectStore(META_STORE).put({ ...meta, contentHash } satisfies CachedFontMeta);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    /* cache is best-effort */
  }
}

function stripFontExtension(fileName: string): string {
  return fileName.replace(/\.(ttf|otf)$/i, '');
}

async function fetchFontAsset(url: string): Promise<ArrayBuffer> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Unable to load font asset: ${url}`);
      return await response.arrayBuffer();
    } catch (error) {
      const delay = FONT_ASSET_RETRY_DELAYS_MS[attempt];
      if (delay === undefined) throw error;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

async function assetToUserFont(asset: ArtworkAssetResponseDto): Promise<UserFont> {
  const url = asset.media.fileUrl;
  const cached = await readCachedMeta(asset.contentHash);
  if (cached) return { ...cached, url, assetId: asset.id };

  const fallbackName = asset.name || stripFontExtension(asset.media.fileName);
  const meta = readFontMeta(await fetchFontAsset(url), fallbackName);
  void writeCachedMeta(asset.contentHash, meta);
  return { ...meta, url, assetId: asset.id };
}

type PreparedFontFile = { file: File; buffer: ArrayBuffer; meta: UserFontMeta | null };

async function prepareFontFile(file: File): Promise<PreparedFontFile> {
  const buffer = await file.arrayBuffer();
  try {
    return { file, buffer, meta: readFontMeta(buffer, stripFontExtension(file.name)) };
  } catch {
    return { file, buffer, meta: null };
  }
}

async function uploadFontBatch(
  artworkId: number,
  batch: PreparedFontFile[],
): Promise<UploadedUserFont[]> {
  const { data } = await ArtworkAssets.uploadArtworkAssets({
    body: {
      files: await stageFiles(
        'font',
        batch.map(({ file }) => file),
      ),
    },
    path: { artworkId },
    query: { type: 'font' },
    throwOnError: true,
  });
  const results = data.data;
  const sameOrder = results.length === batch.length;
  return Promise.all(
    results.map(async ({ asset, duplicate }, index) => {
      const prepared = sameOrder ? batch[index] : undefined;
      if (!prepared?.meta) return { font: await assetToUserFont(asset), duplicate };
      void writeCachedMeta(asset.contentHash, prepared.meta);
      primeFontBuffer(asset.media.fileUrl, prepared.buffer);
      return {
        font: { ...prepared.meta, url: asset.media.fileUrl, assetId: asset.id },
        duplicate,
      };
    }),
  );
}

async function fetchUserFonts(artworkId: number): Promise<UserFontList> {
  const assets = await listArtworkAssets(artworkId, 'font');
  assets.sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id - b.id);
  const settled = await Promise.allSettled(assets.map((asset) => assetToUserFont(asset)));
  return {
    fonts: settled.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : [])),
    incomplete: settled.some((result) => result.status === 'rejected'),
  };
}

type ClaimedFaces = Pick<FontEntry, 'isVariable' | 'weights'>;

function isFaceTaken(existing: ClaimedFaces | undefined, meta: UserFontMeta): boolean {
  if (!existing) return false;
  if (existing.isVariable || meta.isVariable) return true;
  return meta.weights.some((weight) => existing.weights.includes(weight));
}

function isRegisteredFace(meta: UserFontMeta): boolean {
  const entry = getFontEntry(meta.family);
  if (!entry) return false;
  return entry.origin !== 'user' || isFaceTaken(entry, meta);
}

async function registerCatalogFamilies(families: string[]): Promise<void> {
  const missing = new Set(families.filter((family) => !getFontEntry(family)));
  if (missing.size === 0) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<CatalogFont[]>((resolve) => {
    timer = setTimeout(() => resolve([]), CATALOG_LOOKUP_TIMEOUT_MS);
  });
  const lookup = fontsourceCatalogProvider.search('').catch(() => []);
  const catalog = await Promise.race([lookup, timeout]);
  clearTimeout(timer);
  for (const font of catalog) {
    if (missing.has(font.family)) registerCatalogFont(font);
  }
}

export const fontBackend: FontBackend = {
  async uploadFonts(artworkId, files) {
    await userFontsReady;
    const prepared = await Promise.all(files.map(prepareFontFile));
    await registerCatalogFamilies(prepared.flatMap(({ meta }) => (meta ? [meta.family] : [])));
    const slots = new Map<File, UploadedUserFont>();
    const unmatched: UploadedUserFont[] = [];
    const failed: File[] = [];
    const claimed = new Map<string, ClaimedFaces>();

    const pending = prepared.filter(({ file, meta }) => {
      if (!meta) return true;
      const claim = claimed.get(meta.family);
      if (isRegisteredFace(meta) || isFaceTaken(claim, meta)) {
        slots.set(file, { font: meta, duplicate: true, fileName: file.name });
        return false;
      }
      claimed.set(meta.family, {
        isVariable: meta.isVariable,
        weights: [...(claim?.weights ?? []), ...meta.weights],
      });
      return true;
    });

    for (let i = 0; i < pending.length; i += MAX_FONT_FILES_PER_REQUEST) {
      const batch = pending.slice(i, i + MAX_FONT_FILES_PER_REQUEST);
      try {
        const results = await uploadFontBatch(artworkId, batch);
        if (results.length === batch.length) {
          results.forEach((result, index) => {
            const { file } = batch[index];
            slots.set(file, { ...result, fileName: file.name });
          });
        } else {
          unmatched.push(...results);
        }
      } catch {
        failed.push(...batch.map(({ file }) => file));
      }
    }

    const stored = new Set(
      [...slots.values(), ...unmatched].flatMap(({ font }) => (font.url ? [font.family] : [])),
    );
    const ordered = files.flatMap((file) => {
      const slot = slots.get(file);
      if (!slot) return [];
      if (slot.font.url || stored.has(slot.font.family) || isRegisteredFace(slot.font)) {
        return [slot];
      }
      failed.push(file);
      return [];
    });
    return { uploaded: [...ordered, ...unmatched], failed };
  },

  listUserFonts: fetchUserFonts,
};

export function userFontToEntry(font: UserFont): FontEntry {
  return {
    family: font.family,
    origin: 'user',
    category: font.category,
    isVariable: font.isVariable,
    weights: font.weights,
    minWeight: font.minWeight,
    maxWeight: font.maxWeight,
    faces: font.isVariable
      ? [{ weight: font.weights[0] ?? 400, url: font.url, assetId: font.assetId }]
      : font.weights.map((weight) => ({ weight, url: font.url, assetId: font.assetId })),
  };
}

function mergeUserFontEntry(existing: FontEntry | undefined, incoming: FontEntry): FontEntry {
  if (!existing || existing.origin !== 'user' || existing.isVariable || incoming.isVariable) {
    return incoming;
  }
  const incomingWeights = new Set(incoming.weights);
  const faces = [
    ...existing.faces.filter((face) => !incomingWeights.has(face.weight)),
    ...incoming.faces,
  ].sort((a, b) => a.weight - b.weight);
  return { ...incoming, weights: faces.map((face) => face.weight), faces };
}

function isSameFaceSource(a: FontEntry['faces'][number], b: FontEntry['faces'][number]): boolean {
  return (
    a.weight === b.weight && a.url === b.url && a.buffer === b.buffer && a.assetId === b.assetId
  );
}

function isSameFontEntry(a: FontEntry | undefined, b: FontEntry): boolean {
  return (
    !!a &&
    a.origin === b.origin &&
    a.isVariable === b.isVariable &&
    a.minWeight === b.minWeight &&
    a.maxWeight === b.maxWeight &&
    a.faces.length === b.faces.length &&
    a.faces.every((face, index) => isSameFaceSource(face, b.faces[index]))
  );
}

/** Register a user font into the runtime registry and return its entry. */
export function registerUserFont(font: UserFont): FontEntry {
  const existing = getFontEntry(font.family);
  if (existing?.origin === 'builtin') return existing;
  const entry = mergeUserFontEntry(existing, userFontToEntry(font));
  if (existing && isSameFontEntry(existing, entry)) return existing;
  registerFont(entry);
  return entry;
}

function buildUserFontEntries(fonts: UserFont[], keepExistingFaces: boolean): FontEntry[] {
  const merged = new Map<string, FontEntry>();
  for (const font of fonts) {
    const entry = mergeUserFontEntry(merged.get(font.family), userFontToEntry(font));
    merged.delete(font.family);
    merged.set(font.family, entry);
  }
  return [...merged.values()].map((listed) => {
    const existing = getFontEntry(listed.family);
    const entry = keepExistingFaces ? mergeUserFontEntry(existing, listed) : listed;
    return existing && isSameFontEntry(existing, entry) ? existing : entry;
  });
}

type UserFontSession = { artworkId: number; fetchedAt: number };

let userFontSession: UserFontSession | null = null;
let userFontsReady: Promise<void> = Promise.resolve();
let sessionUploads: Array<{ font: UserFont; registeredAt: number }> = [];
let deletedAssetIds = new Set<number>();
let listRetryAttempt = 0;

export function listUserFontAssetIds(family: string): number[] {
  const entry = getFontEntry(family);
  if (entry?.origin !== 'user') return [];
  return [...new Set(entry.faces.flatMap((face) => face.assetId ?? []))];
}

export function forgetUserFontAssets(family: string, assetIds: number[]): void {
  if (assetIds.length === 0) return;
  const removed = new Set(assetIds);
  for (const id of removed) deletedAssetIds.add(id);
  sessionUploads = sessionUploads.filter(
    ({ font }) => font.assetId === undefined || !removed.has(font.assetId),
  );
  const entry = getFontEntry(family);
  if (entry?.origin !== 'user') return;
  const faces = entry.faces.filter(
    (face) => face.assetId === undefined || !removed.has(face.assetId),
  );
  if (faces.length === 0) {
    unregisterUserFont(family);
    return;
  }
  if (faces.length !== entry.faces.length) {
    registerFont({ ...entry, faces, weights: faces.map((face) => face.weight) });
  }
}

export function registerUploadedFonts(artworkId: number, fonts: UserFont[]): boolean {
  if (userFontSession?.artworkId !== artworkId) return false;
  const registeredAt = Date.now();
  for (const font of fonts) {
    if (!font.url) continue;
    registerUserFont(font);
    sessionUploads.push({ font, registeredAt });
  }
  return true;
}

function scheduleUserFontListRetry(
  session: UserFontSession,
  isFamilyInUse: (family: string) => boolean,
): void {
  const delay = USER_FONT_LIST_RETRY_DELAYS_MS[listRetryAttempt];
  if (delay === undefined) return;
  listRetryAttempt += 1;
  setTimeout(() => {
    if (userFontSession === session) void loadArtworkUserFonts(session.artworkId, isFamilyInUse);
  }, delay);
}

export function loadArtworkUserFonts(
  artworkId: number | null,
  isFamilyInUse: (family: string) => boolean = () => false,
): Promise<void> {
  if (artworkId === null) {
    if (userFontSession) replaceUserFonts([]);
    sessionUploads = [];
    deletedAssetIds = new Set();
    listRetryAttempt = 0;
    userFontSession = null;
    userFontsReady = Promise.resolve();
    return userFontsReady;
  }

  const isNewArtwork = userFontSession?.artworkId !== artworkId;
  if (isNewArtwork) {
    if (userFontSession) replaceUserFonts([]);
    sessionUploads = [];
    deletedAssetIds = new Set();
    listRetryAttempt = 0;
  }
  if (!isNewArtwork && Date.now() - (userFontSession?.fetchedAt ?? 0) < USER_FONT_LIST_TTL_MS) {
    return userFontsReady;
  }

  const session: UserFontSession = { artworkId, fetchedAt: Date.now() };
  userFontSession = session;
  const sync = fontBackend
    .listUserFonts(artworkId)
    .then(({ fonts: listed, incomplete }) => {
      if (userFontSession !== session) return;
      const fonts = listed.filter(
        (font) => font.assetId === undefined || !deletedAssetIds.has(font.assetId),
      );
      sessionUploads = sessionUploads.filter((upload) => upload.registeredAt >= session.fetchedAt);
      const listedUrls = new Set(fonts.map((font) => font.url));
      const racedUploads = sessionUploads
        .map((upload) => upload.font)
        .filter((font) => !listedUrls.has(font.url));
      const entries = buildUserFontEntries([...fonts, ...racedUploads], incomplete);
      const serverFamilies = new Set(entries.map((entry) => entry.family));
      const keep = new Set(
        listFontEntries()
          .filter((entry) => entry.origin === 'user' && !serverFamilies.has(entry.family))
          .filter((entry) => incomplete || isFamilyInUse(entry.family))
          .map((entry) => entry.family),
      );
      replaceUserFonts(entries, keep);
      if (!incomplete) {
        listRetryAttempt = 0;
        return;
      }
      session.fetchedAt = 0;
      scheduleUserFontListRetry(session, isFamilyInUse);
    })
    .catch(() => {
      if (userFontSession !== session) return;
      session.fetchedAt = 0;
      scheduleUserFontListRetry(session, isFamilyInUse);
    });
  if (isNewArtwork) userFontsReady = sync;
  return sync;
}

export function whenArtworkUserFontsLoaded(): Promise<void> {
  return userFontsReady;
}
