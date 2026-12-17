import { ArrowDown, Check, ChevronDown, Images, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { StreamedText } from '../components/fiora-chat/chat/StreamedText';
import { ActionRow } from '../components/fiora-chat/parts/ActionRow';
import { Completion } from '../components/fiora-chat/parts/Completion';
import { FioraButton } from '../components/fiora-chat/parts/FioraButton';
import { conditionAction, conditionLabel, type ConditionDraft, type ConditionRule } from './conditions';

type Status = 'review' | 'applying' | 'applied' | 'canceled' | 'replaced' | 'error';

function RuleCard({ number, when, show, status, logic }: ConditionRule & {
  number: number;
  status: Status;
}) {
  return (
    <section className="condition-rule" data-status={status} aria-label={`Rule ${number} · ${when.flatMap(({ values }) => values).join(', ')}`}>
      <header>
        <h3>Rule {number} · {when.flatMap(({ values }) => values).join(', ')}</h3>
        {status === 'applied' && <span><Check size={13} aria-hidden="true" />Applied</span>}
        {status === 'canceled' && <span>Canceled</span>}
        {status === 'replaced' && <span>Replaced</span>}
      </header>
      <div className="condition-block">
        <h4 className="condition-show">Show</h4>
        <ul>
          {show.map((id) => (
            <li key={id}><Images size={16} aria-hidden="true" />{conditionLabel(id)}</li>
          ))}
        </ul>
      </div>
      <div className="condition-connector" aria-hidden="true"><ArrowDown size={13} /></div>
      <div className="condition-block">
        <h4 className="condition-when">When</h4>
        {when.map(({ option, values }, index) => (
          <div key={option}>
            {index > 0 && <p className="condition-join">{logic ?? 'And'}</p>}
            <div className="condition-when-row">
              <div className="condition-expression">
                <div className="condition-source">
                  <Images size={16} aria-hidden="true" />
                  <span>{conditionLabel(option)}</span>
                  <ChevronDown size={14} aria-hidden="true" />
                </div>
                <div className="condition-match">
                  <span>is any of <ChevronDown size={14} aria-hidden="true" /></span>
                  <span>{values.join(', ')} <ChevronDown size={14} aria-hidden="true" /></span>
                </div>
              </div>
              <Trash2 size={13} aria-hidden="true" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ConditionProposal({ draft, active, replaced, onApply, onApplied, onCancel, onPreview, onSaving }: {
  draft: ConditionDraft;
  active: boolean;
  replaced: boolean;
  onApply: (draft: ConditionDraft) => void;
  onApplied: () => void;
  onCancel: () => void;
  onPreview: () => void;
  onSaving: (saving: boolean) => void;
}) {
  const [phase, setStatus] = useState<Status>('review');
  const [failed, setFailed] = useState(false);
  const status = replaced && phase === 'review' ? 'replaced' : phase;
  const action = conditionAction(draft);
  const displayRules = draft.displayRules ?? draft.rules.map((rule, index) => ({ rule, number: index + 1 }));
  const blocked = draft.warning && !draft.warning.confirm;
  const canApply = active && status === 'review' && !blocked;

  function apply() {
    onSaving(true);
    setStatus('applying');
  }

  useEffect(() => {
    if (status !== 'applying') return;
    const timer = window.setTimeout(() => {
      if (draft.fail && !failed) {
        setFailed(true);
        setStatus('error');
        onSaving(false);
        return;
      }
      onApply(draft);
      setStatus('applied');
      onSaving(false);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [status, onApply, draft, failed, onSaving]);

  useEffect(() => {
    if (status === 'applied') onApplied();
  }, [status, onApplied]);

  if (status === 'error') return <div className="condition-proposal">
    <div className="campaign-warning" role="alert">
      <strong>Oops, that didn’t go through</strong><p>The connection dropped before the rules were saved.</p>
    </div>
    <FioraButton emphasis="secondary" isDisabled={!active} onPress={apply}>Retry</FioraButton>
  </div>;

  return (
    <div className="condition-proposal">
      {status === 'review' && <StreamedText text={draft.intro} />}
      {status === 'review' && draft.warning && <div className="campaign-warning" role="note">
        <strong>{draft.warning.title}</strong><p>{draft.warning.body}</p>
      </div>}
      {!blocked && displayRules.map(({ rule, number }) => (
        <RuleCard key={number} {...rule} number={number} status={status} />
      ))}
      {status === 'review' && draft.summary && <p>{draft.summary}</p>}
      {blocked && <p>Want a different rule instead?</p>}
      {status === 'applying' && <span className="condition-progress" role="status">Saving…</span>}
      {!blocked && (status === 'review' || status === 'applying') && <ActionRow>
        <FioraButton emphasis="primary" isDisabled={!canApply} onPress={apply}>{action}</FioraButton>
        {canApply && <FioraButton emphasis="ghost" onPress={() => { setStatus('canceled'); onCancel(); }}>
          {draft.warning?.cancel ?? 'Cancel'}
        </FioraButton>}
      </ActionRow>}
      {status === 'canceled' && <StreamedText text="No worries! Nothing changed. Want to try a different rule?" />}
      {status === 'applied' && <Completion
        text={draft.remove ? `Done! ${conditionLabel(draft.remove)} and the rules that depended on it were removed.`
          : draft.summary ? `Done! ${draft.summary}` : 'Done! Your visibility rules are saved.'}
        suggestions={[{ id: 'buyer-preview', label: 'Preview as buyer' }]} onAction={onPreview} />}
    </div>
  );
}
