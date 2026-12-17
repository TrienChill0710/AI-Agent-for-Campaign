import { Check, CircleAlert } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { StreamedText } from '../components/fiora-chat/chat/StreamedText';
import { ActionRow } from '../components/fiora-chat/parts/ActionRow';
import { Completion } from '../components/fiora-chat/parts/Completion';
import { ContextChip } from '../components/fiora-chat/parts/ContextChip';
import { FioraButton } from '../components/fiora-chat/parts/FioraButton';
import { initialValue, type CampaignOption, type OptionId } from './options';
import { SwatchDropdown } from './GenderBlocks';

export function OptionField({ option, value, onChange, disabled, initiallyOpen }: {
  option: CampaignOption;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  initiallyOpen?: boolean;
}) {
  const id = useId();
  if (option.kind === 'text') {
    const Input = option.multiline ? 'textarea' : 'input';
    const count = Array.from(value).length;
    return (
      <div className="campaign-name-field">
        <label htmlFor={id}>{option.label} <span className="required-mark" aria-hidden="true">*</span></label>
        <div className="name-input" data-multiline={option.multiline}>
          <Input id={id} value={value} placeholder={option.placeholder ?? 'Type here'} required
            aria-describedby={`${id}-help`} disabled={disabled}
            onBlur={() => {
              if (option.trim && value !== value.trim()) onChange(value.trim());
            }}
            onChange={(event) => {
              const pattern = option.multiline ? /[^A-Za-z \n]/g : /[^A-Za-z ]/g;
              let next = option.allowEmoji ? event.target.value : event.target.value.replace(pattern, '');
              next = Array.from(next).slice(0, option.maxLength).join('');
              if (option.capitalize) next = next.replace(/(^|\s)([a-z])/g, (_, space, letter) => space + letter.toUpperCase());
              onChange(next);
            }} />
          <span aria-hidden="true">{count}/{option.maxLength}</span>
        </div>
        <p id={`${id}-help`}>{option.help}</p>
      </div>
    );
  }
  if (option.style === 'Dropdown' || option.style === 'Dropdown swatch') {
    return <SwatchDropdown option={option} value={value} onChange={onChange}
      disabled={disabled} initiallyOpen={initiallyOpen} />;
  }
  const textOnly = option.style === 'Text swatch';
  return (
    <div className="gender-swatches" data-option={option.id} role="group" aria-label={option.label}>
      {option.swatches.map(({ value: choice, image }) => (
        <button key={choice} type="button" className={textOnly ? 'gender-text-swatch' : 'gender-swatch'} aria-label={choice} title={choice}
          aria-pressed={choice === value} disabled={disabled} onClick={() => onChange(choice)}>
          {textOnly ? choice : <img src={image} alt="" />}
          {!textOnly && choice === value && <span className="gender-check"><Check size={12} aria-hidden="true" /></span>}
        </button>
      ))}
    </div>
  );
}

export function OptionProposal({
  option, active, alreadyAdded, onAdd, onPreview, onTry, onCancel, intro, replaced, showStyleHint, failOnAdd,
}: {
  option: CampaignOption;
  active: boolean;
  alreadyAdded: boolean;
  onAdd: (id: OptionId) => void;
  onPreview: () => void;
  onTry: (option: CampaignOption, value: string) => void;
  onCancel: () => void;
  intro?: string;
  replaced?: boolean;
  showStyleHint?: boolean;
  failOnAdd?: boolean;
}) {
  const [phase, setStatus] = useState<'review' | 'adding' | 'added' | 'canceled' | 'error'>('review');
  const [failed, setFailed] = useState(false);
  const status = replaced && phase === 'review' ? 'replaced' : phase;
  const [selection, setSelection] = useState(() => initialValue(option));
  const canReview = active && status === 'review' && !alreadyAdded;
  const isSwatch = option.kind === 'swatch';

  useEffect(() => {
    if (status !== 'adding') return;
    const timer = window.setTimeout(() => {
      if (failOnAdd && !failed) {
        setFailed(true);
        setStatus('error');
        return;
      }
      onAdd(option.id);
      setStatus('added');
    }, 650);
    return () => window.clearTimeout(timer);
  }, [status, onAdd, option.id, failOnAdd, failed]);

  if (status === 'error') return <div className="gender-reply">
    <p className="gender-add-error"><CircleAlert size={16} />Oops, that didn’t go through</p>
    <p className="gender-error-detail">The connection dropped, so nothing was added. Let’s try again.</p>
    <ActionRow><FioraButton emphasis="secondary" isDisabled={!active} onPress={() => setStatus('adding')}>Retry</FioraButton></ActionRow>
  </div>;

  const statusText = { review: '', adding: 'Adding…', added: 'Added', canceled: 'Canceled', replaced: 'Replaced' }[status];

  return (
    <div className="gender-reply">
      {status !== 'replaced' && (intro ? <StreamedText text={intro} /> : isSwatch ? <>
        <p className="gender-intro">
          Found it! <button type="button" onClick={() => onTry(option, selection)} disabled={!canReview}>
            <ContextChip kind="image" label={option.layer} thumbUrl={(option.swatches[option.defaultIndex] ?? option.swatches[0]).image} />
          </button> comes in {option.swatches.length} looks.
        </p>
        <StreamedText text="Here’s what your buyers will see. What do you think?" />
      </> : <StreamedText text="Here’s your name field, set up with your rules. What do you think?" />)}
      <div className={isSwatch ? 'gender-card' : 'gender-card name-proposal'} data-status={status}>
        <div className="gender-card-heading">
          <div>
            {isSwatch && <p>{option.label}{option.required !== false && <span className="required-mark"> *</span>}</p>}
            <small>{isSwatch ? `${option.style ?? 'Image swatch'} · ${option.swatches.length} values` : `${option.multiline ? 'Text area' : 'Text input'} · ${option.maxLength} characters`}</small>
          </div>
          {statusText && <span className="gender-status" role="status">
            {status === 'added' && <Check size={12} aria-hidden="true" />}{statusText}
          </span>}
        </div>
        <OptionField option={option} value={status === 'canceled' || status === 'replaced' || (!isSwatch && status === 'added') ? '' : selection}
          disabled={!canReview} initiallyOpen={Boolean(intro)}
          onChange={(value) => { setSelection(value); onTry(option, value); }} />
        {isSwatch && status === 'review' && <small>Click one to try it on your artwork.</small>}
        {isSwatch && option.help && <p className="gender-option-help">{option.help}</p>}
      </div>
      {(status === 'review' || status === 'adding') && <ActionRow>
        <FioraButton emphasis="primary" isDisabled={!canReview} onPress={() => setStatus('adding')}>
          Add option
        </FioraButton>
        {canReview && <FioraButton emphasis="ghost" onPress={() => { setStatus('canceled'); onCancel(); }}>
          Cancel
        </FioraButton>}
      </ActionRow>}
      {!isSwatch && status === 'review' && <p className="name-proposal-hint">
        Need more room? Just tell me and I’ll make it a longer message box.
      </p>}
      {showStyleHint && status === 'review' && <p className="name-proposal-hint">Not your style? Just tell me and I’ll show you other looks.</p>}
      {status === 'canceled' && <StreamedText text={isSwatch
        ? option.id === 'baby-gender' ? 'No worries! Want to see it in another style?' : 'No worries! Your option sets are unchanged.'
        : 'No worries! Want to change a rule instead?'} />}
      {status === 'added' && <Completion
        text={isSwatch ? `Yay, ${option.label} is now on the front page.`
          : 'Yay, Baby’s Name is in! Buyers can type their baby’s name once you publish.'}
        suggestions={[{ id: 'buyer-preview', label: 'Preview as buyer' }]}
        onAction={onPreview} />}
    </div>
  );
}
