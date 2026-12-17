'use client';

import type React from 'react';
import PropertyPanelShell from '@/components/artwork/editor/panels/shared/PropertyPanelShell';
import ImageDesignTab from './ImageDesignTab';
import DynamicImagePersonalizeTab from './DynamicImagePersonalizeTab';
import ImagePlaceholderPersonalizeTab from './ImagePlaceholderPersonalizeTab';
import MultiDesignTab from './MultiDesignTab';
import { useArtworkPropertySelection } from '@/hooks/artwork/editor/useArtworkPropertySelection';
import { useSelectedImageLayer } from '@/hooks/artwork/editor/useSelectedImageLayer';

const TITLE_BY_KIND = {
  image: 'Image',
  placeholder: 'Image placeholder',
  'dynamic-image': 'Dynamic image',
};

export default function ImagePropertyPanel(): React.ReactElement {
  const { isMulti, commonKind } = useArtworkPropertySelection();
  const { kind } = useSelectedImageLayer();

  const title = isMulti && commonKind === 'image' ? 'Image' : TITLE_BY_KIND[kind];
  const isDynamicImage = kind === 'dynamic-image';
  const designTab = <ImageDesignTab />;
  const personalizeTab = isDynamicImage ? (
    <DynamicImagePersonalizeTab />
  ) : (
    <ImagePlaceholderPersonalizeTab />
  );
  return (
    <PropertyPanelShell
      title={title}
      ariaLabel='Image properties'
      isMulti={isMulti && commonKind === 'image'}
      designTab={designTab}
      multiDesignTab={<MultiDesignTab />}
      personalizeTab={personalizeTab}
    />
  );
}
