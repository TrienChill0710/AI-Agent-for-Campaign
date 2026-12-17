'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import omit from 'lodash/omit';
import { useCallback, useMemo, useRef, useState } from 'react';
import { routesConstant } from '@/constants/router.constant';
import {
  campaignControllerFindAllQueryKey,
  campaignControllerFindOneOptions,
  campaignControllerFindOneQueryKey,
} from '@/lib/api/@tanstack/react-query.gen';
import type {
  CampaignDetailDto,
  CampaignStatus,
  GeneratedCampaignDetailWithPagesDto,
  UpdateCampaignDto,
} from '@/lib/api/types.gen';
import {
  createCampaign,
  publishCampaign,
  unpublishCampaign,
  updateCampaign,
} from '@/lib/campaign/campaignApi';
import { campaignDetailResponse, flatCampaignDetail } from '@/lib/campaign/campaignHydration';

const CAMPAIGN_DETAIL_STALE_MS = 30_000;

const parseCampaignId = (value?: string) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

class CampaignCancelledError extends Error {
  constructor() {
    super('Campaign save or publish cancelled: the campaign was closed');
    this.name = 'CampaignCancelledError';
  }
}

/**
 * A save or publish of a campaign the user left (`reset`) before it finished. It no longer
 * applies to what is on screen, so callers do not report it.
 */
export const isCampaignCancelled = (error: unknown) => error instanceof CampaignCancelledError;

export function useCampaignDocument(initialCampaignId?: string) {
  const queryClient = useQueryClient();
  const [campaignId, setCampaignId] = useState(() => parseCampaignId(initialCampaignId));
  const campaignIdRef = useRef(campaignId);
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());
  /** Bumped by `reset`: saves queued for the campaign before it no longer apply. */
  const generationRef = useRef(0);
  const [pendingSaves, setPendingSaves] = useState(0);
  const [isPublishing, setIsPublishing] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    ...campaignControllerFindOneOptions({ path: { campaignId: campaignId ?? 0 } }),
    enabled: campaignId != null,
    staleTime: CAMPAIGN_DETAIL_STALE_MS,
  });
  const detail = useMemo(() => data && flatCampaignDetail(data.data), [data]);

  const putDetail = useCallback(
    (detail: CampaignDetailDto) => {
      queryClient.setQueryData(
        campaignControllerFindOneQueryKey({ path: { campaignId: detail.id } }),
        campaignDetailResponse(detail),
      );
      void queryClient.invalidateQueries({ queryKey: campaignControllerFindAllQueryKey() });
    },
    [queryClient],
  );

  /**
   * Runs `task` for the campaign open now. Once the user leaves it (`reset`), `isCurrent`
   * turns false, `assertCurrent` throws, and the task fails as cancelled whatever its error.
   */
  const forCurrentCampaign = useCallback(
    <T>(task: (guard: { isCurrent: () => boolean; assertCurrent: () => void }) => Promise<T>) => {
      const generation = generationRef.current;
      const isCurrent = () => generation === generationRef.current;
      const assertCurrent = () => {
        if (!isCurrent()) throw new CampaignCancelledError();
      };
      return task({ isCurrent, assertCurrent }).catch((error: unknown) => {
        assertCurrent();
        throw error;
      });
    },
    [],
  );

  /**
   * Queues a save; saves run one after another, the first one creates the campaign. The save
   * counts as pending from this call, while `buildBody` runs, so a publish queued after it
   * waits for it. Once the user leaves the campaign (`reset`), `buildBody`'s `isCurrent`
   * turns false, a save not sent yet is not sent, and the save rejects as cancelled
   * (`isCampaignCancelled`).
   */
  const save = useCallback(
    (
      buildBody: (isCurrent: () => boolean) => UpdateCampaignDto | Promise<UpdateCampaignDto>,
    ): Promise<CampaignDetailDto> => {
      const run = forCurrentCampaign(async ({ isCurrent, assertCurrent }) => {
        const body = Promise.resolve().then(() => buildBody(isCurrent));
        // Its error reaches the caller below; this only stops an "unhandled" report while
        // earlier saves are still running.
        body.catch(() => undefined);
        await queueRef.current;
        const request = await body;
        assertCurrent();
        const id = campaignIdRef.current;
        const saved =
          id == null
            ? await createCampaign(omit(request, 'scenarioApply'))
            : await updateCampaign(id, request);
        putDetail(saved);
        assertCurrent();
        if (id == null) {
          campaignIdRef.current = saved.id;
          setCampaignId(saved.id);
          window.history.replaceState(null, '', routesConstant.campaignDetail(saved.id));
        }
        return saved;
      });
      queueRef.current = run.catch(() => undefined);
      setPendingSaves((count) => count + 1);
      const settle = () => setPendingSaves((count) => count - 1);
      void run.then(settle, settle);
      return run;
    },
    [forCurrentCampaign, putDetail],
  );

  /** Publishes or unpublishes once the saves requested before it are done. */
  const changeStatus = useCallback(
    async (action: (campaignId: number) => Promise<void>, status: CampaignStatus) => {
      setIsPublishing(true);
      try {
        await forCurrentCampaign(async ({ assertCurrent }) => {
          await queueRef.current;
          assertCurrent();
          const id = campaignIdRef.current;
          if (id == null) throw new Error('Campaign has not been saved yet');
          await action(id);
          const queryKey = campaignControllerFindOneQueryKey({ path: { campaignId: id } });
          queryClient.setQueryData<GeneratedCampaignDetailWithPagesDto>(
            queryKey,
            (cached) => cached && { ...cached, data: { ...cached.data, status } },
          );
          void queryClient.invalidateQueries({ queryKey });
          void queryClient.invalidateQueries({ queryKey: campaignControllerFindAllQueryKey() });
          assertCurrent();
        });
      } finally {
        setIsPublishing(false);
      }
    },
    [forCurrentCampaign, queryClient],
  );

  const reset = useCallback(() => {
    generationRef.current += 1;
    campaignIdRef.current = null;
    setCampaignId(null);
    window.history.replaceState(null, '', routesConstant.campaign);
  }, []);

  const publish = useCallback(() => changeStatus(publishCampaign, 'PUBLISHED'), [changeStatus]);
  const unpublish = useCallback(() => changeStatus(unpublishCampaign, 'DRAFT'), [changeStatus]);

  return {
    campaignId,
    detail,
    isLoading,
    isError,
    refetch,
    save,
    reset,
    isSaving: pendingSaves > 0,
    publish,
    unpublish,
    isPublishing,
  };
}

export type CampaignDocument = ReturnType<typeof useCampaignDocument>;
