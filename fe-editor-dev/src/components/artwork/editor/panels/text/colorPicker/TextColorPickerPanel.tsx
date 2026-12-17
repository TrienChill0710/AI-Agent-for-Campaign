'use client';

import type React from 'react';
import { PanelPopover } from '@/components/editor/panels/PanelPopover';
import TextColorPickerSection, { type TextColorPickerSectionProps } from './TextColorPickerSection';

export interface TextColorPickerPanelProps
  extends Required<
    Pick<
      TextColorPickerSectionProps,
      'color' | 'colorMode' | 'gradient' | 'mixed' | 'onModeChange' | 'onGradientChange'
    >
  > {
  isOpen: boolean;
  triggerRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  onSelectSolid: TextColorPickerSectionProps['onSelectSolid'];
  title?: string;
  /** Lined up with the panels beside it (star map): same top and height. */
  matchPanelHeight?: boolean;
  /** With a title: offer Solid / Gradient too, not solid only. */
  allowGradient?: boolean;
  /** Space between the trigger's left edge and the panel. */
  offsetFromTrigger?: number;
}

const PANEL_STYLE = { height: 'calc(100vh - 98px)' };
const MATCHED_PANEL_STYLE = { transform: 'translate(-1px, 1px)' };

export default function TextColorPickerPanel({
  isOpen,
  triggerRef,
  onClose,
  matchPanelHeight = false,
  offsetFromTrigger = 0,
  ...sectionProps
}: TextColorPickerPanelProps): React.ReactElement {
  return (
    <PanelPopover
      isOpen={isOpen}
      triggerRef={triggerRef}
      onClose={onClose}
      offsetFromTrigger={offsetFromTrigger}
      alignToPanelTop
    >
      <TextColorPickerSection
        {...sectionProps}
        onClose={onClose}
        style={matchPanelHeight ? MATCHED_PANEL_STYLE : PANEL_STYLE}
        className={`w-65 rounded-2xl bg-(--background-common-surface) ${
          matchPanelHeight ? 'editor-side-panel-height' : ''
        }`}
      />
    </PanelPopover>
  );
}
