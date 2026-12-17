import { ChevronDown } from 'lucide-react';
import type React from 'react';
import { useCallback, useRef, useState } from 'react';
import SliderStepperField from './SliderStepperField';
import { PanelSection, SectionToggleButton } from '@/components/artwork/editor/panels/shared';
import {
  PatternThumbnail,
  patternChoiceLabel,
} from '@/components/artwork/editor/panels/text/patternPicker/PatternTile';
import TextPatternPickerPanel from '@/components/artwork/editor/panels/text/patternPicker/TextPatternPickerPanel';
import {
  imagePatternChoice,
  PRESET_PATTERN_STYLES,
  patternChoiceKey,
  presetPatternChoice,
  type PatternChoice,
} from '@/lib/artwork/patternChoice';
import {
  useArtworkTextActionTargets,
  useArtworkTextBroadcastAction,
  useSelectedArtworkTextSlice,
} from '@/hooks/artwork/editor/useSelectedArtworkTextSlice';
import { useArtworkEditorStore } from '@/stores/artworkEditorStore';
import { useFrameBatchedTextEffectUpdate } from '@/hooks/artwork/editor/useFrameBatchedTextEffectUpdate';

const PATTERN_SCALE_MIN = 1;
const PATTERN_SCALE_MAX = 500;

function currentPatternChoice(pattern: {
  style: string;
  imageSrc: string | null;
  imageName: string | null;
  imageAssetId?: number | null;
}): PatternChoice | null {
  if (pattern.style === 'custom') {
    return pattern.imageSrc
      ? imagePatternChoice(pattern.imageSrc, pattern.imageName ?? '', pattern.imageAssetId ?? null)
      : null;
  }
  if (pattern.style === 'none') return null;
  return presetPatternChoice(pattern.style as Exclude<PatternChoice['style'], 'custom'>);
}

export default function PatternSection(): React.ReactElement {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const selectedTextLayer = useSelectedArtworkTextSlice((l) => ({ id: l.id, pattern: l.pattern }));
  const { ids: targetIds, warpTypesKey } = useArtworkTextActionTargets();
  const rawUpdateTextPattern = useArtworkEditorStore((s) => s.updateTextPattern);
  const broadcastTextAction = useArtworkTextBroadcastAction();
  const updateTextPattern = useCallback(
    (patch: Parameters<typeof rawUpdateTextPattern>[2]) =>
      broadcastTextAction(rawUpdateTextPattern, patch),
    [rawUpdateTextPattern, broadcastTextAction],
  );
  const isNormalText = warpTypesKey !== '' && warpTypesKey.split(',').every((t) => t === 'none');
  const { updateLive: updateLivePattern, flush: flushLivePatternUpdate } =
    useFrameBatchedTextEffectUpdate({
      enabled: isNormalText,
      layerIds: targetIds,
      kind: 'pattern',
      onUpdate: updateTextPattern,
    });

  if (!selectedTextLayer) {
    return <PanelSection title='Pattern' />;
  }

  const { pattern } = selectedTextLayer;
  const isExpanded = pattern.enabled;
  const selected = currentPatternChoice(pattern);

  return (
    <PanelSection
      title='Pattern'
      expanded={isExpanded}
      action={
        <SectionToggleButton
          expanded={isExpanded}
          label='Toggle pattern section'
          onClick={() =>
            updateTextPattern(
              isExpanded
                ? { enabled: false }
                : { enabled: true, style: PRESET_PATTERN_STYLES[0], scale: 100 },
            )
          }
        />
      }
    >
      {isExpanded ? (
        <div className='flex flex-col gap-4'>
          <button
            ref={triggerRef}
            type='button'
            aria-haspopup='dialog'
            aria-expanded={isPickerOpen}
            onClick={() => setIsPickerOpen(true)}
            className={`flex h-9 w-full cursor-pointer items-center gap-2 rounded-xl border px-3 outline-none transition-colors ${
              isPickerOpen
                ? 'border-(--border-primary-light-selected)'
                : 'border-(--border-neutral-light) hover:border-(--border-primary-light-hover)'
            }`}
          >
            {selected ? (
              <span className='relative size-5 shrink-0 overflow-hidden rounded-md border border-(--border-neutral-light)'>
                <PatternThumbnail choice={selected} sizes='20px' />
              </span>
            ) : null}
            <span
              className={`t12-regular min-w-0 flex-1 truncate text-left ${
                selected ? 'text-(--content-neutral-strong)' : 'text-(--content-neutral-medium)'
              }`}
            >
              {selected ? patternChoiceLabel(selected) : 'Select pattern'}
            </span>
            <ChevronDown size={16} className='ml-1 shrink-0 text-(--content-neutral-medium)' />
          </button>
          <SliderStepperField
            label='Scale'
            value={pattern.scale}
            min={PATTERN_SCALE_MIN}
            max={PATTERN_SCALE_MAX}
            auto={!selected}
            onLiveChange={(scale) => updateLivePattern({ scale })}
            onLiveChangeEnd={flushLivePatternUpdate}
            onChange={(scale) => updateTextPattern({ scale })}
          />
        </div>
      ) : null}
      {isExpanded && isPickerOpen ? (
        <TextPatternPickerPanel
          isOpen
          triggerRef={triggerRef}
          onClose={() => setIsPickerOpen(false)}
          selectedKey={selected ? patternChoiceKey(selected) : null}
          onSelect={(choice) =>
            updateTextPattern(choice.style === 'custom' ? choice : { style: choice.style })
          }
        />
      ) : null}
    </PanelSection>
  );
}
