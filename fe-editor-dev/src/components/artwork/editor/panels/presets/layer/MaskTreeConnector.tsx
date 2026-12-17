'use client';

import type React from 'react';

const ROW_HEIGHT = 40;
const ANCHOR_BOTTOM = 20;
const ARROW_OFFSET = 3;

export default function MaskTreeConnector({
  childCount = 1,
  rowGap = 0,
}: {
  childCount?: number;
  rowGap?: number;
}): React.ReactElement {
  const rowStep = ROW_HEIGHT + rowGap;
  const height =
    ROW_HEIGHT + rowGap - ANCHOR_BOTTOM - ARROW_OFFSET + Math.max(0, childCount) * rowStep;
  const tailY = height - 5.5;

  return (
    <svg
      xmlns='http://www.w3.org/2000/svg'
      width='13'
      height={height}
      viewBox={`0 0 13 ${height}`}
      className='absolute -ml-1 bottom-5 shrink-0'
      fill='none'
    >
      <path
        d={`M11.6821 ${height}C11.9583 ${height} 12.1821 ${height - 0.2239} 12.1821 ${height - 0.5}C12.1821 ${height - 0.7761} 11.9583 ${height - 1} 11.6821 ${height - 1}V${height - 0.5}V${height}ZM4.03568 0.146447C3.84042 -0.0488155 3.52384 -0.0488155 3.32858 0.146447L0.146595 3.32843C-0.0486672 3.52369 -0.0486672 3.84027 0.146595 4.03553C0.341857 4.2308 0.65844 4.2308 0.853702 4.03553L3.68213 1.20711L6.51056 4.03553C6.70582 4.2308 7.0224 4.2308 7.21766 4.03553C7.41293 3.84027 7.41293 3.52369 7.21766 3.32843L4.03568 0.146447ZM3.68213 ${tailY}H4.18213V0.5H3.68213H3.18213V${tailY}H3.68213M8.68213 ${height - 0.5}V${height - 1}C6.19685 ${height - 1} 4.18213 ${height - 3.0147} 4.18213 ${tailY}H3.68213H3.18213C3.18213 ${height - 2.4624} 5.64456 ${height} 8.68213 ${height}V${height - 0.5}Z`}
        fill='var(--border-neutral-medium, #D4D4D8)'
      />
    </svg>
  );
}
