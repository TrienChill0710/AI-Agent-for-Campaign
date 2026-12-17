import { ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { StreamedText } from '../components/fiora-chat/chat/StreamedText';
import { ActionRow } from '../components/fiora-chat/parts/ActionRow';
import { Completion } from '../components/fiora-chat/parts/Completion';
import { FioraButton } from '../components/fiora-chat/parts/FioraButton';
import { batchOptions, otherStyles, type SettingReply } from './GenderScenarios';
import type { CampaignOption, SwatchOption, SwatchStyle, OptionId } from './options';

export function SwatchDropdown({ option, value, onChange, disabled, initiallyOpen }: {
  option: SwatchOption; value: string; onChange: (value: string) => void; disabled?: boolean; initiallyOpen?: boolean;
}) {
  const [open, setOpen] = useState(Boolean(initiallyOpen));
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const selected = option.swatches.find((item) => item.value === value);
  const pictures = option.style === 'Dropdown swatch';
  return (
    <div className="gender-dropdown" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }} onKeyDown={(event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
        trigger.current?.focus();
      }
    }}>
      <button ref={trigger} type="button" className="gender-dropdown-trigger" aria-label={option.label}
        aria-expanded={open && !disabled} aria-controls={id} disabled={disabled}
        onClick={() => setOpen((current) => !current)}>
        {pictures && selected && <img src={selected.image} alt="" />}
        <span>{selected?.value ?? option.label}</span><ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && !disabled && <div id={id} className="gender-dropdown-menu" role="group" aria-label="Available values">
        {option.swatches.map((item) => (
          <button key={item.value} type="button" aria-pressed={value === item.value}
            onClick={() => {
              onChange(item.value);
              setOpen(false);
              trigger.current?.focus();
            }}>
            {pictures && <img src={item.image} alt="" />}{item.value}
          </button>
        ))}
      </div>}
    </div>
  );
}

export function StyleComparison({ option, active, onChoose }: {
  option: SwatchOption; active: boolean; onChoose: (style: SwatchStyle) => void;
}) {
  const [choice, setChoice] = useState<SwatchStyle>();
  const group = useId();
  return (
    <div className="gender-reply">
      <StreamedText text={option.id === 'baby-gender' ? 'Of course! Here are 3 other ways to show boy and girl:' : `Of course! Here are 3 other ways to show ${option.label.toLowerCase()}:`} />
      <div className="style-choices" role="group" aria-label="Other styles">
        {otherStyles.map(({ name, detail }) => (
          <label key={name} className="style-choice">
            <span className="style-choice-copy"><strong>{name}</strong><small>{detail}</small></span>
            <input type="radio" name={group} checked={choice === name}
              disabled={!active} onChange={() => setChoice(name)} />
            <span className="style-example" aria-hidden="true">
              {name !== 'Text swatch' && <span className="style-demo-trigger">{option.label}<ChevronDown size={12} /></span>}
              <span className={name === 'Text swatch' ? 'style-demo-pills' : 'style-demo-list'}>
                {option.swatches.map(({ value, image }) => <span key={value}>
                  {name === 'Dropdown swatch' && <img src={image} alt="" />}{value}
                </span>)}
              </span>
            </span>
          </label>
        ))}
      </div>
      <ActionRow>
        <FioraButton emphasis="primary" isDisabled={!active || !choice} onPress={() => choice && onChoose(choice)}>Use this style</FioraButton>
        <FioraButton emphasis="ghost" isDisabled={!active} onPress={() => onChoose('Image swatch')}>Keep image swatch</FioraButton>
      </ActionRow>
    </div>
  );
}

export function GenderSettingsBlock({ reply, active, onSave, onCancel, onPreview, replaced }: {
  reply: SettingReply;
  replaced?: boolean;
  active: boolean;
  onSave: (option: CampaignOption) => void;
  onCancel: () => void;
  onPreview: () => void;
}) {
  const [picked, setPicked] = useState<number>();
  const [status, setStatus] = useState<'review' | 'saved' | 'canceled'>('review');
  const editing = active && status === 'review' && !replaced;
  const swatches = reply.option.kind === 'swatch' ? reply.option.swatches : [];
  return (
    <div className="gender-reply">
      <StreamedText text={reply.intro} />
      {reply.warning && status === 'review' && <div className="campaign-warning" role="note">
        <strong>{reply.warning.title}</strong><p>{reply.warning.body}</p>
      </div>}
      {reply.pickDefault && <div className="gender-swatches" role="group" aria-label="Default value">
        {swatches.map(({ value, image }, index) => (
          <button key={value} type="button" className="gender-swatch" aria-label={value}
            aria-pressed={picked === index} disabled={!editing} onClick={() => setPicked(index)}>
            <img src={image} alt="" />
          </button>
        ))}
      </div>}
      <div className="gender-changes">
        {reply.changes.map(({ label, from, to, detail }) => (
          <div className="gender-card gender-change" key={label}>
            <div className="gender-card-heading"><small>{label}</small>
              {(replaced || status !== 'review') && <small role="status">{replaced ? 'Replaced' : status === 'saved' ? 'Saved' : 'Canceled'}</small>}
            </div>
            <p><span>{from}</span><ChevronDown size={14} aria-hidden="true" /><strong>{to}</strong></p>
            {detail && <small>{detail}</small>}
          </div>
        ))}
      </div>
      {status === 'review' && !replaced && <ActionRow>
        <FioraButton emphasis="primary" isDisabled={!editing || (reply.pickDefault && picked === undefined)}
          onPress={() => {
            onSave(picked === undefined || reply.option.kind !== 'swatch' ? reply.option : { ...reply.option, defaultIndex: picked });
            setStatus('saved');
          }}>{reply.action}</FioraButton>
        <FioraButton emphasis="ghost" isDisabled={!editing} onPress={() => { setStatus('canceled'); onCancel(); }}>{reply.warning?.cancel ?? 'Cancel'}</FioraButton>
      </ActionRow>}
      {status === 'canceled' && <StreamedText text="No worries! Your option settings are unchanged." />}
      {status === 'saved' && <Completion text={picked === undefined ? 'Yay, your changes are saved.'
        : `Yay, ${swatches[picked].value} is now the default.`}
        suggestions={[{ id: 'buyer-preview', label: 'Preview as buyer' }]} onAction={onPreview} />}
    </div>
  );
}

export function GenderBatch({ ids, active, onAdd, onCancel, onPreview }: {
  ids: OptionId[]; active: boolean; onAdd: (ids: OptionId[]) => void; onCancel: () => void; onPreview: () => void;
}) {
  const [chosen, setChosen] = useState(ids);
  const [status, setStatus] = useState<'review' | 'adding' | 'added' | 'canceled'>('review');
  useEffect(() => {
    if (status !== 'adding') return;
    const timer = window.setTimeout(() => { onAdd(chosen); setStatus('added'); }, 650);
    return () => window.clearTimeout(timer);
  }, [chosen, onAdd, status]);
  const editing = active && status === 'review';
  return (
    <div className="gender-reply">
      <StreamedText text="Ooh, great idea! I found these on Front page:" />
      <div className="gender-batch">
        {batchOptions(ids).map(({ id, label, kind }) => (
          <label key={id}><input type="checkbox" checked={chosen.includes(id)} disabled={!editing}
            onChange={(event) => setChosen(event.target.checked ? [...chosen, id] : chosen.filter((item) => item !== id))} />
            <span>{label}</span><small>{kind === 'text' ? 'Text input' : 'Image swatch'}</small>
          </label>
        ))}
      </div>
      {(status === 'review' || status === 'adding') && <ActionRow>
        <FioraButton emphasis="primary" isDisabled={!editing || !chosen.length} onPress={() => setStatus('adding')}>
          {status === 'adding' ? 'Adding…' : `Add ${chosen.length} ${chosen.length === 1 ? 'option' : 'options'}`}
        </FioraButton>
        {editing && <FioraButton emphasis="ghost" onPress={() => { setStatus('canceled'); onCancel(); }}>Cancel</FioraButton>}
      </ActionRow>}
      {status === 'added' && <Completion text={`Added ${chosen.length} ${chosen.length === 1 ? 'option' : 'options'} to the front page.`}
        suggestions={[{ id: 'buyer-preview', label: 'Preview as buyer' }]} onAction={onPreview} />}
      {status === 'canceled' && <StreamedText text="No worries! Your option sets are unchanged." />}
    </div>
  );
}
