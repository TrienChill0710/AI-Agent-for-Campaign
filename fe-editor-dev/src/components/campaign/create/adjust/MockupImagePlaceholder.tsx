'use client';

import Image from 'next/image';
import { useEffect, useMemo, useState } from 'react';
import { CAMPAIGN_CANVAS_SIZE } from '@/constants/campaign.constants';
import { type ImageSize, loadImageSize } from '@/lib/artwork/imageCache';
import { computeCampaignMockupLayout } from '@/lib/campaign/campaignSlotAreas';
import type { CampaignMockupDetail } from '@/types/campaign.types';

interface MockupImagePlaceholderProps {
  url: string | undefined;
  detail: CampaignMockupDetail | undefined;
  scale: number;
}

export default function MockupImagePlaceholder({
  url,
  detail,
  scale,
}: MockupImagePlaceholderProps) {
  const [loaded, setLoaded] = useState<{ url: string; size: ImageSize | null } | null>(null);

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    void loadImageSize(url).then((size) => {
      if (!cancelled) setLoaded({ url, size });
    });
    return () => {
      cancelled = true;
    };
  }, [url]);

  const size = loaded && loaded.url === url ? loaded.size : null;
  const layout = useMemo(() => computeCampaignMockupLayout(detail, size), [detail, size]);
  if (!url || !size) return null;

  const crop = layout.image.crop ?? { x: 0, y: 0, width: size.width, height: size.height };
  const ratio = crop.width > 0 ? layout.image.width / crop.width : 0;
  const { imageTransform } = detail ?? {};
  const blendingMode = imageTransform?.blendingMode ?? 'normal';

  return (
    <div
      aria-hidden='true'
      className='pointer-events-none absolute top-0 left-0 origin-top-left overflow-hidden'
      style={{
        width: CAMPAIGN_CANVAS_SIZE,
        height: CAMPAIGN_CANVAS_SIZE,
        transform: `scale(${scale})`,
      }}
    >
      <div
        className='absolute origin-top-left'
        style={{
          left: layout.frame.x,
          top: layout.frame.y,
          transform: `rotate(${imageTransform?.rotation ?? 0}deg)`,
          opacity: (imageTransform?.opacity ?? 100) / 100,
        }}
      >
        <div
          className='absolute overflow-hidden'
          style={{
            left: layout.image.x,
            top: layout.image.y,
            width: layout.image.width,
            height: layout.image.height,
            mixBlendMode: blendingMode === 'normal' ? undefined : (blendingMode as 'multiply'),
          }}
        >
          <Image
            src={url}
            alt=''
            unoptimized
            width={size.width}
            height={size.height}
            className='absolute max-w-none'
            style={{
              left: -crop.x * ratio,
              top: -crop.y * ratio,
              width: size.width * ratio,
              height: size.height * ratio,
            }}
          />
        </div>
      </div>
    </div>
  );
}
