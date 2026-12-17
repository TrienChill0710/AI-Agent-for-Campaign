import type React from 'react';
import type { ResolvedStarMapTheme } from '@makeit-pod/core/artwork/layers/starmap/engine/themes';

const STARS_MASK = 'url(/images/artwork/starmap/theme-stars.png)';
const TRANSPARENT_SAMPLE = '#ADADAD';

export default function StarMapThemeThumb({
  theme,
  className,
}: {
  theme: ResolvedStarMapTheme;
  className: string;
}): React.ReactElement {
  if (theme.image) {
    return (
      <div className={`relative shrink-0 overflow-hidden ${className}`}>
        {/* biome-ignore lint/performance/noImgElement: an uploaded sky image at thumbnail size */}
        <img
          src={theme.image.src}
          alt=''
          loading='lazy'
          decoding='async'
          className='size-full object-cover'
        />
      </div>
    );
  }
  return (
    <div
      className={`relative shrink-0 overflow-hidden ${className}`}
      style={{ backgroundColor: theme.background ?? TRANSPARENT_SAMPLE }}
    >
      <div
        className='absolute inset-0'
        style={{
          backgroundColor: theme.stars,
          maskImage: STARS_MASK,
          maskSize: '100% 100%',
          WebkitMaskImage: STARS_MASK,
          WebkitMaskSize: '100% 100%',
        }}
      />
    </div>
  );
}
