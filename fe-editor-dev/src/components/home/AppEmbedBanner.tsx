'use client';

import Image from 'next/image';

import Button from '@/components/system/Button/Button';
import { useTheme } from '@/hooks/useTheme';
import { HOME_IMAGE } from '@/constants/home.constant';

const BORDER_TOKEN = {
  light: 'border-(--border-common-card-on-canvas)',
  dark: 'border-(--border-common-card-on-surface)',
} as const;

interface AppEmbedBannerProps {
  isEmbedded?: boolean;
  onEnable?: () => void;
}

export default function AppEmbedBanner({ isEmbedded = false, onEnable }: AppEmbedBannerProps) {
  const { theme } = useTheme();

  if (isEmbedded) return null;

  return (
    // Below lg the sidebar leaves too little room for text and button side by
    // side: the copy squeezed into a narrow column and ran to five lines,
    // pushing the banner from 108 to 252 tall. Stacked, the text keeps the full
    // width and the block stays close to its design height.
    <section
      className={`relative flex flex-col items-start justify-between gap-4 overflow-hidden rounded-2xl border ${BORDER_TOKEN[theme]} bg-(--background-common-surface) px-6 py-4.75 lg:flex-row lg:items-center`}
    >
      {/* Exported from Figma over a white surface, so it reads as a white smear
          on the dark card; CSS cannot reproduce the Figma layer blur to redraw it. */}
      {theme === 'light' && (
        <Image
          src={HOME_IMAGE.embedGlow}
          alt=''
          aria-hidden
          width={1033}
          height={216}
          unoptimized
          className='pointer-events-none absolute inset-y-0 h-full max-lg:hidden'
          style={{
            left: `${(615.55 / 1132) * 100}%`,
            width: `${(516.45 / 1132) * 100}%`,
          }}
        />
      )}

      <div className='relative flex flex-col gap-2'>
        <div className='flex items-center gap-2'>
          <h2 className='t24-semibold tracking-normal text-(--content-neutral-strong)'>
            Enable app embed
          </h2>
          <span className='rounded-2xl bg-(--background-common-disable) px-2 py-1 t12-semibold text-(--content-neutral-medium)'>
            Off
          </span>
        </div>
        <p className='t18-regular text-(--content-neutral-medium)'>
          Enable the app in Shopify’s Theme Editor to make the option set visible on your store.
        </p>
      </div>

      {/* `relative`: the glow above is absolute and would paint over a
          static sibling in the same stacking context */}
      <span className='relative shrink-0'>
        <Button variant='fill' color='neutral' size='large' onPress={onEnable}>
          Enable app embed
        </Button>
      </span>
    </section>
  );
}
