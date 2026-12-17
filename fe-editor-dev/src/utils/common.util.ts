import qs from 'qs';
import Cookies from 'universal-cookie';
import { CookieNames } from '@/enums/global.enum';
import type { Params } from '@/hooks/useQueryParams.hook';

export const parser = <T>(data?: string): T | null => {
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
};

export const stringify = (data: any): string | null => {
  try {
    return JSON.stringify(data);
  } catch {
    return null;
  }
};

export const clone = <T>(data: T, defaultData: T): T | null => {
  try {
    return JSON.parse(JSON.stringify(data));
  } catch {
    return defaultData || null;
  }
};

export const setAuthorization = (request: Request, token?: string) => {
  if (token) {
    request.headers.set('Authorization', `Bearer ${token}`);
  }
};

export const handleLogout = async () => {
  const cookies = new Cookies();

  cookies.remove(CookieNames.SESSION, { path: '/' });
  cookies.remove(CookieNames.REFRESH_TOKEN, { path: '/' });
  window.location.href = '/login';
};

export const qsToString = (params?: Params) =>
  params &&
  qs.stringify(params, {
    encodeValuesOnly: true,
    arrayFormat: 'brackets',
    filter: (_key, value) => (value === null ? undefined : value),
  });

export const checkMaxFileSize = (file: File, maxSize: number) => {
  return file?.size <= maxSize;
};

export const formatPagination = (
  currentPage: number,
  pageSize: number,
  total: number,
): { start: number; end: number; total: number; totalPage: number } => {
  if (!total) return { start: 0, end: 0, total: 0, totalPage: 0 };

  const totalPage = Math.ceil(total / pageSize);
  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, total);

  return {
    end,
    total,
    start,
    totalPage,
  };
};

export const getOrder = (order?: 'descend' | 'ascend' | null) => {
  if (order === 'descend') {
    return 'desc';
  }

  if (order === 'ascend') {
    return 'asc';
  }

  return undefined;
};

/**
 * Validates if a URL is safe for redirection to prevent XSS attacks
 * @param url - The URL to validate
 * @param allowedDomains - Optional array of allowed domains (defaults to same origin)
 * @returns boolean - true if URL is safe, false otherwise
 */
export const isValidRedirectUrl = (url: string, allowedDomains?: string[]): boolean => {
  if (!url || typeof url !== 'string') {
    return false;
  }

  try {
    // Remove any leading/trailing whitespace
    const trimmedUrl = url.trim();

    // Block javascript: and data: protocols
    if (/^(javascript|data|vbscript|file|about):/i.test(trimmedUrl)) {
      return false;
    }

    // Allow relative URLs that start with / (same origin)
    if (trimmedUrl.startsWith('/') && !trimmedUrl.startsWith('//')) {
      // Ensure it doesn't contain dangerous characters
      if (/[<>"'`]/.test(trimmedUrl)) {
        return false;
      }
      return true;
    }

    // For absolute URLs, validate the URL format and domain
    const parsedUrl = new URL(trimmedUrl);

    // Only allow http and https protocols
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      return false;
    }

    // If allowedDomains is provided, check if domain is in the list
    if (allowedDomains && allowedDomains.length > 0) {
      const isAllowedDomain = allowedDomains.some((domain) => {
        return parsedUrl.hostname === domain || parsedUrl.hostname.endsWith(`.${domain}`);
      });
      if (!isAllowedDomain) {
        return false;
      }
    } else {
      // If no allowedDomains specified, only allow same origin
      if (typeof window !== 'undefined') {
        const currentOrigin = window.location.origin;
        if (parsedUrl.origin !== currentOrigin) {
          return false;
        }
      }
    }

    return true;
  } catch (_error) {
    // If URL parsing fails, it's not a valid URL
    return false;
  }
};

export const matchesFilter = (
  value: string | undefined,
  filterValues: string[] | undefined,
): boolean => {
  if (!filterValues || filterValues.length === 0) return true;
  return !!value && filterValues.includes(value);
};

export const toggleSetItem = <T>(source: ReadonlySet<T>, item: T): Set<T> => {
  const next = new Set(source);
  if (next.has(item)) next.delete(item);
  else next.add(item);
  return next;
};

export const updateSetMembership = <T>(
  source: ReadonlySet<T>,
  items: readonly T[],
  isSelected: boolean,
): Set<T> => {
  const next = new Set(source);
  for (const item of items) {
    if (isSelected) next.add(item);
    else next.delete(item);
  }
  return next;
};

export const downloadFromUrl = async (url: string, filename: string) => {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Download failed with status ${response.status}`);
  }

  downloadBlob(await response.blob(), filename);
};

export const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  setTimeout(() => URL.revokeObjectURL(url), 0);
};
