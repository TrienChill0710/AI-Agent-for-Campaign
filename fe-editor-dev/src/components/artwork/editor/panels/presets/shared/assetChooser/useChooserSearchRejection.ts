'use client';

import { useEffect, useRef } from 'react';
import { ERRORS_MESSAGE } from '@/constants/error.constant';
import { apiErrorMessage, isValidationRequestError } from '@/utils/apiError.util';
import { toastError } from '@/utils/toast.util';

export function useChooserSearchRejection(error: unknown): boolean {
  const isRejected = isValidationRequestError(error);
  const toastedError = useRef<unknown>(null);

  useEffect(() => {
    if (!isRejected || toastedError.current === error) return;
    toastedError.current = error;
    toastError(apiErrorMessage(error, ERRORS_MESSAGE.DEFAULT));
  }, [error, isRejected]);

  return isRejected;
}
