'use client';

import type React from 'react';
import { useId } from 'react';
import {
  usePersonalizeConnector,
  type PersonalizeConnectorOptions,
} from '@/hooks/artwork/editor/usePersonalizeConnector';
import styles from './PersonalizeConnector.module.css';

const START_RING_RADIUS = 6;
const STROKE_WIDTH = 1.5;
const FLOW_COLOR = '#aed7ff';
const LINE_COLOR = 'var(--content-info-default)';

export interface PersonalizeConnectorProps extends PersonalizeConnectorOptions {
  layerId: string;
}

export default function PersonalizeConnector({
  layerId,
  ...options
}: PersonalizeConnectorProps): React.ReactElement {
  const { pathRef, flowRef, startRef, arrowRef, holeCount, setHoleNode, visible } =
    usePersonalizeConnector(layerId, options);
  const maskId = useId();

  return (
    <svg
      className='pointer-events-none fixed inset-0 z-30 h-full w-full'
      aria-hidden='true'
      style={{ visibility: visible ? 'visible' : 'hidden' }}
    >
      <defs>
        <mask id={maskId}>
          <rect width='100%' height='100%' fill='white' />
          {Array.from({ length: holeCount }, (_, index) => (
            <rect key={index} ref={(node) => setHoleNode(index, node)} fill='black' />
          ))}
        </mask>
      </defs>
      <g mask={`url(#${maskId})`} fill='none' stroke={LINE_COLOR} strokeWidth={STROKE_WIDTH}>
        <path ref={pathRef} />
        <path
          ref={flowRef}
          className={styles.flow}
          pathLength={1}
          stroke={FLOW_COLOR}
          strokeLinecap='round'
        />
        <circle ref={startRef} r={START_RING_RADIUS} fill='var(--background-common-surface)' />
        <path ref={arrowRef} strokeLinecap='round' strokeLinejoin='round' />
      </g>
    </svg>
  );
}
