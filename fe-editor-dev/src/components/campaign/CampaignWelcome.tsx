'use client';

import Button from '@/components/system/Button/Button';
import Text from '@/components/system/Text/Text';

interface CampaignWelcomeProps {
  onCreate: () => void;
}

export default function CampaignWelcome({ onCreate }: CampaignWelcomeProps) {
  return (
    <div className='flex h-full flex-col items-center overflow-y-auto bg-(--background-common-surface) px-6 pt-22 pb-6'>
      <div className='flex w-full max-w-200 flex-col items-center gap-10'>
        <div className='h-112.5 w-full rounded-4xl border border-(--border-neutral-light) bg-(--background-common-canvas)' />
        <div className='flex w-full max-w-150 flex-col items-center gap-5 text-center'>
          <Text as='h1' size='30' weight='semibold' color='foreground'>
            Welcome to campaign
          </Text>
          <Text size='16' weight='medium' color='muted'>
            Clipart Libraries contain themed collections of customizable cliparts — visual elements
            you can switch between to personalize your characters or designs
          </Text>
        </div>
        <Button variant='fill' color='neutral' size='medium' onPress={onCreate}>
          Create your first campaign
        </Button>
      </div>
    </div>
  );
}
