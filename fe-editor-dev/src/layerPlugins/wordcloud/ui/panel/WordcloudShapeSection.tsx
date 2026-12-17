'use client';

import { Upload } from 'lucide-react';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import WarpShapeUploadModal from '@/components/artwork/editor/modals/WarpShapeUploadModal';
import TilePickerSection from '@/components/artwork/editor/panels/shared/tilePicker/TilePickerSection';
import type { TilePickerExtraSection } from '@/components/artwork/editor/panels/shared/tilePicker/TilePickerParts';
import type { TilePickerGroupProps } from '@/components/artwork/editor/panels/shared/tilePicker/useTilePickerGroup';
import Button from '@/components/system/Button/Button';
import WordsearchPatternTile from '../../../wordsearch/ui/panel/WordsearchPatternTile';
import { WordsearchPickerGroup } from '../../../wordsearch/ui/panel/wordsearch-ui.enum';
import type { WordcloudLayoutPatch } from '@makeit-pod/core/artwork/layers/wordcloud/commands';
import type { WcCustomShape } from '@makeit-pod/core/artwork/layers/wordcloud/engine/custom-shape';
import { fnv1a } from '@makeit-pod/core/artwork/layers/wordcloud/engine/layout-inputs-hash';
import type { WordcloudConfig } from '@makeit-pod/core/artwork/layers/wordcloud/engine/types';
import { WcShape } from '@makeit-pod/core/artwork/layers/wordcloud/engine/wordcloud.enum';
import { fileToCustomShape } from './uploaded-shape-outline';
import { addUploadedShape, useUploadedShapes } from './uploadedShapesSession';
import { WC_SHAPE_OPTIONS, WC_TEMPLATE_SHAPE_LABEL } from './wordcloud-panel-options';

/** An uploaded outline drawn in its unit box (numbers-only path data the layer stores). */
function UploadedShapeTile({ shape }: { shape: WcCustomShape }): React.ReactElement {
  return (
    <svg viewBox='0 0 1 1' className='size-full' aria-hidden='true'>
      <path d={shape.path} fill='currentColor' fillRule='nonzero' />
    </svg>
  );
}

const keyOf = (shape: WcCustomShape) => fnv1a(shape.path);

/**
 * The Shape field and its picker: Word Search shapes, plus "Uploaded patterns" (Figma
 * `16273:129127`): this session's uploads and the layer's own. Uploading reads the outline
 * from the local file (PNG traced, SVG parsed) and applies it at once.
 */
export default function WordcloudShapeSection({
  config,
  onChange,
  picker,
}: {
  config: Pick<WordcloudConfig, 'shape' | 'customShape'>;
  onChange: (patch: WordcloudLayoutPatch) => void;
  picker: TilePickerGroupProps;
}): React.ReactElement {
  const [isUploadOpen, setUploadOpen] = useState(false);
  const session = useUploadedShapes();
  const own = config.shape === WcShape.UPLOADED ? config.customShape : null;
  // A saved layer's upload joins the session list, so picking another shape does not lose it.
  useEffect(() => {
    if (own) addUploadedShape(own);
  }, [own]);
  const uploads = useMemo(() => {
    const list = own && !session.some((s) => s.path === own.path) ? [own, ...session] : session;
    return new Map(list.map((shape) => [keyOf(shape), shape]));
  }, [own, session]);

  const choose = (shape: WcCustomShape) =>
    onChange({ shape: WcShape.UPLOADED, customShape: shape });
  const upload = async (file: File) => {
    const shape = await fileToCustomShape(file);
    addUploadedShape(shape);
    choose(shape);
  };

  const extraSection: TilePickerExtraSection = {
    title: 'Uploaded patterns',
    icon: <Upload size={16} />,
    tiles: [...uploads].map(([key, shape]) => ({ key, name: shape.name })),
    selectedKey: own ? keyOf(own) : null,
    emptyText: 'Shapes you upload appear here.',
    onChoose: (key) => {
      const shape = uploads.get(key);
      if (shape) choose(shape);
    },
    renderTile: (key) => {
      const shape = uploads.get(key);
      return shape ? <UploadedShapeTile shape={shape} /> : null;
    },
    action: (
      <Button variant='outline' color='neutral' size='small' onPress={() => setUploadOpen(true)}>
        Upload shape
      </Button>
    ),
  };

  return (
    <>
      <TilePickerSection
        title='Shape'
        pickerTitle='Choose shape'
        allTitle='All shape'
        options={WC_SHAPE_OPTIONS}
        fallbackLabel={own ? own.name : WC_TEMPLATE_SHAPE_LABEL}
        value={config.shape}
        onChange={(shape) => onChange({ shape, customShape: null })}
        renderTile={(shape) => (
          <WordsearchPatternTile group={WordsearchPickerGroup.SHAPE} value={shape} />
        )}
        extraSection={extraSection}
        {...picker}
      />
      <WarpShapeUploadModal
        isOpen={isUploadOpen}
        onClose={() => setUploadOpen(false)}
        onUpload={upload}
      />
    </>
  );
}
