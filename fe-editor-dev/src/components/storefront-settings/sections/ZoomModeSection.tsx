'use client';

import { useId, useState } from 'react';
import RadioGroup from '@/components/system/RadioGroup/RadioGroup';
import Text from '@/components/system/Text/Text';
import styles from '@/styles/StorefrontSettings.module.css';
import { ZoomMode } from '@/enums/storefront-settings.enum';
import CollapsibleSectionBody from '@/components/storefront-settings/CollapsibleSectionBody';
import CollapsibleSectionHeader from '@/components/storefront-settings/CollapsibleSectionHeader';
import RadioCardOption from '@/components/storefront-settings/RadioCardOption';
import SettingRow from '@/components/storefront-settings/SettingRow';

/** Verbatim from Figma `190:234346` section 4. */
const ZOOM_MODE_OPTIONS: ReadonlyArray<{ value: ZoomMode; title: string }> = [
  { value: ZoomMode.NONE, title: 'No zoom' },
  { value: ZoomMode.HOVER, title: 'Zoom on hover' },
  { value: ZoomMode.CLICK, title: 'Zoom on click' },
];

export interface ZoomModeSectionProps {
  zoomMode: ZoomMode;
  onZoomModeChange: (value: ZoomMode) => void;
  enableZoomOnMobile: boolean;
  onEnableZoomOnMobileChange: (value: boolean) => void;
  /** False when no zoom behavior is selected. */
  isMobileZoomAvailable: boolean;
  /**
   * Raised while the pointer is over one of the zoom options, so the preview
   * can outline the artwork those options govern. Scoped to the three chips
   * rather than the whole section: the section heading and the mobile-zoom row
   * do not change how the artwork itself behaves.
   */
  onOptionHoverChange?: (isHovered: boolean) => void;
}

/** "Zoom mode" — wrapping chip options plus the dependent mobile-zoom row. */
export default function ZoomModeSection({
  zoomMode,
  onZoomModeChange,
  enableZoomOnMobile,
  onEnableZoomOnMobileChange,
  isMobileZoomAvailable,
  onOptionHoverChange,
}: ZoomModeSectionProps) {
  const headingId = useId();
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div className={styles.optionGroup}>
      <CollapsibleSectionHeader
        title='Zoom preview'
        isExpanded={isExpanded}
        /* Collapsing unmounts a hovered chip, which fires no pointerleave — the
           outline would otherwise stay painted over an option that is gone. */
        onToggleExpanded={() =>
          setIsExpanded((prev) => {
            if (prev) onOptionHoverChange?.(false);
            return !prev;
          })
        }
        titleId={headingId}
      />
      <CollapsibleSectionBody isExpanded={isExpanded}>
        <Text size='14' weight='regular' color='muted'>
          Select zoom behavior on preview image
        </Text>
        <RadioGroup
          aria-labelledby={headingId}
          value={zoomMode}
          onChange={(next) => onZoomModeChange(next as ZoomMode)}
          className={styles.optionGroup}
        >
          {ZOOM_MODE_OPTIONS.map((option) => (
            <RadioCardOption
              key={option.value}
              value={option.value}
              title={option.title}
              isBlock
              onHoverChange={onOptionHoverChange}
            />
          ))}
        </RadioGroup>
        <SettingRow
          label='Enable zoom on mobile'
          variant='filled'
          isSelected={enableZoomOnMobile}
          onChange={onEnableZoomOnMobileChange}
          isDisabled={!isMobileZoomAvailable}
        />
      </CollapsibleSectionBody>
    </div>
  );
}
