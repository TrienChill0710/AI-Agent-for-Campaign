'use client';

import type React from 'react';
import type { ElementInsertPanelProps } from '@/components/artwork/editor/layers/layerUI';
import TemplateInsertPanel from '@/components/artwork/editor/panels/shared/templateInsert/TemplateInsertPanel';
import WordsearchTemplateGrid from './WordsearchTemplateGrid';

/** "Word Search" insert panel: "Add word search" inserts a default layer, a template tile inserts that preset. */
export default function WordsearchInsertPanel({
  onAdd,
  onClose,
}: ElementInsertPanelProps): React.ReactElement {
  return (
    <TemplateInsertPanel
      title='Word Search'
      addLabel='Add word search'
      onAdd={onAdd}
      onClose={onClose}
    >
      <WordsearchTemplateGrid onSelect={onAdd} />
    </TemplateInsertPanel>
  );
}
