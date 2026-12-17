'use client';

import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import TextField from '@/components/system/TextField/TextField';
import type { PersonalizationInput } from '@makeit-pod/core/artwork/plugin/api';
import type { InputOptionFieldProps } from '../types';
import { checkOptionValue } from './checkOptionValue';

type UrlInput = Extract<PersonalizationInput, { format: 'URL' }>;

/** The seller's link, which be-editor gives as the option's `defaultValue`. */
const sellerLinkOf = (option: InputOptionFieldProps['option']): string => {
  const link = option.settings.externalSettings?.defaultValue;
  return typeof link === 'string' ? link : '';
};

/**
 * A `URL` option: the link stays in the field until blur or Enter, then is checked against the
 * source layer (e.g. it fits the QR code) and only sent once it passes; else the field says why
 * and the last sent link stays. It starts at the seller's link, which the layer already shows;
 * an emptied field sends none: the seller's own link.
 */
export default function UrlOptionField({
  option,
  value,
  onChange,
  input,
  sourceLayer,
  facet,
}: InputOptionFieldProps<UrlInput>): React.ReactElement {
  const shown = value.text || sellerLinkOf(option);
  const [draft, setDraft] = useState(shown);
  const [error, setError] = useState<string | null>(null);
  const applied = useRef(shown);
  // The link being checked; Enter then blur check it once, and a newer one wins.
  const checking = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (shown === applied.current) return;
    applied.current = shown;
    setDraft(shown);
    setError(null);
  }, [shown]);

  const apply = async () => {
    const link = draft.trim();
    if (link === applied.current || link === checking.current) return;
    checking.current = link;
    const reason = await checkOptionValue(input, sourceLayer, facet, link).catch(() => null);
    if (checking.current !== link) return;
    checking.current = undefined;
    setError(reason);
    if (reason) return;
    applied.current = link;
    onChange({ text: link });
  };

  return (
    <TextField
      size='xs'
      aria-label={option.label}
      placeholder={option.settings.placeholder || 'Enter your link here'}
      value={draft}
      maxLength={input.maxLength}
      isInvalid={error !== null}
      errorMessage={error ?? undefined}
      onChange={(text) => {
        setDraft(text);
        setError(null);
      }}
      onBlur={() => void apply()}
      onKeyDown={(event) => {
        if (event.key === 'Enter') void apply();
      }}
    />
  );
}
