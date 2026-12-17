'use client';

import type React from 'react';
import TextColorPickerSection from '@/components/artwork/editor/panels/text/colorPicker/TextColorPickerSection';
import { useBackgroundPanelControls } from '@/hooks/editor/useBackgroundPanelControls';

interface BackgroundColorChooserPanelProps {
  onClose: () => void;
}

export const BackgroundColorChooserPanel: React.FC<BackgroundColorChooserPanelProps> = ({
  onClose,
}) => {
  const { color, opacity, onSolidColorChange } = useBackgroundPanelControls();

  return (
    <TextColorPickerSection
      title='Choose color'
      color={{ hex: color, alpha: opacity }}
      onSelectSolid={onSolidColorChange}
      onClose={onClose}
      headerClassName='h-16.25! bg-(--background-common-surface)'
      className='h-full w-full rounded-2xl border border-(--border-common-card-on-surface) bg-(--background-common-inverse) shadow-(--shadow-option-preview)'
    />
  );
};
