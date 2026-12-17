import type { ArtworkImportJobStatus, SelectedPsdLayerDto } from '@/lib/api/types.gen';

export type ImportElementType = SelectedPsdLayerDto['elementType'];

export const IMPORT_LAYER_TARGETS = [
  { id: 'image-placeholder', label: 'Image Placeholder' },
  { id: 'dynamic-image', label: 'Dynamic Image' },
  { id: 'vector-placeholder', label: 'Vector Placeholder' },
  { id: 'dynamic-vector', label: 'Dynamic Vector' },
  { id: 'text', label: 'Text' },
] as const satisfies ReadonlyArray<{ id: ImportElementType; label: string }>;

export type ImportLayerTargetOption = (typeof IMPORT_LAYER_TARGETS)[number];

export type ImportLayerTargetId = ImportLayerTargetOption['id'];

export const UNRESOLVED_IMPORT_TARGET: ImportElementType = 'select-element-type';

export interface ImportLayerItem {
  id: number;
  name: string;
  previewUrl: string | null;
  targetType: ImportElementType;
  targetOptions: ReadonlyArray<ImportLayerTargetOption>;
}

export const isImportLayerTargetId = (value: unknown): value is ImportLayerTargetId =>
  IMPORT_LAYER_TARGETS.some((option) => option.id === value);

export const getDefaultTargetType = (value: unknown): ImportLayerTargetId =>
  isImportLayerTargetId(value) ? value : 'image-placeholder';

export const getImportLayerTargetOptions = (
  allowedTypes: ReadonlyArray<ImportElementType> | undefined,
): ReadonlyArray<ImportLayerTargetOption> => {
  const allowed = IMPORT_LAYER_TARGETS.filter((option) => allowedTypes?.includes(option.id));

  return allowed.length > 0 ? allowed : IMPORT_LAYER_TARGETS;
};

export const getImportLayerTargetLabel = (
  options: ReadonlyArray<ImportLayerTargetOption>,
  value: ImportElementType,
) => options.find((option) => option.id === value)?.label ?? value;

export const abortRequest = (abortController: AbortController | null) => {
  if (!abortController || abortController.signal.aborted) {
    return;
  }

  abortController.abort();
};

const hasAbortedSignal = (value: unknown) =>
  typeof AbortSignal !== 'undefined' && value instanceof AbortSignal && value.aborted;

export const hasAbortedRequestSignal = (value: unknown) => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  if (hasAbortedSignal(value)) {
    return true;
  }

  return hasAbortedSignal((value as { signal?: unknown }).signal);
};

export const isAbortLikeError = (error: unknown): boolean => {
  if (typeof error === 'string') {
    const normalizedError = error.toLowerCase();
    return normalizedError.includes('abort') || normalizedError.includes('cancel');
  }

  if (typeof error !== 'object' || error === null) {
    return false;
  }

  const name = 'name' in error && typeof error.name === 'string' ? error.name : null;
  const message = 'message' in error && typeof error.message === 'string' ? error.message : null;

  return (
    name === 'AbortError' ||
    name === 'CancelledError' ||
    message?.toLowerCase().includes('abort') === true ||
    message?.toLowerCase().includes('cancel') === true
  );
};

export const IMPORT_RETRY_MESSAGE = 'Please try again in a moment';

export const getRequestErrorMessage = (error: unknown, fallback = IMPORT_RETRY_MESSAGE) =>
  typeof error === 'object' &&
  error !== null &&
  'message' in error &&
  typeof error.message === 'string'
    ? error.message
    : fallback;

export const IMPORT_FAILED_TOAST_TITLE = 'Import failed...';

const IMPORT_PREPARE_POLL_INTERVAL = 2000;

interface ImportPrepareJob<T> {
  status: ArtworkImportJobStatus;
  error?: string;
  data?: T;
}

const waitForNextPoll = (signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort);
      resolve();
    }, IMPORT_PREPARE_POLL_INTERVAL);
    if (signal?.aborted) abort();
    else signal?.addEventListener('abort', abort, { once: true });
  });

export async function waitForImportPrepareJob<T>(
  fetchJob: () => Promise<ImportPrepareJob<T>>,
  signal?: AbortSignal,
): Promise<T> {
  for (;;) {
    const job = await fetchJob();
    if (job.status === 'completed' && job.data) return job.data;
    if (job.status === 'completed' || job.status === 'failed') {
      throw new Error(job.error ?? IMPORT_RETRY_MESSAGE);
    }
    await waitForNextPoll(signal);
  }
}
