import type React from 'react';

/** The Special Text button art for Bulge: a word swollen at its centre. */
export default function BulgeSpecialTextIcon(
  props: React.SVGProps<SVGSVGElement>,
): React.ReactElement {
  return (
    <svg viewBox='0 0 64 32' fill='none' aria-hidden='true' {...props}>
      <path d='M4 10 Q32 -2 60 10 L60 22 Q32 34 4 22 Z' fill='currentColor' opacity='0.15' />
      <text
        x='32'
        y='21'
        textAnchor='middle'
        fontSize='12'
        fontWeight='700'
        fill='currentColor'
        opacity='0.6'
      >
        BULGE
      </text>
    </svg>
  );
}
