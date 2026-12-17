'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';
import toast from '@/components/system/Toast/Toast';
import { useArtworkRename } from '@/hooks/artwork/listing/useArtworkRename';
import { permanentDeleteCopy, useConfirmDelete } from '@/hooks/assets/useConfirmDelete';
import { useSubmittedSearch } from '@/hooks/campaign/useSubmittedSearch';
import {
  CAMPAIGN_LIST_PAGE_SIZE,
  CAMPAIGN_NOT_READY_MESSAGE,
} from '@/constants/campaign.constants';
import { routesConstant } from '@/constants/router.constant';
import { campaignControllerFindAllQueryKey } from '@/lib/api/@tanstack/react-query.gen';
import type { CampaignCardDto } from '@/lib/api/types.gen';
import {
  deleteCampaigns,
  duplicateCampaigns,
  isCampaignNotReadyError,
  renameCampaign,
  updateCampaignStatus,
} from '@/lib/campaign/campaignApi';
import type { SortKey } from '@/types/artwork.types';
import { apiErrorMessage } from '@/utils/apiError.util';
import { useCampaignList } from './useCampaignList';

export type CampaignRowAction = 'rename' | 'duplicate' | 'toggle_status' | 'delete';

export const CAMPAIGN_COMPLETED_STEPS = 3;

const sortCampaigns = (campaigns: CampaignCardDto[], sortBy: SortKey) => {
  if (sortBy === 'alphabetical_asc') {
    return [...campaigns].sort((a, b) => a.name.localeCompare(b.name));
  }
  if (sortBy === 'alphabetical_desc') {
    return [...campaigns].sort((a, b) => b.name.localeCompare(a.name));
  }
  if (sortBy === 'date_created') {
    return [...campaigns].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  return campaigns;
};

export function useCampaignListingState() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const search = useSubmittedSearch();
  const [sortBy, setSortBy] = useState<SortKey>('none');
  const [page, setPage] = useState(1);

  const list = useCampaignList({ search: search.submittedValue, page });
  const campaigns = useMemo(() => sortCampaigns(list.campaigns, sortBy), [list.campaigns, sortBy]);
  const { confirm: confirmDelete, close: closeDeleteDialog } = useConfirmDelete();

  const refreshList = useCallback(
    () => queryClient.invalidateQueries({ queryKey: campaignControllerFindAllQueryKey() }),
    [queryClient],
  );

  const rename = useArtworkRename({
    onRenameSubmit: async (campaignId, name) => {
      try {
        await renameCampaign(Number(campaignId), name);
        await refreshList();
      } catch (error) {
        toast.danger(apiErrorMessage(error, 'Rename failed. Please try again.'));
      }
    },
  });

  const duplicate = useCallback(
    async (campaign: CampaignCardDto) => {
      try {
        const [createdId] = await duplicateCampaigns([campaign.id]);
        void refreshList();
        toast.success('Campaign duplicated');
        if (createdId != null) router.push(routesConstant.campaignDetail(createdId));
      } catch (error) {
        toast.danger(apiErrorMessage(error, 'Duplicate failed. Please try again.'));
      }
    },
    [refreshList, router],
  );

  const toggleStatus = useCallback(
    async (campaign: CampaignCardDto) => {
      const isPublished = campaign.status === 'PUBLISHED';

      try {
        await updateCampaignStatus(campaign.id, isPublished ? 'DRAFT' : 'PUBLISHED');
        await refreshList();
        toast.success(isPublished ? 'Campaign set as draft' : 'Campaign published');
      } catch (error) {
        toast.danger(
          isCampaignNotReadyError(error)
            ? CAMPAIGN_NOT_READY_MESSAGE
            : apiErrorMessage(
                error,
                isPublished
                  ? 'Set as draft failed. Please try again.'
                  : 'Publish failed. Please try again.',
              ),
        );
      }
    },
    [refreshList],
  );

  const removeCampaign = useCallback(
    async (campaign: CampaignCardDto) => {
      try {
        await deleteCampaigns([campaign.id]);
        if (list.campaigns.length === 1 && page > 1) setPage(page - 1);
        await refreshList();
        closeDeleteDialog();
        toast.success('Campaign deleted');
      } catch (error) {
        toast.danger(apiErrorMessage(error, 'Delete failed. Please try again.'));
      }
    },
    [closeDeleteDialog, list.campaigns.length, page, refreshList],
  );

  const openDeleteDialog = useCallback(
    (campaign: CampaignCardDto) =>
      confirmDelete({
        title: 'Delete this campaign?',
        description: permanentDeleteCopy('campaign'),
        onConfirm: () => removeCampaign(campaign),
      }),
    [confirmDelete, removeCampaign],
  );

  const handleRowAction = useCallback(
    (action: CampaignRowAction, campaign: CampaignCardDto) => {
      if (action === 'rename') rename.openRename(String(campaign.id));
      if (action === 'duplicate') void duplicate(campaign);
      if (action === 'toggle_status') void toggleStatus(campaign);
      if (action === 'delete') openDeleteDialog(campaign);
    },
    [duplicate, openDeleteDialog, rename, toggleStatus],
  );

  const totalPages = list.pagination?.totalPages ?? 1;
  const totalRecords = list.pagination?.totalRecords ?? 0;
  const rangeStart = totalRecords === 0 ? 0 : (page - 1) * CAMPAIGN_LIST_PAGE_SIZE + 1;
  const rangeEnd = Math.min(page * CAMPAIGN_LIST_PAGE_SIZE, totalRecords);

  return {
    list: {
      campaigns,
      hasCampaigns: list.hasCampaigns,
      isLoading: list.isLoading,
      isError: list.isError,
      isSearching: list.isSearching,
      isSearchEmpty: search.submittedValue.length > 0 && campaigns.length === 0,
    },
    filters: {
      searchText: search.inputValue,
      sortBy,
      setSearchText: (value: string) => {
        search.setInputValue(value);
        if (value.trim() === '') setPage(1);
      },
      submitSearch: () => {
        search.submit();
        setPage(1);
      },
      clearSearch: () => {
        search.reset();
        setPage(1);
      },
      setSortBy,
    },
    row: {
      renamingId: rename.renamingId,
      isRenameSubmitting: rename.isRenameSubmitting,
      onAction: handleRowAction,
      onRenameSave: (name: string) => void rename.save(name),
      onRenameCancel: rename.cancelRename,
    },
    pagination: {
      rangeLabel: `${rangeStart}-${rangeEnd}`,
      canGoPrevious: page > 1,
      canGoNext: page < totalPages,
      goPrevious: () => setPage(page - 1),
      goNext: () => setPage(page + 1),
    },
  };
}
