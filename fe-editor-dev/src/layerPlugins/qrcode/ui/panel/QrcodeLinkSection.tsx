'use client';

import type React from 'react';
import { PanelSection } from '@/components/artwork/editor/panels/shared';
import TextField from '@/components/system/TextField/TextField';
import toast from '@/components/system/Toast/Toast';
import { MAX_QRCODE_CONTENT_LENGTH } from '@makeit-pod/core/artwork/layers/qrcode/defaults';
import { qrContentErrorCorrection } from '@makeit-pod/core/artwork/layers/qrcode/engine/error-correction';
import { canEncodeQrContent } from '@makeit-pod/core/artwork/layers/qrcode/engine/encode-qr-matrix';
import type { QrcodeConfig } from '@makeit-pod/core/artwork/layers/qrcode/engine/types';
import { useQrcodeLinkDraft } from './useQrcodeLinkDraft';

/**
 * Link draft. Typing only edits the draft; the code (and undo history) changes on Enter or
 * blur, so the encoder never runs per keystroke. Keyed by layer + content so switching
 * layers or undo/redo resets the draft.
 */
export default function QrcodeLinkSection({
  config,
  onGenerate,
}: {
  config: QrcodeConfig;
  onGenerate: (content: string) => void;
}): React.ReactElement {
  const { draft, setDraft, reject } = useQrcodeLinkDraft(config.content);

  const handleGenerate = () => {
    const content = draft.trim();
    if (content === config.content) return;
    if (!content) {
      reject('Generation failed', 'Enter a link or text to encode.');
      return;
    }
    if (!canEncodeQrContent(content, qrContentErrorCorrection(config))) {
      reject('Generation failed', 'This text is too long for a QR code.');
      return;
    }
    onGenerate(content);
    toast.success('Generated successfully');
  };

  return (
    <PanelSection title='Link'>
      <TextField
        aria-label='Link'
        size='xs'
        placeholder='https://makeitpod.net'
        description='Type/Paste a URL or text to encode'
        value={draft}
        maxLength={MAX_QRCODE_CONTENT_LENGTH}
        onChange={setDraft}
        onBlur={handleGenerate}
        onKeyDown={(event) => {
          if (event.key === 'Enter') handleGenerate();
        }}
      />
    </PanelSection>
  );
}
