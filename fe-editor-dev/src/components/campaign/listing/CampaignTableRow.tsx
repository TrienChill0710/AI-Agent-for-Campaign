'use client';

import { Plus } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Badge from '@/components/system/Badge/Badge';
import { routesConstant } from '@/constants/router.constant';
import type { CampaignRowAction } from '@/hooks/campaign/listing/useCampaignListingState';
import type { CampaignCardDto } from '@/lib/api/types.gen';
import { formatProductModified } from '@/lib/campaign/shopifyProducts';
import CampaignRenameField from './CampaignRenameField';
import CampaignRowMenu from './CampaignRowMenu';

interface CampaignTableRowProps {
  campaign: CampaignCardDto;
  isRenaming: boolean;
  isRenameSubmitting: boolean;
  onAction: (action: CampaignRowAction, campaign: CampaignCardDto) => void;
  onRenameSave: (name: string) => void;
  onRenameCancel: () => void;
}

export const CAMPAIGN_ROW_CELL = 'px-3 py-4';

export default function CampaignTableRow({
  campaign,
  isRenaming,
  isRenameSubmitting,
  onAction,
  onRenameSave,
  onRenameCancel,
}: CampaignTableRowProps) {
  const router = useRouter();
  const href = routesConstant.campaignDetail(campaign.id);
  const isPublished = campaign.status === 'PUBLISHED';

  return (
    <tr
      className='cursor-pointer border-b border-(--border-neutral-light) bg-(--background-common-inverse) hover:bg-(--background-common-canvas)'
      onClick={() => router.push(href)}
    >
      <td className='py-4 pr-2 pl-4'>
        <span className='block size-10 overflow-hidden rounded-lg border border-(--border-neutral-light)'>
          {campaign.thumbnail && (
            <Image
              src={campaign.thumbnail}
              alt=''
              width={40}
              height={40}
              unoptimized
              className='size-full object-cover'
            />
          )}
        </span>
      </td>
      <td className='py-4 pr-3 pl-2'>
        {isRenaming ? (
          <CampaignRenameField
            name={campaign.name}
            isSaving={isRenameSubmitting}
            onSave={onRenameSave}
            onCancel={onRenameCancel}
          />
        ) : (
          <span className='flex h-10 items-center rounded-lg p-1'>
            <Link
              href={href}
              className='block min-w-0 truncate t12-medium text-(--content-neutral-strong) outline-none focus-visible:underline'
              onClick={(event) => event.stopPropagation()}
            >
              {campaign.name}
            </Link>
          </span>
        )}
      </td>
      <td className={CAMPAIGN_ROW_CELL}>
        <Badge
          state={isPublished ? 'active' : 'draft'}
          label={isPublished ? 'Published' : 'Draft'}
          className='t12-regular!'
        />
      </td>
      <td className={CAMPAIGN_ROW_CELL}>
        <span className='inline-flex items-center gap-2 whitespace-nowrap rounded-xl p-0.5 t12-medium text-(--content-neutral-medium)'>
          <Plus size={16} aria-hidden />
          Create offer
        </span>
      </td>
      <td
        className={`${CAMPAIGN_ROW_CELL} whitespace-nowrap t12-medium text-(--content-neutral-medium)`}
      >
        {formatProductModified(campaign.updatedAt || campaign.createdAt)}
      </td>
      <td className='px-6 py-4'>
        <CampaignRowMenu campaign={campaign} onAction={onAction} />
      </td>
    </tr>
  );
}
