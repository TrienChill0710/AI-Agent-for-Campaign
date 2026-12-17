import { useId } from 'react';

const PLUS_PITCH = 14.6364;
const PLUS_PATH = 'M0 3.13636H6.27273M3.13636 0V6.27273';
const PATTERN_INSET = 6;
const PLUS_STROKE_WIDTH = 1.56818;

export default function PrintAreaPattern() {
  const patternId = useId();
  return (
    <svg className='size-full' aria-hidden='true' focusable='false'>
      <defs>
        <pattern
          id={patternId}
          width={PLUS_PITCH}
          height={PLUS_PITCH}
          x={PATTERN_INSET}
          y={PATTERN_INSET}
          patternUnits='userSpaceOnUse'
        >
          <path d={PLUS_PATH} stroke='white' strokeWidth={PLUS_STROKE_WIDTH} fill='none' />
        </pattern>
      </defs>
      <rect width='100%' height='100%' fill={`url(#${patternId})`} />
    </svg>
  );
}
