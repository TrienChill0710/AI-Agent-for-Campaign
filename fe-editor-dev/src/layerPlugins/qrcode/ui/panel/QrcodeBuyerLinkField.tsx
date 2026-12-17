'use client';

import type React from 'react';
import { useEffect, useRef } from 'react';
import TextField from '@/components/system/TextField/TextField';
import { MAX_QRCODE_CONTENT_LENGTH } from '@makeit-pod/core/artwork/layers/qrcode/defaults';
import { qrContentErrorCorrection } from '@makeit-pod/core/artwork/layers/qrcode/engine/error-correction';
import { QrErrorCorrection } from '@makeit-pod/core/artwork/layers/qrcode/engine/qrcode.enum';
import type { QrcodeConfig } from '@makeit-pod/core/artwork/layers/qrcode/engine/types';
import { useQrcodeLinkDraft } from './useQrcodeLinkDraft';

type QrEncoder = typeof import('@makeit-pod/core/artwork/layers/qrcode/engine/encode-qr-matrix');
let encoder: Promise<QrEncoder> | null = null;

/** The encoder loads on first use, so a page that only shows the field does not ship it. */
function loadEncoder(): Promise<QrEncoder> {
  encoder ??= import('@makeit-pod/core/artwork/layers/qrcode/engine/encode-qr-matrix');
  return encoder;
}

/**
 * Whether `link` fits the code at the level it may be drawn at. Without the seller's config
 * (its layer not found) the strictest level is assumed, so no accepted link fails later.
 */
export async function canEncodeBuyerLink(
  link: string,
  config: QrcodeConfig | null,
): Promise<boolean> {
  const level = config ? qrContentErrorCorrection(config) : QrErrorCorrection.H;
  const { canEncodeQrContent } = await loadEncoder();
  return canEncodeQrContent(link, level);
}

/**
 * The link a buyer types for a QR code. The typed text stays here; it is applied on blur or
 * Enter, once it fits the code (else a toast says why and the last applied link stays). An
 * emptied field applies null: the seller's own link. One field for the editor's buyer preview
 * and the campaign's option preview, so both read and check the same.
 */
export default function QrcodeBuyerLinkField({
  config,
  applied,
  onApply,
  label,
  ariaLabel,
}: {
  config: QrcodeConfig | null;
  /** The link applied now; null for the seller's. A new one from outside replaces the text. */
  applied: string | null;
  onApply: (link: string | null) => void;
  label?: string;
  ariaLabel?: string;
}): React.ReactElement {
  const { draft, setDraft, reject } = useQrcodeLinkDraft(applied ?? '');
  const lastApplied = useRef(applied);

  useEffect(() => {
    if (applied === lastApplied.current) return;
    lastApplied.current = applied;
    setDraft(applied ?? '');
  }, [applied, setDraft]);

  // The link being checked; Enter then blur check it once, and a newer one wins.
  const checking = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    void loadEncoder();
  }, []);

  const applyLink = async () => {
    const link = draft.trim() || null;
    if (link === lastApplied.current || link === checking.current) return;
    checking.current = link;
    const fits = !link || (await canEncodeBuyerLink(link, config));
    if (checking.current !== link) return;
    checking.current = undefined;
    if (!fits) {
      reject('This text is too long for a QR code', 'Shorten the link and try again.');
      return;
    }
    lastApplied.current = link;
    onApply(link);
  };

  return (
    <TextField
      size='xs'
      label={label}
      aria-label={label ? undefined : ariaLabel}
      placeholder='Enter your link here'
      description='Type/Paste a URL or text to encode'
      value={draft}
      maxLength={MAX_QRCODE_CONTENT_LENGTH}
      onChange={setDraft}
      onBlur={() => void applyLink()}
      onKeyDown={(event) => {
        if (event.key === 'Enter') void applyLink();
      }}
    />
  );
}
