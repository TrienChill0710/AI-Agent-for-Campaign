'use client';

import type React from 'react';
import PropertyPanelShell from '@/components/artwork/editor/panels/shared/PropertyPanelShell';
import { useArtworkPropertySelection } from '@/hooks/artwork/editor/useArtworkPropertySelection';
import QrcodeDesignTab from './QrcodeDesignTab';
import QrcodeMultiDesignTab from './QrcodeMultiDesignTab';
import QrcodePersonalizeTab from './QrcodePersonalizeTab';

/** The QR code property panel; its buyer preview is the layer UI's `personalize` slot. */
export default function QrcodePropertyPanel(): React.ReactElement {
  const { isMulti, commonKind } = useArtworkPropertySelection();

  return (
    <PropertyPanelShell
      title='QR Code'
      ariaLabel='QR Code properties'
      isMulti={isMulti && commonKind === 'qrcode'}
      designTab={<QrcodeDesignTab />}
      multiDesignTab={<QrcodeMultiDesignTab />}
      personalizeTab={<QrcodePersonalizeTab />}
    />
  );
}
