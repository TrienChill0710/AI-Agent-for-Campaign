import {
  TextAlignStart,
  TextAlignCenter,
  TextAlignEnd,
  TextAlignJustify,
  Ellipsis,
  X,
  Unlink,
  Type,
} from 'lucide-react';
import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from 'react-aria-components';
import Tooltip from '@/components/system/Tooltip/Tooltip';
import IconButton from '@/components/system/IconButton/IconButton';
import { ModeButton, PanelSection } from '@/components/artwork/editor/panels/shared';
import TextStylePanel, { DEFAULT_DRAFT, type StyleDraft } from './TextStylePanel';
import TypographyControls from './TypographyControls';
import AdvanceSettingsPopover from './AdvanceSettingsPopover';
import FontSizeStepper from './FontSizeStepper';
import TextSizeModeToggle from './TextSizeModeToggle';
import { getAutoLineHeightPercent } from '@/lib/artwork/textEngine/fonts/autoLineHeight';
import HorizontalDirectionIcon from '@/assets/icons/artwork/horizontal-direction.svg';
import VerticalDirectionIcon from '@/assets/icons/artwork/vertical-direction.svg';
import type {
  ArtworkTextAlign,
  ArtworkTextLayoutMode,
} from '@makeit-pod/core/artwork/engines/text/types';
import type {
  ArtworkTextCircleWarpPayload,
  CircleWarpArcAlign,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import { getScaleTextOffFontSize } from '@/lib/artwork/textEngine/layout/scaleTextEffectiveFontSize';
import { useScaleTextEffectiveFontSizes } from '@/hooks/artwork/editor/useScaleTextEffectiveFontSizes';
import { withTextAffixes } from '@makeit-pod/core/artwork/layers/text/textAffix';
import {
  useArtworkMultiTextLayers,
  useArtworkTextBroadcastAction,
  useSelectedArtworkTextSlice,
} from '@/hooks/artwork/editor/useSelectedArtworkTextSlice';
import { aggregate, isMixed, type MIXED } from '@/components/artwork/editor/panels/shared/mixed';
import { PanelPopover } from '@/components/editor/panels/PanelPopover';
import {
  findTextStyle,
  textStyleDescriptor,
  useTextStyleStore,
  type TextStyle,
} from '@/stores/artwork/textStyleStore';
import {
  type ArtworkTextLayer,
  isArtworkTextLayer,
} from '@makeit-pod/core/artwork/layers/text/schema';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import {
  isScaleTextBox,
  scaleTextModeBounds,
  textLayerMinFontSize,
  withScaleTextMaxSize,
  withScaleTextMinSize,
} from '@makeit-pod/core/artwork/layers/text/textLayoutMode';

export type StyleSectionVariant = 'full' | 'font-only' | 'typography';
export type StyleSectionDirectionMode = 'both' | 'horizontal-only' | 'none';

type LetterCase = 'uppercase' | 'lowercase';
type TextDirection = 'horizontal' | 'vertical';

function MoreSettingsPanel({
  onClose,
  letterCase,
  direction,
  onLetterCaseChange,
  onDirectionChange,
  directionMode = 'both',
}: {
  onClose: () => void;
  letterCase: LetterCase | null;
  direction: TextDirection | null;
  onLetterCaseChange: (value: LetterCase) => void;
  onDirectionChange: (value: TextDirection) => void;
  directionMode?: StyleSectionDirectionMode;
}): React.ReactElement {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (panelRef.current?.contains(target)) return;
      onClose();
    };

    window.addEventListener('pointerdown', handlePointerDown);
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, [onClose]);

  return (
    <div
      ref={panelRef}
      className='absolute left-0 right-0 top-full mt-1 z-10 rounded-2xl border border-(--border-neutral-light) bg-(--background-common-surface) shadow-lg p-4 flex flex-col gap-3'
    >
      <div className='flex items-center justify-between mb-2'>
        <span className='text-sm font-semibold text-(--content-neutral-strong)'>More setting</span>
        <IconButton
          size='24'
          icon={<X className='text-(--content-neutral-medium)' size={16} />}
          onPress={onClose}
          aria-label='Close'
          className='rounded-lg!'
        />
      </div>

      <div className='flex items-center justify-between'>
        <span className='text-sm text-(--content-neutral-strong)'>Letter Case</span>
        <div className='flex items-center gap-1'>
          <button
            type='button'
            onClick={() => onLetterCaseChange('uppercase')}
            className={`flex items-center justify-center w-12 h-10 rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
              letterCase === 'uppercase'
                ? 'bg-(--background-neutral-light) text-(--content-neutral-strong)'
                : 'text-(--content-neutral-medium) hover:bg-(--background-neutral-light)'
            }`}
            aria-label='Uppercase'
            aria-pressed={letterCase === 'uppercase'}
          >
            AB
          </button>
          <button
            type='button'
            onClick={() => onLetterCaseChange('lowercase')}
            className={`flex items-center justify-center w-12 h-10 rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
              letterCase === 'lowercase'
                ? 'bg-(--background-neutral-light) text-(--content-neutral-strong)'
                : 'text-(--content-neutral-medium) hover:bg-(--background-neutral-light)'
            }`}
            aria-label='Lowercase'
            aria-pressed={letterCase === 'lowercase'}
          >
            ab
          </button>
        </div>
      </div>

      {directionMode !== 'none' && (
        <div className='flex items-center justify-between'>
          <span className='text-sm text-(--content-neutral-strong)'>Direction</span>
          <div className='flex items-center gap-1'>
            <button
              type='button'
              onClick={() => onDirectionChange('horizontal')}
              className={`flex items-center justify-center w-12 h-10 rounded-xl cursor-pointer transition-colors ${
                direction === 'horizontal'
                  ? 'bg-(--background-neutral-light) text-(--content-neutral-strong)'
                  : 'text-(--content-neutral-medium) hover:bg-(--background-neutral-light)'
              }`}
              aria-label='Horizontal direction'
              aria-pressed={direction === 'horizontal'}
            >
              <HorizontalDirectionIcon />
            </button>
            {directionMode !== 'horizontal-only' && (
              <button
                type='button'
                onClick={() => onDirectionChange('vertical')}
                className={`flex items-center justify-center w-12 h-10 rounded-xl cursor-pointer transition-colors ${
                  direction === 'vertical'
                    ? 'bg-(--background-neutral-light) text-(--content-neutral-strong)'
                    : 'text-(--content-neutral-medium) hover:bg-(--background-neutral-light)'
                }`}
                aria-label='Vertical direction'
                aria-pressed={direction === 'vertical'}
              >
                <VerticalDirectionIcon />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** Resolve a text layer's layout id lazily — used by on-demand callbacks so the
 *  section never subscribes `layoutItems` (the per-edit churn source). */
function findLayoutIdForTextLayer(layerId: string): string | null {
  const { layoutItems } = useArtworkEditorStore.getState();
  for (const layout of layoutItems) {
    if ((layout.layers ?? []).some((l) => isArtworkTextLayer(l) && String(l.id) === layerId)) {
      return layout.id;
    }
  }
  return null;
}

/** Resolve the CURRENT full text layer by id — for on-demand callbacks that
 *  need the whole model (font-scale math), without subscribing `layoutItems`. */
function findFullTextLayerById(layerId: string): ArtworkTextLayer | null {
  const { layoutItems } = useArtworkEditorStore.getState();
  for (const layout of layoutItems) {
    for (const layer of layout.layers ?? []) {
      if (isArtworkTextLayer(layer) && String(layer.id) === layerId) return layer;
    }
  }
  return null;
}

export default function StyleSection({
  variant = 'full',
  directionMode = 'both',
}: {
  variant?: StyleSectionVariant;
  directionMode?: StyleSectionDirectionMode;
} = {}): React.ReactElement {
  const selectedTextLayer = useSelectedArtworkTextSlice((l) => ({
    id: l.id,
    width: l.width,
    height: l.height,
    font: l.font,
    layout: l.layout,
    content: l.content,
    warp: l.warp,
  }));
  const textLayers = useArtworkMultiTextLayers();
  const effectiveFontSizeTargets = useMemo(
    () =>
      textLayers.length > 1
        ? textLayers
        : selectedTextLayer
          ? [selectedTextLayer as unknown as ArtworkTextLayer]
          : [],
    [textLayers, selectedTextLayer],
  );
  const effectiveFontSizes = useScaleTextEffectiveFontSizes(effectiveFontSizeTargets);
  const activeLayoutId = useArtworkEditorStore((s) => s.activeLayoutId);
  const broadcastTextAction = useArtworkTextBroadcastAction();
  const rawUpdateTextFont = useArtworkEditorStore((state) => state.updateTextFont);
  const rawUpdateTextLayout = useArtworkEditorStore((state) => state.updateTextLayout);
  const rawUpdateTextContent = useArtworkEditorStore((state) => state.updateTextContent);
  const rawUpdateTextWarp = useArtworkEditorStore((state) => state.updateTextWarp);
  const updateTextFont = useCallback(
    (patch: Parameters<typeof rawUpdateTextFont>[2]) =>
      broadcastTextAction(rawUpdateTextFont, patch),
    [rawUpdateTextFont, broadcastTextAction],
  );
  const updateTextLayout = useCallback(
    (patch: Parameters<typeof rawUpdateTextLayout>[2]) =>
      broadcastTextAction(rawUpdateTextLayout, patch),
    [rawUpdateTextLayout, broadcastTextAction],
  );
  const updateTextContent = useCallback(
    (patch: Parameters<typeof rawUpdateTextContent>[2]) =>
      broadcastTextAction(rawUpdateTextContent, patch),
    [rawUpdateTextContent, broadcastTextAction],
  );
  const updateTextWarp = useCallback(
    (patch: Parameters<typeof rawUpdateTextWarp>[2]) =>
      broadcastTextAction(rawUpdateTextWarp, patch),
    [rawUpdateTextWarp, broadcastTextAction],
  );
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isStylePanelOpen, setIsStylePanelOpen] = useState(false);
  const [isAdvanceOpen, setIsAdvanceOpen] = useState(false);
  const advanceRef = useRef<HTMLButtonElement>(null);
  const [letterCase, setLetterCase] = useState<LetterCase | null>(null);
  const [direction, setDirection] = useState<TextDirection | null>(null);
  const styleIconRef = useRef<HTMLButtonElement>(null);

  const groups = useTextStyleStore((state) => state.groups);
  const allAppliedByLayer = useTextStyleStore((state) => state.appliedByLayer);
  const detachLayer = useTextStyleStore((state) => state.detachLayer);

  const layerId = selectedTextLayer?.id ?? null;

  const effectiveLayers = useMemo(
    () => (textLayers.length > 0 ? textLayers : selectedTextLayer ? [selectedTextLayer] : []),
    [textLayers, selectedTextLayer],
  );

  const appliedIds = effectiveLayers.map((l) => allAppliedByLayer[l.id]);
  const anyHasStyle = appliedIds.some((id) => id != null);
  const firstAppliedId = appliedIds.find((id) => id != null);
  const allSameStyle = anyHasStyle && appliedIds.every((id) => id === firstAppliedId);

  const appliedStyle = findTextStyle(groups, allSameStyle ? firstAppliedId : undefined);
  const showApplied = appliedStyle != null;
  const showMixed = anyHasStyle && !allSameStyle;
  const showStyleRow = showApplied || showMixed;

  const detachIfApplied = useCallback(() => {
    if (layerId) detachLayer(layerId);
  }, [layerId, detachLayer]);

  const detachAllApplied = useCallback(() => {
    effectiveLayers.forEach((l) => {
      if (allAppliedByLayer[l.id]) detachLayer(l.id);
    });
  }, [effectiveLayers, allAppliedByLayer, detachLayer]);

  const originalTextRef = useRef<string>('');

  const handleLetterCaseChange = (value: LetterCase) => {
    if (!selectedTextLayer || !updateTextContent) return;
    if (value === letterCase) {
      setLetterCase(null);
      updateTextContent({ text: originalTextRef.current });
    } else {
      if (letterCase === null) {
        originalTextRef.current = selectedTextLayer.content.text;
      }
      setLetterCase(value);
      const source = letterCase === null ? selectedTextLayer.content.text : originalTextRef.current;
      const transformed = value === 'uppercase' ? source.toUpperCase() : source.toLowerCase();
      updateTextContent({ text: transformed });
    }
  };

  const handleDirectionChange = (value: TextDirection) => {
    setDirection(value === direction ? null : value);
  };

  const handleScaleTextChange = async (enabled: boolean) => {
    const mode: ArtworkTextLayoutMode = enabled ? 'scale-text' : 'fit-width-box';

    for (const entry of effectiveLayers) {
      // Full model for the font math — lazy, no `layoutItems` subscription.
      const layer = findFullTextLayerById(entry.id) ?? (entry as unknown as ArtworkTextLayer);
      if (layer.layout.mode === mode) continue;
      const layoutId = findLayoutIdForTextLayer(layer.id) ?? activeLayoutId;
      if (!layoutId) continue;

      if (enabled) {
        rawUpdateTextLayout(layoutId, layer.id, { mode, ...scaleTextModeBounds(layer) });
        continue;
      }

      if (layer.layout.mode === 'scale-text') {
        // The size it shows at, never rounded up past the box: the text keeps its lines.
        const size = await getScaleTextOffFontSize(withTextAffixes(layer));
        if (size !== null) rawUpdateTextFont(layoutId, layer.id, { size });
      }
      rawUpdateTextLayout(layoutId, layer.id, { mode });
    }
  };

  const handleApplyStyle = useCallback(
    (style: TextStyle) => {
      updateTextFont({ family: style.family, weight: style.weight, size: style.size });
      updateTextLayout({
        mode: style.layoutMode,
        lineHeight: style.lineHeight,
        letterSpacing: style.letterSpacing,
        minSize: style.minSize,
        maxSize: style.maxSize,
      });
    },
    [updateTextFont, updateTextLayout],
  );

  const syncStyleToAllLayers = useCallback(
    (styleId: string, style: TextStyle) => {
      for (const [lId, usedStyleId] of Object.entries(allAppliedByLayer)) {
        if (usedStyleId !== styleId) continue;
        // Lazy read — this callback runs on demand, not per render, so the
        // section must not subscribe `layoutItems` (source of per-edit churn).
        const layout = useArtworkEditorStore
          .getState()
          .layoutItems.find((item) =>
            item.layers?.some((l) => isArtworkTextLayer(l) && l.id === lId),
          );
        if (!layout) continue;
        rawUpdateTextFont(layout.id, lId, {
          family: style.family,
          weight: style.weight,
          size: style.size,
        });
        rawUpdateTextLayout(layout.id, lId, {
          mode: style.layoutMode,
          lineHeight: style.lineHeight,
          letterSpacing: style.letterSpacing,
          minSize: style.minSize,
          maxSize: style.maxSize,
        });
      }
    },
    [allAppliedByLayer, rawUpdateTextFont, rawUpdateTextLayout],
  );

  const createDefaults = useCallback((): StyleDraft => {
    if (!selectedTextLayer) {
      return DEFAULT_DRAFT;
    }
    const { family, weight, size } = selectedTextLayer.font;
    const { mode, lineHeight, letterSpacing, align, minSize, maxSize } = selectedTextLayer.layout;
    return {
      name: '',
      family,
      weight,
      layoutMode: mode,
      size,
      lineHeight,
      letterSpacing,
      align,
      minSize,
      maxSize,
    };
  }, [selectedTextLayer]);

  if (!selectedTextLayer) {
    return <PanelSection title='Style' />;
  }

  const multi = textLayers.length > 1;
  const layoutMode = multi
    ? aggregate(textLayers, (l) => l.layout.mode)
    : selectedTextLayer.layout.mode;
  const align = multi
    ? aggregate(textLayers, (l) => l.layout.align)
    : selectedTextLayer.layout.align;
  const verticalAlign = multi
    ? aggregate(textLayers, (l) => l.layout.verticalAlign)
    : selectedTextLayer.layout.verticalAlign;
  const fontFamily = multi
    ? aggregate(textLayers, (l) => l.font.family)
    : selectedTextLayer.font.family;
  const fontWeight = multi
    ? aggregate(textLayers, (l) => l.font.weight)
    : selectedTextLayer.font.weight;
  const displayFontSize = (
    layer: Pick<ArtworkTextLayer, 'font' | 'layout'>,
    effective: number | null | undefined,
  ) =>
    layer.layout.mode === 'scale-text' && effective != null
      ? Math.round(effective)
      : layer.font.size;
  const fontSize = multi
    ? aggregate(
        textLayers.map((l, i) => displayFontSize(l, effectiveFontSizes[i])),
        (v) => v,
      )
    : displayFontSize(selectedTextLayer, effectiveFontSizes[0]);
  const lineHeight = multi
    ? aggregate(textLayers, (l) => l.layout.lineHeight)
    : selectedTextLayer.layout.lineHeight;
  const sizeDisabled = multi
    ? aggregate(textLayers, isScaleTextBox) === true
    : isScaleTextBox(selectedTextLayer);
  const letterSpacing = multi
    ? aggregate(textLayers, (l) => l.layout.letterSpacing)
    : selectedTextLayer.layout.letterSpacing;
  const minSize = multi
    ? aggregate(textLayers, (l) => l.layout.minSize)
    : selectedTextLayer.layout.minSize;
  const maxSize = multi
    ? aggregate(textLayers, (l) => l.layout.maxSize)
    : selectedTextLayer.layout.maxSize;
  const prefixValue = multi
    ? aggregate(textLayers, (l) => l.content.prefix ?? '')
    : (selectedTextLayer.content.prefix ?? '');
  const surfixValue = multi
    ? aggregate(textLayers, (l) => l.content.suffix ?? '')
    : (selectedTextLayer.content.suffix ?? '');
  const betweenCharactersValue = multi
    ? aggregate(textLayers, (l) => l.content.betweenCharacters ?? '')
    : (selectedTextLayer.content.betweenCharacters ?? '');
  const betweenWordsValue = multi
    ? aggregate(textLayers, (l) => l.content.betweenWords ?? '')
    : (selectedTextLayer.content.betweenWords ?? '');
  const isPlainText = multi
    ? textLayers.every((l) => l.warp.type === 'none')
    : selectedTextLayer.warp.type === 'none';
  const isSpecialText = multi
    ? textLayers.every((l) => l.warp.type !== 'none')
    : selectedTextLayer.warp.type !== 'none';
  const fontSizeMin = multi
    ? Math.max(...textLayers.map(textLayerMinFontSize))
    : textLayerMinFontSize(selectedTextLayer as unknown as ArtworkTextLayer);

  const scaleSelected = multi
    ? aggregate(textLayers, (l) => l.layout.mode === 'scale-text')
    : selectedTextLayer.layout.mode === 'scale-text';
  const isFull = variant === 'full';

  const isCircleWarp = selectedTextLayer?.warp.type === 'circle';
  const circlePayload = isCircleWarp
    ? (selectedTextLayer.warp.payload as ArtworkTextCircleWarpPayload)
    : null;

  const effectiveAlign: ArtworkTextAlign | typeof MIXED = isCircleWarp
    ? ((circlePayload?.arcAlign === 'start'
        ? 'end'
        : circlePayload?.arcAlign === 'end'
          ? 'start'
          : circlePayload?.arcAlign) ?? 'start')
    : align;

  const handleAlignChange = (value: ArtworkTextAlign) => {
    if (isCircleWarp && circlePayload) {
      const arcAlign: CircleWarpArcAlign =
        value === 'start' ? 'end' : value === 'end' ? 'start' : value;
      if (circlePayload.arcAlign === arcAlign) return;
      updateTextWarp({
        type: 'circle',
        payload: { ...circlePayload, arcAlign },
      });
      return;
    }
    updateTextLayout({ align: value });
  };

  const alignButtonClass = `${isCircleWarp ? 'flex-1' : ''} ${isFull ? 'h-full! rounded-none! border-r border-(--border-neutral-light) last:border-r-0 aria-pressed:bg-(--background-neutral-medium)!' : ''}`;

  const alignRow = (
    <div
      className={`relative flex items-center ${
        isFull
          ? 'h-9 min-w-0 flex-1 overflow-hidden rounded-xl border border-(--border-neutral-light)'
          : 'gap-1'
      }`}
    >
      <ModeButton
        ariaLabel={isCircleWarp ? 'Align text left on arc' : 'Text align left'}
        selected={effectiveAlign === 'start'}
        onClick={() => handleAlignChange('start')}
        className={alignButtonClass}
      >
        <TextAlignStart size={13} />
      </ModeButton>
      <ModeButton
        ariaLabel={isCircleWarp ? 'Center text on arc' : 'Text align center'}
        selected={effectiveAlign === 'center'}
        onClick={() => handleAlignChange('center')}
        className={alignButtonClass}
      >
        <TextAlignCenter size={13} />
      </ModeButton>
      <ModeButton
        ariaLabel={isCircleWarp ? 'Align text right on arc' : 'Text align right'}
        selected={effectiveAlign === 'end'}
        onClick={() => handleAlignChange('end')}
        className={alignButtonClass}
      >
        <TextAlignEnd size={13} />
      </ModeButton>
      {selectedTextLayer?.warp.type !== 'none' && (
        <ModeButton
          ariaLabel={isCircleWarp ? 'Justify text on arc' : 'Text align justify'}
          selected={effectiveAlign === 'justify'}
          onClick={() => handleAlignChange('justify')}
          className={alignButtonClass}
        >
          <TextAlignJustify size={13} />
        </ModeButton>
      )}
      {/* <ModeButton
        ariaLabel='More settings'
        selected={isMoreOpen}
        className={`max-w-9! ${isMoreOpen ? 'bg-white border border-(--border-primary-selected) rounded-xl!' : ''}`}
        onClick={() => setIsMoreOpen(!isMoreOpen)}
      >
        <Ellipsis />
      </ModeButton>

      {isMoreOpen ? (
        <MoreSettingsPanel
          onClose={() => setIsMoreOpen(false)}
          letterCase={letterCase}
          direction={direction}
          onLetterCaseChange={handleLetterCaseChange}
          onDirectionChange={handleDirectionChange}
          directionMode={directionMode}
        />
      ) : null} */}
    </div>
  );

  const moreSettingsRow = (
    <div className='relative flex items-center gap-1'>
      <ModeButton
        ariaLabel='More settings'
        selected={isMoreOpen}
        className={`max-w-9! ${isMoreOpen ? 'bg-white border border-(--border-primary-selected) rounded-xl!' : ''}`}
        onClick={() => setIsMoreOpen(!isMoreOpen)}
      >
        <Ellipsis />
      </ModeButton>

      {isMoreOpen ? (
        <MoreSettingsPanel
          onClose={() => setIsMoreOpen(false)}
          letterCase={letterCase}
          direction={direction}
          onLetterCaseChange={handleLetterCaseChange}
          onDirectionChange={handleDirectionChange}
          directionMode={directionMode}
        />
      ) : null}
    </div>
  );

  return (
    <PanelSection
      title={isFull ? 'Text style' : 'Style'}
      action={
        <div className='flex items-center gap-2'>
          {isFull ? (
            <TextSizeModeToggle
              scaleText={isMixed(scaleSelected) ? null : scaleSelected}
              onChange={(enabled) => void handleScaleTextChange(enabled)}
            />
          ) : null}
        </div>
      }
    >
      {showStyleRow ? (
        <div className='flex flex-col gap-1'>
          <div className='group flex items-center'>
            <button
              ref={styleIconRef}
              type='button'
              onClick={() => setIsStylePanelOpen(true)}
              className={`flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-xl border px-2 py-2 outline-none transition-colors ${
                isStylePanelOpen
                  ? 'border-(--border-primary-light-selected)'
                  : 'border-(--border-neutral-light) hover:border-(--border-primary-light-hover)'
              }`}
            >
              <Type size={14} className='shrink-0 text-(--content-neutral-strong)' />
              <span className='t12-regular min-w-0 shrink truncate text-(--content-neutral-strong)'>
                {showMixed ? 'Mixed' : appliedStyle?.name}
              </span>
              {appliedStyle && !showMixed && (
                <>
                  <div className='size-1 shrink-0 rounded-full bg-(--content-neutral-light)' />
                  <span className='t12-regular shrink-0 text-(--content-neutral-light)'>
                    {textStyleDescriptor(appliedStyle)}
                  </span>
                </>
              )}
            </button>
            <div className='w-0! overflow-hidden opacity-0 transition-[width,opacity] ease-out group-hover:ml-2 group-hover:w-6! group-hover:opacity-100'>
              <Tooltip content='Detach style'>
                <IconButton
                  size='24'
                  icon={<Unlink className='text-(--content-neutral-medium)' size={14} />}
                  onPress={showMixed ? detachAllApplied : detachIfApplied}
                  aria-label='Detach style'
                  className='rounded-lg!'
                />
              </Tooltip>
            </div>
          </div>

          {variant !== 'font-only' ? alignRow : moreSettingsRow}
        </div>
      ) : (
        <div className='flex flex-col gap-2'>
          {variant === 'font-only' ? (
            <TypographyControls
              className='flex flex-col gap-1'
              variant='font-only'
              family={selectedTextLayer.font.family}
              familyMixed={isMixed(fontFamily)}
              weight={selectedTextLayer.font.weight}
              weightMixed={isMixed(fontWeight)}
              onFamilyChange={(patch) => updateTextFont(patch)}
              onWeightChange={(weight) => updateTextFont({ weight })}
            />
          ) : variant === 'typography' ? (
            <TypographyControls
              className='flex flex-col gap-1'
              variant='typography'
              sizeDisabled={sizeDisabled}
              sizeMin={fontSizeMin}
              family={selectedTextLayer.font.family}
              familyMixed={isMixed(fontFamily)}
              weight={selectedTextLayer.font.weight}
              weightMixed={isMixed(fontWeight)}
              size={fontSize}
              lineHeight={lineHeight}
              letterSpacing={letterSpacing}
              onFamilyChange={(patch) => updateTextFont(patch)}
              onWeightChange={(weight) => updateTextFont({ weight })}
              onSizeChange={(size) => updateTextFont({ size })}
              onLineHeightChange={(value) => updateTextLayout({ lineHeight: value })}
              onLetterSpacingChange={(value) => updateTextLayout({ letterSpacing: value })}
            />
          ) : (
            <TypographyControls
              className='flex flex-col gap-2'
              variant='font-only'
              largeFont
              family={selectedTextLayer.font.family}
              familyMixed={isMixed(fontFamily)}
              weight={selectedTextLayer.font.weight}
              weightMixed={isMixed(fontWeight)}
              onFamilyChange={(patch) => updateTextFont(patch)}
              onWeightChange={(weight) => updateTextFont({ weight })}
            />
          )}

          {isFull ? (
            <>
              <div className='flex items-center gap-2'>
                <FontSizeStepper
                  value={fontSize}
                  auto={sizeDisabled}
                  min={fontSizeMin}
                  onChange={(size) => updateTextFont({ size })}
                />
                {alignRow}
              </div>
              <Button
                ref={advanceRef}
                type='button'
                onPress={() => setIsAdvanceOpen((prev) => !prev)}
                className='t12-medium mt-2 h-9 w-full cursor-pointer rounded-xl bg-(--background-neutral-light) text-(--content-neutral-strong) outline-none transition-colors hover:bg-(--background-neutral-light-hover)'
              >
                Advance setting
              </Button>
            </>
          ) : variant !== 'font-only' ? (
            alignRow
          ) : (
            moreSettingsRow
          )}
        </div>
      )}

      {isFull ? (
        <AdvanceSettingsPopover
          isOpen={isAdvanceOpen}
          triggerRef={advanceRef}
          onClose={() => setIsAdvanceOpen(false)}
          lineHeight={lineHeight}
          autoLineHeight={getAutoLineHeightPercent(
            selectedTextLayer.font.family,
            selectedTextLayer.font.weight,
          )}
          letterSpacing={letterSpacing}
          verticalAlign={circlePayload ? circlePayload.verticalAlign : verticalAlign}
          showLineSpacing={isPlainText}
          showAffixes={isPlainText || isSpecialText}
          showSeparators={isSpecialText}
          betweenCharacters={betweenCharactersValue}
          betweenWords={betweenWordsValue}
          onBetweenCharactersChange={(betweenCharacters) =>
            updateTextContent({ betweenCharacters })
          }
          onBetweenWordsChange={(betweenWords) => updateTextContent({ betweenWords })}
          prefix={prefixValue}
          suffix={surfixValue}
          scaleText={layoutMode === 'scale-text'}
          minSize={minSize}
          maxSize={maxSize}
          onLineHeightChange={(value) => updateTextLayout({ lineHeight: value })}
          onLetterSpacingChange={(value) => updateTextLayout({ letterSpacing: value })}
          onVerticalAlignChange={(value) =>
            circlePayload
              ? updateTextWarp({
                  type: 'circle',
                  payload: { ...circlePayload, verticalAlign: value },
                })
              : updateTextLayout({ verticalAlign: value })
          }
          onPrefixChange={(prefix) =>
            updateTextContent({
              prefix,
              prefixSuffixEnabled: prefix !== '' || surfixValue !== '',
            })
          }
          onSuffixChange={(suffix) =>
            updateTextContent({
              suffix,
              prefixSuffixEnabled: suffix !== '' || prefixValue !== '',
            })
          }
          onMinSizeChange={(value) =>
            updateTextLayout(withScaleTextMinSize(selectedTextLayer.layout, value))
          }
          onMaxSizeChange={(value) =>
            updateTextLayout(withScaleTextMaxSize(selectedTextLayer.layout, value))
          }
        />
      ) : null}

      <PanelPopover
        isOpen={isStylePanelOpen}
        triggerRef={styleIconRef}
        onClose={() => setIsStylePanelOpen(false)}
      >
        <TextStylePanel
          layerId={layerId}
          createDefaults={createDefaults}
          onApplyStyle={handleApplyStyle}
          onStyleEdited={syncStyleToAllLayers}
          onClose={() => setIsStylePanelOpen(false)}
        />
      </PanelPopover>
    </PanelSection>
  );
}
