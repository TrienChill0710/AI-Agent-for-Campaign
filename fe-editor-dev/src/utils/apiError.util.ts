import type { ApiError } from '@/types/api.types';

const isApiError = (error: unknown): error is ApiError =>
  typeof error === 'object' && error !== null && 'statusCode' in error && 'message' in error;

export class UserFacingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UserFacingError';
  }
}

export function apiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof UserFacingError) return error.message;
  if (!isApiError(error)) return fallback;

  const detail = error.details?.find((entry) => entry.message)?.message;
  return detail ?? error.message ?? fallback;
}

export const apiErrorCode = (error: unknown): string | undefined =>
  isApiError(error) ? error.errorCode : undefined;

export const apiErrorStatus = (error: unknown): number | undefined =>
  isApiError(error) ? error.statusCode : undefined;

export const isValidationRequestError = (error: unknown): boolean => {
  const status = apiErrorStatus(error);
  return status === 400 || status === 422;
};
