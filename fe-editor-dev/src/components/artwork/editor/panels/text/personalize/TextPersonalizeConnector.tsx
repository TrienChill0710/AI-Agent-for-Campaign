'use client';

import type React from 'react';
import PersonalizeConnector from '@/components/artwork/editor/panels/personalize/PersonalizeConnector';

export default function TextPersonalizeConnector({
  layerId,
}: {
  layerId: string;
}): React.ReactElement {
  return <PersonalizeConnector layerId={layerId} />;
}
