import type React from 'react';
import { memo } from 'react';
import PatternSection from './PatternSection';
import ShadowSection from './ShadowSection';
import { SectionDivider } from '@/components/artwork/editor/panels/shared';
import StyleSection from './StyleSection';
import TransformSection from './TransformSection';
import AppearancesSection from '@/components/artwork/editor/panels/shared/AppearancesSection';
import ColorFillSection from './ColorFillSection';
import StrokeSection from './StrokeSection';
import { useSelectedArtworkTextSlice } from '@/hooks/artwork/editor/useSelectedArtworkTextSlice';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { textWarpUI } from '@/components/artwork/editor/textWarpKinds';
import type { TextWarpType } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';

type EffectSectionsProps = { show: boolean; withPattern?: boolean };

const EffectSections: React.FC<EffectSectionsProps> = ({ show, withPattern = false }) => {
  if (!show) return null;
  return (
    <>
      <SectionDivider />
      <StrokeSection />
      {withPattern ? (
        <>
          <SectionDivider />
          <PatternSection />
        </>
      ) : null}
      <SectionDivider />
      <ShadowSection />
    </>
  );
};

function DesignTab(): React.ReactElement {
  // Only the warp kind picks the sections: each section subscribes to its own slice, so an
  // edit to the layer re-renders the sections it touches, not the whole tab.
  const warpType = useSelectedArtworkTextSlice((layer) => layer.warp.type);
  const isGroupSelection = useArtworkEditorStore((s) =>
    s.selectedLayers.some((layer) => layer.mode === 'object'),
  );
  const showEffects = !isGroupSelection;

  if (warpType == null || warpType === 'none') {
    return <NormalEffectSection showEffects={showEffects} />;
  }
  return <WarpDesignSections warpType={warpType} showEffects={showEffects} />;
}

type SectionsProps = { showEffects: boolean };

const HIDDEN_EFFECT_SECTIONS = new Set<TextWarpType>(['wave', 'distort', 'circle']);

/** Warped text: the warp's own section, and the shared ones as its UI asks. */
const WarpDesignSections: React.FC<SectionsProps & { warpType: TextWarpType }> = ({
  warpType,
  showEffects,
}) => {
  const ui = textWarpUI[warpType];
  const EffectSection = HIDDEN_EFFECT_SECTIONS.has(warpType) ? undefined : ui?.EffectSection;
  // A warp without a pattern section still shows it while its layer has a pattern on (set
  // before the section was hidden): the export prints it, so it must stay editable.
  const hasPattern = useSelectedArtworkTextSlice((layer) => layer.pattern.enabled);
  const withPattern = (ui?.panel?.withPattern ?? true) || hasPattern === true;
  return (
    <>
      <TransformSection />
      <AppearancesSection />
      <SectionDivider />
      {EffectSection ? (
        <>
          <EffectSection />
          <SectionDivider />
        </>
      ) : null}
      <StyleSection variant={ui?.panel?.style ?? 'font-only'} directionMode='none' />
      <SectionDivider />
      <ColorFillSection />
      <EffectSections show={showEffects} withPattern={withPattern} />
    </>
  );
};

const NormalEffectSection: React.FC<SectionsProps> = ({ showEffects }) => {
  return (
    <>
      <TransformSection />
      <AppearancesSection />
      <SectionDivider />
      <StyleSection />
      <SectionDivider />
      <ColorFillSection />
      <EffectSections show={showEffects} withPattern />
    </>
  );
};

// The panel above re-renders on every layer edit; the tab follows its own subscriptions.
export default memo(DesignTab);
