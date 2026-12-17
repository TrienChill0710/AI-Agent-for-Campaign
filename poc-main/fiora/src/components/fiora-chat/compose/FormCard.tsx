'use client';

import { Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { InputField, ChoiceField, ToggleField } from '../parts/FieldRow';
import { ListOption } from '../parts/ListOption';
import { NameRow } from '../parts/NameRow';
import { NameSuggestions } from '../parts/NameSuggestions';
import { OptionsCard, SlotLabel } from '../parts/OptionsCard';
import { ReferencePreview } from '../parts/ReferencePreview';
import { SourceOption, SourceUpload } from '../parts/SourceOption';
import { TextBlock, TextBlockCarousel } from '../parts/TextBlock';
import { useCanvasPreview, useFioraCanvas } from './canvasContext';
import styles from './FormCard.module.css';
import {
  type AgentForm,
  type CustomStyle,
  customName,
  type FormTextBlock,
  LETTER_CASES,
  SEPARATORS,
} from './forms';
import { presetName, wordsFor } from './naming';

export interface FormCardProps {
  question: string;
  form: AgentForm;
  disabled?: boolean;
  /** The primary (or a closing secondary) button: counts as the user's next message. */
  onSubmit: (action: string, label: string) => void;
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

/** Draws a form: a Question card whose Options slot holds the form's controls. */
export function FormCard({ question, form, disabled, onSubmit }: FormCardProps) {
  switch (form.kind) {
    case 'source':
      return <SourceForm question={question} form={form} disabled={disabled} onSubmit={onSubmit} />;
    case 'pickText':
      return (
        <PickTextForm question={question} form={form} disabled={disabled} onSubmit={onSubmit} />
      );
    case 'reviewText':
      return (
        <ReviewTextForm question={question} form={form} disabled={disabled} onSubmit={onSubmit} />
      );
    case 'renameScope':
      return <ScopeForm question={question} form={form} disabled={disabled} onSubmit={onSubmit} />;
    case 'namingStyle':
      return <StyleForm question={question} form={form} disabled={disabled} onSubmit={onSubmit} />;
    case 'names':
      return <NamesForm question={question} form={form} disabled={disabled} onSubmit={onSubmit} />;
    case 'inlineRename':
      return <InlineRename form={form} />;
  }
}

type Props<K extends AgentForm['kind']> = Omit<FormCardProps, 'form'> & {
  form: Extract<AgentForm, { kind: K }>;
};

function SourceForm({ question, form, disabled, onSubmit }: Props<'source'>) {
  const { asset } = useFioraCanvas();
  const [picked, setPicked] = useState<string>();
  const [hovered, setHovered] = useState<string>();
  useCanvasPreview({ kind: 'source', hovered, picked }, !disabled);
  return (
    <OptionsCard
      question={question}
      disabled={disabled}
      primary={{
        label: 'Use this artwork',
        disabled: !picked,
        onPress: () => picked && onSubmit('use', `Use ${picked}`),
      }}
    >
      {form.sources.map((source) => (
        <div
          key={source.name}
          onPointerEnter={() => setHovered(source.name)}
          onPointerLeave={() => setHovered(undefined)}
        >
          <SourceOption
            group={`source-${question}`}
            name={source.name}
            meta={source.meta}
            thumbUrl={source.thumb && asset(source.thumb)}
            disabled={source.disabled}
            selected={picked === source.name}
            onSelect={() => setPicked(source.name)}
          />
        </div>
      ))}
      {form.upload && <SourceUpload onFiles={(files) => setPicked(files[0]?.name)} />}
    </OptionsCard>
  );
}

function PickTextForm({ question, form, disabled, onSubmit }: Props<'pickText'>) {
  const { asset } = useFioraCanvas();
  const all = form.blocks.length;
  const [picked, setPicked] = useState<number | 'all' | undefined>(
    form.initialAll ? 'all' : undefined,
  );
  const [hovered, setHovered] = useState<number | 'all'>();
  const shown = hovered ?? picked;
  useCanvasPreview(
    {
      kind: 'regions',
      image: form.image,
      regions: form.blocks.map((block) => block.region),
      active: shown,
      picked,
    },
    !disabled,
  );
  return (
    <OptionsCard
      question={question}
      disabled={disabled}
      primary={
        picked === 'all'
          ? {
              label: `Generate ${plural(all, 'text layer')}`,
              onPress: () => onSubmit('all', `Generate ${plural(all, 'text layer')}`),
            }
          : {
              label: 'Apply to selected textbox',
              disabled: picked === undefined,
              onPress: () =>
                picked !== undefined && onSubmit('apply', `Use "${form.blocks[picked].text}"`),
            }
      }
    >
      <ReferencePreview
        src={asset(form.image)}
        regions={form.blocks.map((block) => block.region)}
        mode={shown === 'all' ? 'all' : shown === undefined ? 'none' : 'one'}
        active={typeof shown === 'number' ? shown : 0}
      />
      <div className={styles.list}>
        {form.blocks.map((block, index) => (
          <div
            key={block.text}
            onPointerEnter={() => setHovered(index)}
            onPointerLeave={() => setHovered(undefined)}
          >
            <ListOption
              kind='radio'
              name={`pick-${question}`}
              label={block.text}
              meta={`Text ${index + 1}`}
              checked={picked === index}
              onChange={() => setPicked(index)}
            />
          </div>
        ))}
        <div onPointerEnter={() => setHovered('all')} onPointerLeave={() => setHovered(undefined)}>
          <ListOption
            kind='radio'
            name={`pick-${question}`}
            label={`All text (${all})`}
            meta='Separate layers'
            checked={picked === 'all'}
            onChange={() => setPicked('all')}
          />
        </div>
      </div>
    </OptionsCard>
  );
}

function ReviewTextForm({ question, form, disabled, onSubmit }: Props<'reviewText'>) {
  const { asset } = useFioraCanvas();
  const [blocks, setBlocks] = useState<FormTextBlock[]>(form.blocks);
  const [hovered, setHovered] = useState<number>();
  const count = blocks.filter((block) => block.selected).length;
  useCanvasPreview({ kind: 'textBlocks', image: form.image, blocks, active: hovered }, !disabled);
  const label = `Generate ${plural(count, 'text layer')}`;
  const update = (index: number, change: Partial<FormTextBlock>) =>
    setBlocks((list) => list.map((block, i) => (i === index ? { ...block, ...change } : block)));
  return (
    <OptionsCard
      question={question}
      disabled={disabled}
      primary={{ label, disabled: count === 0, onPress: () => onSubmit('generate', label) }}
    >
      <ReferencePreview
        src={asset(form.image)}
        regions={blocks.map((block) => block.region)}
        mode={hovered === undefined ? 'all' : 'one'}
        active={hovered}
      />
      <TextBlockCarousel label='Text blocks'>
        {blocks.map((block, index) => (
          <TextBlock
            key={block.title}
            control='checkbox'
            title={block.title}
            meta={block.meta}
            badge={block.badge}
            selected={block.selected}
            onSelectedChange={(selected) => update(index, { selected })}
            value={block}
            onChange={(value) => update(index, value)}
            fonts={form.fonts}
            onActive={(active) => setHovered(active ? index : undefined)}
          />
        ))}
      </TextBlockCarousel>
    </OptionsCard>
  );
}

function ScopeForm({ question, form, disabled, onSubmit }: Props<'renameScope'>) {
  const { selectedLayers } = useFioraCanvas();
  const [scope, setScope] = useState<'selection' | 'layout'>('selection');
  const [hoverAll, setHoverAll] = useState(false);
  const count = scope === 'selection' ? selectedLayers : form.layoutLayers;
  useCanvasPreview({ kind: 'scope', scope, hoverAll }, !disabled);
  // Ticking layers in the panel picks "Layers I select" by itself.
  const before = useRef(selectedLayers);
  useEffect(() => {
    if (selectedLayers > before.current) setScope('selection');
    before.current = selectedLayers;
  }, [selectedLayers]);
  const label = count > 0 ? `Rename ${plural(count, 'layer')}` : 'Rename layers';
  return (
    <OptionsCard
      question={question}
      disabled={disabled}
      primary={{ label, disabled: count === 0, onPress: () => onSubmit('rename', label) }}
    >
      <div className={styles.list}>
        <ListOption
          kind='radio'
          name={`scope-${question}`}
          label='Layers I select in the panel'
          meta={`${selectedLayers} selected`}
          checked={scope === 'selection'}
          onChange={() => setScope('selection')}
        />
        <div onPointerEnter={() => setHoverAll(true)} onPointerLeave={() => setHoverAll(false)}>
          <ListOption
            kind='radio'
            name={`scope-${question}`}
            label={`All layers in ${form.layoutName}`}
            meta={plural(form.layoutLayers, 'layer')}
            checked={scope === 'layout'}
            onChange={() => setScope('layout')}
          />
        </div>
      </div>
    </OptionsCard>
  );
}

function StyleForm({ question, form, disabled, onSubmit }: Props<'namingStyle'>) {
  const [custom, setCustom] = useState(!!form.startCustom);
  const [preset, setPreset] = useState<string>();
  const [style, setStyle] = useState<CustomStyle>(form.custom);
  const [hoveredPreset, setHoveredPreset] = useState<string>();
  const { isLinked, point } = useFioraCanvas();
  const label = `Apply ${plural(form.count, 'name')}`;
  // Ghost names in the Layer panel follow the preset (or the custom setup) as it changes.
  const shownPreset = form.presets.find((item) => item.label === (hoveredPreset ?? preset));
  const ghosts = custom
    ? form.targets.map((name, index) => customName(style, wordsFor(name), index))
    : shownPreset
      ? form.targets.map((name, index) => presetName(name, shownPreset.preset, index))
      : undefined;
  useCanvasPreview(
    {
      kind: 'names',
      glow: true,
      names: ghosts
        ? form.targets.map((oldName, index) => ({ oldName, newName: ghosts[index] }))
        : form.targets.map((oldName) => ({ oldName, newName: '' })),
    },
    !disabled,
  );
  if (custom)
    return (
      <OptionsCard
        question='Set up your naming style'
        disabled={disabled}
        secondary={{ label: 'Back', onPress: () => setCustom(false) }}
        primary={{ label, onPress: () => onSubmit('apply-custom', label) }}
      >
        <InputField
          label='Prefix'
          value={style.prefix}
          onChange={(prefix) => setStyle({ ...style, prefix })}
        />
        <div className={styles.pair}>
          <ChoiceField
            className={styles.grow}
            label='Separator'
            value={style.separator}
            options={SEPARATORS}
            onChange={(separator) => setStyle({ ...style, separator })}
          />
          <ChoiceField
            className={styles.grow}
            label='Letter case'
            value={style.letterCase}
            options={LETTER_CASES}
            onChange={(letterCase) => setStyle({ ...style, letterCase })}
          />
        </div>
        <InputField
          label='Suffix'
          value={style.suffix}
          onChange={(suffix) => setStyle({ ...style, suffix })}
        />
        <ToggleField
          label='Sequential numbering'
          checked={style.numbering}
          onChange={(numbering) => setStyle({ ...style, numbering })}
        />
        <SlotLabel>Preview</SlotLabel>
        <div>
          {form.samples.map((sample, index) => (
            <NameRow
              key={sample.oldName}
              oldName={sample.oldName}
              newName={customName(
                style,
                sample.words,
                form.targets.indexOf(sample.oldName) === -1
                  ? index
                  : form.targets.indexOf(sample.oldName),
              )}
              highlighted={isLinked?.(sample.oldName)}
              onHover={(hovered) => point?.(hovered ? sample.oldName : null)}
            />
          ))}
        </div>
      </OptionsCard>
    );
  return (
    <OptionsCard
      question={question}
      disabled={disabled}
      primary={{
        label: preset === 'Custom' ? 'Next' : label,
        disabled: !preset,
        onPress: () => (preset === 'Custom' ? setCustom(true) : onSubmit('apply', label)),
      }}
    >
      <div className={styles.list}>
        {[...form.presets, { label: 'Custom', example: 'Prefix, case, numbering' }].map((item) => (
          <div
            key={item.label}
            onPointerEnter={() => setHoveredPreset(item.label)}
            onPointerLeave={() => setHoveredPreset(undefined)}
          >
            <ListOption
              kind='radio'
              name={`style-${question}`}
              label={item.label}
              meta={item.example}
              checked={preset === item.label}
              onChange={() => {
                setPreset(item.label);
                if (item.label === 'Custom') setCustom(true);
              }}
            />
          </div>
        ))}
      </div>
    </OptionsCard>
  );
}

function NamesForm({ question, form, disabled, onSubmit }: Props<'names'>) {
  const [round, setRound] = useState(0);
  const [names, setNames] = useState(form.rows.map((row) => row.newName));
  const [loading, setLoading] = useState(false);
  const { isLinked, point } = useFioraCanvas();
  const label = `Apply ${plural(names.length, 'name')}`;
  // A name that repeats an earlier one gets a Duplicate warning (it never blocks Apply).
  const isDuplicate = (index: number) =>
    names.slice(0, index).some((name) => name.trim() === names[index].trim());
  const regenerate = form.alternatives?.length
    ? () => {
        // Rows (and the panel's ghost names) show skeletons, then the new set.
        const next = (round + 1) % (form.alternatives?.length ?? 1);
        setLoading(true);
        window.setTimeout(() => {
          setRound(next);
          setNames(form.alternatives?.[next] ?? names);
          setLoading(false);
        }, 700);
      }
    : undefined;
  useCanvasPreview(
    {
      kind: 'names',
      loading,
      names: form.rows.map((row, index) => ({
        oldName: row.oldName,
        newName: names[index],
        duplicate: isDuplicate(index),
      })),
    },
    !disabled,
  );
  return (
    <OptionsCard
      question={question}
      disabled={disabled}
      secondary={
        regenerate
          ? { label: 'Regenerate', onPress: regenerate }
          : form.secondary && {
              label: form.secondary.label,
              onPress: () =>
                form.secondary && onSubmit(form.secondary.action, form.secondary.label),
            }
      }
      primary={{ label, onPress: () => onSubmit('apply', label) }}
    >
      <div>
        {form.rows.map((row, index) => (
          <NameRow
            key={row.oldName}
            oldName={row.oldName}
            newName={names[index]}
            duplicate={isDuplicate(index)}
            loading={loading}
            highlighted={isLinked?.(row.oldName)}
            onHover={(hovered) => point?.(hovered ? row.oldName : null)}
            onChange={(name) =>
              setNames((list) => list.map((item, i) => (i === index ? name : item)))
            }
          />
        ))}
      </div>
    </OptionsCard>
  );
}

function InlineRename({ form }: { form: Extract<AgentForm, { kind: 'inlineRename' }> }) {
  const [saved, setSaved] = useState(form.name);
  const [draft, setDraft] = useState(form.name);
  const [open, setOpen] = useState(false);
  const [names, setNames] = useState(form.suggestions);
  return (
    <div className={styles.inline}>
      <p className={styles.inlineNote}>Layer panel · double-click a name, then the AI icon</p>
      <div className={styles.inlineRow}>
        <input
          className={styles.inlineInput}
          aria-label='Layer name'
          value={draft}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              setSaved(draft);
              setOpen(false);
            }
            if (event.key === 'Escape') {
              setDraft(saved);
              setOpen(false);
            }
          }}
        />
        <button
          type='button'
          className={styles.inlineAi}
          aria-label='Suggest names'
          aria-expanded={open}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setOpen((value) => !value)}
        >
          <Sparkles size={14} />
        </button>
      </div>
      {open && (
        <NameSuggestions
          names={names}
          onPick={(name) => {
            setDraft(name);
            setOpen(false);
          }}
          onGenerateMore={() => setNames(names === form.more ? form.suggestions : form.more)}
        />
      )}
      <p className={styles.inlineNote}>Saved name: {saved}</p>
    </div>
  );
}
