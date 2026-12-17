'use client';

import { type ReactNode, useState } from 'react';
import FitHeightIcon from '@/assets/icons/fit-height.svg';
import MoveIcon from '@/assets/icons/move.svg';
import Rotate90Icon from '@/assets/icons/rotate-90.svg';
import SearchIcon from '@/assets/icons/search-20.svg';
import CollapsibleSectionBody from '@/components/storefront-settings/CollapsibleSectionBody';
import CollapsibleSectionHeader from '@/components/storefront-settings/CollapsibleSectionHeader';
import SettingRow from '@/components/storefront-settings/SettingRow';
import Text from '@/components/system/Text/Text';
import styles from '@/styles/StorefrontSettings.module.css';
import type { StorefrontSettings } from '@/types/storefront-settings.types';

/** Boolean keys of StorefrontSettings driven by this section. */
type ImageUploadKey = 'allowZoom' | 'allowRotate' | 'allowMove' | 'resizePreviewToFit';

/** Rows and their glyphs, verbatim from Figma `190:234346` section 3. */
const IMAGE_UPLOAD_ROWS: ReadonlyArray<{
  key: ImageUploadKey;
  label: string;
  icon: ReactNode;
}> = [
  {
    key: 'allowZoom',
    label: 'Allow zoom',
    icon: <SearchIcon width={20} height={20} aria-hidden />,
  },
  {
    key: 'allowRotate',
    label: 'Allow rotate',
    icon: <Rotate90Icon width={20} height={20} aria-hidden />,
  },
  { key: 'allowMove', label: 'Allow move', icon: <MoveIcon width={20} height={20} aria-hidden /> },
  {
    key: 'resizePreviewToFit',
    label: 'Resize to fit preview area',
    icon: <FitHeightIcon width={20} height={20} aria-hidden />,
  },
];

export interface ImageUploadSectionProps {
  settings: Pick<StorefrontSettings, ImageUploadKey>;
  onChange: (key: ImageUploadKey, value: boolean) => void;
  /**
   * Raised while the pointer is over one of the tool rows, so the preview can
   * outline the popup artwork those rows govern. Scoped to the rows rather
   * than the whole section: the heading and its blurb describe the group
   * without changing how the artwork renders.
   */
  onRowHoverChange?: (isHovered: boolean) => void;
}

/** "Preview with upload image" — controls offered after a buyer uploads artwork. */
export default function ImageUploadSection({
  settings,
  onChange,
  onRowHoverChange,
}: ImageUploadSectionProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div className={styles.optionGroup}>
      <CollapsibleSectionHeader
        title='Preview with upload image'
        isExpanded={isExpanded}
        /* Collapsing unmounts a hovered row, which fires no pointerleave — the
           outline would otherwise stay painted over a row that is gone. */
        onToggleExpanded={() =>
          setIsExpanded((prev) => {
            if (prev) onRowHoverChange?.(false);
            return !prev;
          })
        }
      />
      <CollapsibleSectionBody isExpanded={isExpanded}>
        <Text size='14' weight='regular' color='muted'>
          Enable tools that help buyer interact with their uploaded image on live preview
        </Text>
        {IMAGE_UPLOAD_ROWS.map((row) => (
          <SettingRow
            key={row.key}
            label={row.label}
            variant='filled'
            leadingIcon={row.icon}
            isSelected={settings[row.key]}
            onChange={(value) => onChange(row.key, value)}
            onHoverChange={onRowHoverChange}
          />
        ))}
      </CollapsibleSectionBody>
    </div>
  );
}
