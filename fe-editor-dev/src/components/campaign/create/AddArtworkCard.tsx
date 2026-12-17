'use client';

import AddArtworkIllustration from '@/assets/images/campaign/add_artwork.svg';
import Button from '@/components/system/Button/Button';
import CampaignDashedCard from './CampaignDashedCard';
import styles from './DashedCardButton.module.css';

interface AddArtworkCardProps {
  onAdd: () => void;
}

export default function AddArtworkCard({ onAdd }: AddArtworkCardProps) {
  return (
    <CampaignDashedCard
      illustration={
        <AddArtworkIllustration className='size-12 shrink-0' aria-hidden='true' focusable='false' />
      }
      label='Want a new artwork?'
      action={
        <Button
          variant='fill'
          color='neutral'
          size='small'
          wrapperClassName='flex min-w-0 max-w-full'
          className={styles.button}
          onPress={onAdd}
        >
          Add artwork
        </Button>
      }
    />
  );
}
