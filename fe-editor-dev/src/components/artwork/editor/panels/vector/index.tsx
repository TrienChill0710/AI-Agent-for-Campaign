'use client';

import type React from 'react';
import PropertyPanelShell from '@/components/artwork/editor/panels/shared/PropertyPanelShell';
import MultiDesignTab from '@/components/artwork/editor/panels/image/MultiDesignTab';
import DynamicVectorPersonalizeTab from './DynamicVectorPersonalizeTab';
import VectorDesignSections from './VectorDesignSections';
import VectorPlaceholderDesignTab from './VectorPlaceholderDesignTab';
import VectorPlaceholderPersonalizeTab from './VectorPlaceholderPersonalizeTab';
import { useArtworkPropertySelection } from '@/hooks/artwork/editor/useArtworkPropertySelection';
import { useSelectedVectorLayer } from '@/hooks/artwork/editor/useSelectedVectorLayer';

const TITLE_BY_KIND = {
  vector: 'Vector',
  placeholder: 'Vector placeholder',
  'dynamic-vector': 'Dynamic vector',
};

export default function VectorPropertyPanel(): React.ReactElement {
  const { isMulti, commonKind } = useArtworkPropertySelection();
  const { kind } = useSelectedVectorLayer();

  const title = isMulti && commonKind === 'vector' ? 'Vector' : TITLE_BY_KIND[kind];
  const isDynamicVector = kind === 'dynamic-vector';
  const designTab = isDynamicVector ? <VectorDesignSections /> : <VectorPlaceholderDesignTab />;
  const personalizeTab = isDynamicVector ? (
    <DynamicVectorPersonalizeTab />
  ) : (
    <VectorPlaceholderPersonalizeTab />
  );

  return (
    <PropertyPanelShell
      title={title}
      ariaLabel='Vector properties'
      isMulti={isMulti && commonKind === 'vector'}
      designTab={designTab}
      multiDesignTab={<MultiDesignTab />}
      personalizeTab={personalizeTab}
    />
  );
}
