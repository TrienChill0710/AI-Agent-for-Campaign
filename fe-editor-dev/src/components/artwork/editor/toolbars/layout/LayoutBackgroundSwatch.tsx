import type React from 'react';
import { ColorSwatchDot } from '@/components/artwork/editor/panels/presets/color/ColorSwatch';
import type { ArtworkColor } from '@makeit-pod/core/artwork/model/layer.base';

export default function LayoutBackgroundSwatch({
  color,
}: {
  color: ArtworkColor;
}): React.ReactElement {
  if (color.alpha !== 0) return <ColorSwatchDot color={color} size={20} />;

  return (
    <svg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20' fill='none'>
      <circle cx='10' cy='10' r='9.5' stroke='var(--color-black-alpha-100)' />
      <mask
        id='layout-background-swatch-mask'
        style={{ maskType: 'alpha' }}
        maskUnits='userSpaceOnUse'
        x='1'
        y='1'
        width='18'
        height='18'
      >
        <circle cx='10' cy='10' r='9' fill='#E4E4E7' />
      </mask>
      <g mask='url(#layout-background-swatch-mask)'>
        <path
          fillRule='evenodd'
          clipRule='evenodd'
          d='M15.3333 2H12.6667V4.66667H15.3333V2ZM2 2V4.66667H4.66667V2H2ZM12.6667 7.333V4.66667H10V7.333H12.6667ZM18 7.333V4.66667H15.3333V7.333H18ZM10 7.333H7.33333V10H10V7.333ZM12.6667 7.333V10H15.3333V7.333H12.6667ZM7.33333 10H4.66667V12.6667H7.33333V10ZM10 12.6667H12.6667V10H10V12.6667ZM18 12.6667V10H15.3333V12.6667H18ZM7.33333 12.6667V15.3333H10V12.6667H7.33333ZM12.6667 15.3333H15.3333V12.6667H12.6667V15.3333ZM2 12.6667V15.3333H4.66667V12.6667H2ZM4.66667 18H7.33333V15.3333H4.66667V18ZM10 18H12.6667V15.3333H10V18ZM2 7.333V10H4.66667V7.333H2ZM18 18V15.3333H15.3333V18H18ZM7.33333 4.66667H4.66667V7.333H7.33333V4.66667ZM10 2H7.33333V4.66667H10V2Z'
          fill='#E4E4E7'
        />
      </g>
    </svg>
  );
}
