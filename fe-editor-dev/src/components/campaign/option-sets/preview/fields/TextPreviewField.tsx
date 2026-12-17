'use client';

import classNames from 'classnames';
import { Input, TextArea, TextField } from 'react-aria-components';
import { PREVIEW_PLACEHOLDER } from '@/constants/campaign.constants';
import type { Capitalization } from '@makeit-pod/core/personalization/options/types';
import styles from '../../../Campaign.module.css';
import { previewFieldBorderClass, previewFieldClass, previewInputClass } from '../previewStyles';
import type { PreviewFieldProps } from '../types';

const CAPITALIZATION_CLASS: Record<Capitalization, string> = {
  none: '',
  capitalize: 'capitalize',
  uppercase: 'uppercase',
  lowercase: 'lowercase',
};

export default function TextPreviewField({ option, value, isActive, onChange }: PreviewFieldProps) {
  const { settings } = option;
  const isMultiline = option.type === 'text_area';
  const maxLength = Number(settings.maxLength) || undefined;
  const inputProps = {
    placeholder: settings.placeholder || PREVIEW_PLACEHOLDER,
    maxLength,
    className: classNames(
      previewInputClass,
      CAPITALIZATION_CLASS[settings.capitalization],
      isMultiline && 'h-full resize-none',
    ),
  };

  return (
    <TextField
      aria-label={option.label}
      value={value.text}
      onChange={(text) => onChange({ text })}
      className={classNames(
        styles.previewField,
        previewFieldClass,
        previewFieldBorderClass(isActive),
        isMultiline ? 'h-21 items-end px-3 py-2.5' : 'items-center p-3',
      )}
    >
      {isMultiline ? <TextArea {...inputProps} /> : <Input {...inputProps} />}
      {maxLength && (
        <span className='shrink-0 text-(--content-neutral-light) t12-regular'>
          {value.text.length}/{maxLength}
        </span>
      )}
    </TextField>
  );
}
