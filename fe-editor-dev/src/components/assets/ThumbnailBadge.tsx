'use client';

import FontSample, { isFontUrl } from '@/components/assets/FontSample';
import CardImage from '@/components/assets/CardImage';
import type { CSSProperties, ReactNode } from 'react';
import { Button } from 'react-aria-components';
import { TRANSPARENT_BACKDROP } from '@/components/assets/AssetThumbnail';
import Tooltip from '@/components/system/Tooltip/Tooltip';

const SHADOW = '0 1px 4px rgba(0,0,0,0.1), 0 0 24px -4px rgba(0,0,0,0.1)';

interface ThumbnailBadgeProps {
  src?: string;
  className?: string;
  style?: CSSProperties;
  fallback?: ReactNode;
  onEdit?: () => void;
  editLabel?: string;
  backdrop?: string;
}

export default function ThumbnailBadge({
  src,
  className = '',
  style,
  fallback,
  onEdit,
  editLabel = 'Edit thumbnail',
  backdrop,
}: ThumbnailBadgeProps) {
  return (
    <div
      className={`group/thumb absolute aspect-square overflow-hidden rounded-[20%] bg-white ${className}`}
      style={{ boxShadow: SHADOW, ...style }}
    >
      <div
        className='absolute overflow-hidden bg-white'
        style={{ inset: '5%', borderRadius: '16.67%', background: backdrop }}
      >
        {!src && fallback ? (
          fallback
        ) : !src ? (
          <span
            className='absolute inset-0'
            style={{ ...TRANSPARENT_BACKDROP, backgroundSize: '8px 8px' }}
          />
        ) : isFontUrl(src) ? (
          <FontSample url={src} scale={0.5} />
        ) : (
          <CardImage src={src} alt='' fill sizes='40px' className='object-cover' />
        )}
      </div>
      {onEdit && (
        <Tooltip content='Change thumbnail' offset={6} className='t10-medium!'>
          <Button
            aria-label={editLabel}
            onPress={onEdit}
            className='absolute inset-0 cursor-pointer bg-black/30 opacity-0 transition-opacity outline-none group-hover/thumb:opacity-100 focus-visible:opacity-100'
          />
        </Tooltip>
      )}
    </div>
  );
}
