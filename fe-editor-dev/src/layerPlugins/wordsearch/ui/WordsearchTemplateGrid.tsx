'use client';

import type React from 'react';
import { useEffect } from 'react';
import TemplateTileGrid from '@/components/artwork/editor/panels/shared/templateInsert/TemplateTileGrid';
import { WORDSEARCH_TEMPLATES } from '@makeit-pod/core/artwork/layers/wordsearch/templates';
import {
  prebakeWordsearchTemplate,
  warmWordsearchTemplateAssets,
} from './prewarmWordsearchTemplates';

/**
 * Word Search template tiles (Figma 14027:171874). Opening the grid warms the template
 * fonts/brushes and hovering a tile bakes it, so the first insert shows at once instead of
 * waiting on downloads and the bake.
 */
export default function WordsearchTemplateGrid({
  onSelect,
}: {
  onSelect: (templateId: string) => void;
}): React.ReactElement {
  useEffect(() => {
    warmWordsearchTemplateAssets();
  }, []);

  return (
    <TemplateTileGrid
      templates={WORDSEARCH_TEMPLATES}
      onSelect={onSelect}
      onPrebake={prebakeWordsearchTemplate}
    />
  );
}
