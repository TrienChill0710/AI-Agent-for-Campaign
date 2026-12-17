'use client';

import type React from 'react';
import { WORDCLOUD_LABEL } from '@makeit-pod/core/artwork/layers/wordcloud/schema';
import type { ElementInsertPanelProps } from '@/components/artwork/editor/layers/layerUI';
import TemplateInsertPanel from '@/components/artwork/editor/panels/shared/templateInsert/TemplateInsertPanel';
import TemplateTileGrid from '@/components/artwork/editor/panels/shared/templateInsert/TemplateTileGrid';
import { WORDCLOUD_TEMPLATES } from '@makeit-pod/core/artwork/layers/wordcloud/templates';
import { wordcloudTemplateThumb } from './wordcloud-template-thumb';
import { prebakeWordcloudTemplate } from './prebakeWordcloudTemplate';

/** The Figma tiles (static images), in Figma order. */
const TILES = WORDCLOUD_TEMPLATES.map(({ id, name }) => ({
  id,
  name,
  thumb: wordcloudTemplateThumb(id),
}));

/** "Word Cloud" insert panel (Figma 16256:103444): a default layer, or one of the 10 templates. */
export default function WordcloudInsertPanel({
  onAdd,
  onClose,
}: ElementInsertPanelProps): React.ReactElement {
  return (
    <TemplateInsertPanel
      title={WORDCLOUD_LABEL}
      addLabel='Add word cloud'
      onAdd={onAdd}
      onClose={onClose}
    >
      <TemplateTileGrid
        templates={TILES}
        onSelect={(id) => onAdd(id)}
        onPrebake={prebakeWordcloudTemplate}
      />
    </TemplateInsertPanel>
  );
}
