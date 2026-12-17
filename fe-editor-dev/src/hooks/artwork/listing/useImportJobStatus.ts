'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import toast from '@/components/system/Toast/Toast';
import { routesConstant } from '@/constants/router.constant';
import {
  artworkControllerGetImportStatusOptions,
  artworkControllerGetImportStatusQueryKey,
} from '@/lib/api/@tanstack/react-query.gen';
import {
  getRequestErrorMessage,
  IMPORT_FAILED_TOAST_TITLE,
  IMPORT_RETRY_MESSAGE,
  isAbortLikeError,
} from '@/utils/artworkImport.util';

const IMPORT_STATUS_POLL_INTERVAL = 3000;

export function useImportJobStatus() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [pendingImportJobId, setPendingImportJobId] = useState<string | null>(null);
  const hasHandledCompletedJobRef = useRef(false);

  const importStatusQuery = useQuery({
    ...artworkControllerGetImportStatusOptions({
      path: { jobId: pendingImportJobId ?? '' },
    }),
    enabled: pendingImportJobId !== null,
    refetchInterval: (query) => {
      const status = query.state.data?.data.status;
      if (status === 'completed' || status === 'failed') {
        return false;
      }
      return IMPORT_STATUS_POLL_INTERVAL;
    },
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    const importJob = importStatusQuery.data?.data;

    if (!pendingImportJobId || !importJob) {
      return;
    }

    if (importJob.status === 'failed') {
      setPendingImportJobId(null);
      toast.danger(IMPORT_FAILED_TOAST_TITLE, importJob.error ?? IMPORT_RETRY_MESSAGE);
      return;
    }

    if (
      importJob.status === 'completed' &&
      typeof importJob.artworkId === 'number' &&
      !hasHandledCompletedJobRef.current
    ) {
      hasHandledCompletedJobRef.current = true;
      setPendingImportJobId(null);
      router.replace(`${routesConstant.artwork}/editor/${importJob.artworkId}`);
    }
  }, [importStatusQuery.data, pendingImportJobId, router]);

  useEffect(() => {
    if (!pendingImportJobId || !importStatusQuery.error) {
      return;
    }

    setPendingImportJobId(null);

    if (isAbortLikeError(importStatusQuery.error)) {
      return;
    }

    toast.danger(IMPORT_FAILED_TOAST_TITLE, getRequestErrorMessage(importStatusQuery.error));
  }, [importStatusQuery.error, pendingImportJobId]);

  const trackImportJob = useCallback((jobId: string) => {
    hasHandledCompletedJobRef.current = false;
    setPendingImportJobId(jobId);
  }, []);

  const cancelImportJob = useCallback(() => {
    if (pendingImportJobId) {
      void queryClient.cancelQueries({
        queryKey: artworkControllerGetImportStatusQueryKey({
          path: { jobId: pendingImportJobId },
        }),
        exact: true,
      });
    }

    setPendingImportJobId(null);
    hasHandledCompletedJobRef.current = false;
  }, [pendingImportJobId, queryClient]);

  return {
    isTrackingImportJob: pendingImportJobId !== null,
    trackImportJob,
    cancelImportJob,
  };
}
