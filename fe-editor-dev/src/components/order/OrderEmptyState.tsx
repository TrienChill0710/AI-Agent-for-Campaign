'use client';

export default function OrderEmptyState() {
  return (
    <div className='flex flex-col items-center justify-center py-20'>
      {/* Illustration */}
      <svg
        width='160'
        height='160'
        viewBox='0 0 160 160'
        fill='none'
        xmlns='http://www.w3.org/2000/svg'
        className='mb-6'
      >
        {/* Shadow/hole */}
        <ellipse cx='80' cy='130' rx='40' ry='10' fill='#18181B' />

        {/* Person with magnifying glass */}
        <g>
          {/* Body coming out of hole */}
          <path
            d='M70 130 L70 100 Q70 90 80 90 Q90 90 90 100 L90 130'
            fill='white'
            stroke='#18181B'
            strokeWidth='2'
          />

          {/* Arm holding magnifying glass */}
          <path d='M70 95 L50 75' stroke='#18181B' strokeWidth='2' strokeLinecap='round' />

          {/* Magnifying glass */}
          <circle cx='42' cy='67' r='12' fill='white' stroke='#18181B' strokeWidth='2' />
          <circle cx='42' cy='67' r='8' fill='#F4F4F5' stroke='#18181B' strokeWidth='1' />
          <line
            x1='50'
            y1='75'
            x2='55'
            y2='80'
            stroke='#18181B'
            strokeWidth='3'
            strokeLinecap='round'
          />

          {/* Question mark in magnifying glass */}
          <text x='39' y='71' fontSize='12' fill='#71717A' fontWeight='bold'>
            ?
          </text>

          {/* Head */}
          <circle cx='80' cy='80' r='15' fill='white' stroke='#18181B' strokeWidth='2' />

          {/* Eyes */}
          <circle cx='76' cy='78' r='2' fill='#18181B' />
          <circle cx='84' cy='78' r='2' fill='#18181B' />

          {/* Mouth (confused) */}
          <path
            d='M76 86 Q80 84 84 86'
            stroke='#18181B'
            strokeWidth='1.5'
            fill='none'
            strokeLinecap='round'
          />
        </g>

        {/* Flying papers */}
        <g>
          {/* Paper 1 */}
          <rect
            x='100'
            y='50'
            width='20'
            height='25'
            rx='2'
            fill='white'
            stroke='#D4D4D8'
            strokeWidth='1'
            transform='rotate(15 110 62)'
          />
          <line x1='105' y1='58' x2='115' y2='56' stroke='#D4D4D8' strokeWidth='1' />
          <line x1='105' y1='63' x2='113' y2='61' stroke='#D4D4D8' strokeWidth='1' />

          {/* Paper 2 */}
          <rect
            x='115'
            y='65'
            width='18'
            height='22'
            rx='2'
            fill='white'
            stroke='#D4D4D8'
            strokeWidth='1'
            transform='rotate(-10 124 76)'
          />
          <line x1='119' y1='72' x2='128' y2='73' stroke='#D4D4D8' strokeWidth='1' />
          <line x1='119' y1='77' x2='126' y2='78' stroke='#D4D4D8' strokeWidth='1' />

          {/* Paper 3 */}
          <rect
            x='95'
            y='35'
            width='15'
            height='18'
            rx='2'
            fill='white'
            stroke='#D4D4D8'
            strokeWidth='1'
            transform='rotate(-20 102 44)'
          />
        </g>

        {/* Dots/particles */}
        <circle cx='130' cy='55' r='2' fill='#D4D4D8' />
        <circle cx='125' cy='45' r='1.5' fill='#D4D4D8' />
        <circle cx='135' cy='70' r='1.5' fill='#D4D4D8' />
        <circle cx='45' cy='50' r='2' fill='#D4D4D8' />
        <circle cx='35' cy='55' r='1.5' fill='#D4D4D8' />
      </svg>

      {/* Text */}
      <h3 className='text-xl font-semibold text-(--content-neutral-strong) mb-2'>
        No orders matched.
      </h3>
      <p className='text-sm text-(--content-neutral-medium)'>Please try another key words</p>
    </div>
  );
}
