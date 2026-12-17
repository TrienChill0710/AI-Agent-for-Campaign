'use client';

import type React from 'react';
import Divider from '@/components/common/Divider';
import PersonalizeSection, {
  PersonalizeTabBody,
} from '@/components/artwork/editor/panels/shared/personalize/PersonalizeSection';
import PersonalizeToggleRow from '@/components/artwork/editor/panels/shared/personalize/PersonalizeToggleRow';
import toast from '@/components/system/Toast/Toast';
import { canEncodeQrContent } from '@makeit-pod/core/artwork/layers/qrcode/engine/encode-qr-matrix';
import { QrErrorCorrection } from '@makeit-pod/core/artwork/layers/qrcode/engine/qrcode.enum';
import { useQrcodeLayerActions } from '../useQrcodeLayerActions';

function OptionRow({
  label,
  description,
  isSelected,
  flushTop,
  onChange,
}: {
  label: string;
  description: string;
  isSelected: boolean;
  flushTop?: boolean;
  onChange: (value: boolean) => void;
}): React.ReactElement {
  return (
    <PersonalizeSection className='gap-2' flushTop={flushTop}>
      <PersonalizeToggleRow label={label} isSelected={isSelected} onChange={onChange} />
      <p className='t12-regular text-(--content-neutral-medium)'>{description}</p>
    </PersonalizeSection>
  );
}

/**
 * Seller-side switches for what buyers may change; stored in `qrcode.personalize`. The
 * code is personalizable while either option is on (no master switch in the design).
 */
export default function QrcodePersonalizeTab(): React.ReactElement | null {
  const { layer, updatePersonalize } = useQrcodeLayerActions();
  if (!layer) return null;
  const { link, uploadImage } = layer.qrcode.personalize;

  // A buyer logo makes the code level H, which holds less text than the seller's link may.
  const setUploadImage = (value: boolean) => {
    if (value && !canEncodeQrContent(layer.qrcode.content, QrErrorCorrection.H)) {
      toast.danger('This link is too long for a buyer logo', 'Shorten the link and try again.');
      return;
    }
    updatePersonalize({ uploadImage: value });
  };

  return (
    <PersonalizeTabBody>
      <OptionRow
        label='Link'
        description='Buyers can add a link to the QR code.'
        isSelected={link}
        flushTop
        onChange={(value) => updatePersonalize({ link: value })}
      />
      <Divider />
      <OptionRow
        label='Upload icon/logo'
        description='Buyers can add a logo to the center of the QR code.'
        isSelected={uploadImage}
        onChange={setUploadImage}
      />
    </PersonalizeTabBody>
  );
}
