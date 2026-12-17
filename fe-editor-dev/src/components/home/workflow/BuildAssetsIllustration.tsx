'use client';

import { ArtworkNode } from './buildAssets/ArtworkNode';
import { Connector } from './buildAssets/Connector';
import { DetectedObjectNode } from './buildAssets/DetectedObjectNode';
import { GenerateNode } from './buildAssets/GenerateNode';
import { OutputGrid } from './buildAssets/OutputGrid';
import { CONNECTORS } from '@/constants/homeWorkflow.constant';

/** Figma 432:16171 — artwork, object detection, generation, results. */
export function BuildAssetsIllustration() {
  return (
    <>
      {/* Drawn first so the curves sit behind every node */}
      {CONNECTORS.map((c, index) => (
        <Connector key={c.d} index={index} {...c} />
      ))}

      <ArtworkNode />
      <DetectedObjectNode />
      <GenerateNode />
      <OutputGrid />
    </>
  );
}
