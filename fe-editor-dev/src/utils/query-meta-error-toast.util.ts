import type { Query } from '@tanstack/react-query';
import { toastError } from '@/utils/toast.util';

/**
 * Toasts `meta.errorMessage` for a failed query. The query cache calls this
 * once per failed fetch, so a query read by several components (e.g. the
 * Object panel and Manage modal) still shows a single toast.
 *
 * Returns `true` when the query opted in, so the caller skips its default toast.
 */
export function toastQueryMetaError(query: Pick<Query, 'meta'>): boolean {
  const message = query.meta?.errorMessage;
  if (typeof message !== 'string') return false;
  toastError(message);
  return true;
}
