'use client';

import { Copy, Ellipsis, FileCheck, PencilLine, Trash2 } from 'lucide-react';
import type { ComponentType } from 'react';
import styles from '@/components/campaign/Campaign.module.css';
import IconButton from '@/components/system/IconButton/IconButton';
import Menu, { MenuItem, MenuTrigger } from '@/components/system/Menu/Menu';
import {
  CAMPAIGN_COMPLETED_STEPS,
  type CampaignRowAction,
} from '@/hooks/campaign/listing/useCampaignListingState';
import type { CampaignCardDto } from '@/lib/api/types.gen';

interface CampaignRowMenuProps {
  campaign: CampaignCardDto;
  onAction: (action: CampaignRowAction, campaign: CampaignCardDto) => void;
}

interface RowMenuItem {
  key: CampaignRowAction;
  label: string;
  Icon: ComponentType<{ size?: number; 'aria-hidden'?: boolean }>;
  isDisabled?: boolean;
  isHidden?: boolean;
}

export default function CampaignRowMenu({ campaign, onAction }: CampaignRowMenuProps) {
  const isPublished = campaign.status === 'PUBLISHED';
  const items: RowMenuItem[] = [
    { key: 'rename', label: 'Rename', Icon: PencilLine },
    { key: 'duplicate', label: 'Duplicate', Icon: Copy },
    {
      key: 'toggle_status',
      label: isPublished ? 'Set as draft' : 'Publish',
      Icon: FileCheck,
      isDisabled: !isPublished && campaign.completedStep < CAMPAIGN_COMPLETED_STEPS,
    },
    { key: 'delete', label: 'Delete', Icon: Trash2, isHidden: isPublished },
  ];
  const label = `Actions for ${campaign.name}`;

  return (
    <span
      className='inline-flex'
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <MenuTrigger>
        <IconButton size='24' aria-label={label} icon={<Ellipsis size={16} aria-hidden />} />
        <Menu
          placement='bottom end'
          offset={4}
          aria-label={label}
          className={styles.rowMenu}
          popoverClassName={styles.rowMenuPopover}
        >
          {items
            .filter((item) => !item.isHidden)
            .map(({ key, label: itemLabel, Icon, isDisabled }) => (
              <MenuItem
                key={key}
                id={key}
                className={styles.rowMenuItem}
                isDisabled={isDisabled}
                onAction={() => onAction(key, campaign)}
              >
                <span className='flex items-center gap-3'>
                  <Icon size={16} aria-hidden />
                  {itemLabel}
                </span>
              </MenuItem>
            ))}
        </Menu>
      </MenuTrigger>
    </span>
  );
}
