import { Fragment, useRef, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { FioraButton } from '../components/fiora-chat/parts/FioraButton';
import { Completion } from '../components/fiora-chat/parts/Completion';
import { useSmoothFollow } from '../components/fiora-chat/chat/useSmoothFollow';
import { ComposedAssistantTurn } from '../components/fiora-chat/compose/ComposedAssistantTurn';
import type { ComposedAssistantTurn as AssistantTurn, ScenarioPlayer } from '../components/fiora-chat/compose/useScenarioPlayer';
import { Composer } from '../components/fiora-chat/parts/Composer';
import { UserMessage } from '../components/fiora-chat/parts/UserMessage';
import chat from '../components/fiora-chat/prototype/FioraPrototype.module.css';
import { OptionProposal } from './OptionProposal';
import { GenderBatch, GenderSettingsBlock, StyleComparison } from './GenderBlocks';
import { genderRequest, genderScenario, getGenderReply, type GenderReply } from './GenderScenarios';
import { ConditionProposal } from './ConditionProposal';
import {
  conditionBlockId, conditionCommand, conditionMissing, conditionReminder, conditionReview,
  conditionRequest, getConditionDraft, isConditionReminder, missingConditionOptions, type ConditionDraft, type ConditionRule,
} from './conditions';
import { nameRequest } from './NameScenarios';
import { genderOption, options, type CampaignOption, type OptionId, type SwatchOption, type SwatchStyle } from './options';
import { existingOption, help, optionForMessage, reminder, reviewOption } from './scenarios';

type Props = {
  player: ScenarioPlayer;
  saved: OptionId[];
  onAdd: (id: OptionId) => void;
  onReview: () => void;
  onTry: (option: CampaignOption, value: string) => void;
  onCancel: () => void;
  onBuyerPreview: () => void;
  onReset: () => void;
  onApplyConditions: (draft: ConditionDraft) => void;
  rules: ConditionRule[];
  onLoadConditionOptions: (ids: OptionId[]) => void;
  settings: Partial<Record<OptionId, CampaignOption>>;
  onSaveOption: (option: CampaignOption) => void;
};

export function FioraSidebar({
  player, saved, onAdd, onReview, onTry, onCancel, onBuyerPreview, onReset,
  onApplyConditions, onLoadConditionOptions, settings, onSaveOption, rules,
}: Props) {
  const [savingCondition, setSavingCondition] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const thread = useRef<HTMLDivElement>(null);
  const lastAssistant = player.turns.findLast((turn) => turn.role === 'assistant');
  const lastProposal = player.turns.findLast((turn): turn is AssistantTurn =>
    turn.role === 'assistant' && turn.view.blocks.some((block) => block.type === 'custom'));
  const activeProposal = lastAssistant?.scenario.id === reminder.id || isConditionReminder(lastAssistant?.scenario)
    ? lastProposal : lastAssistant;
  const canceled = useRef(new Set<string>());
  const replaced = useRef(new Set<string>());
  const applied = useRef(new Set<string>());
  useSmoothFollow(viewport, thread, true);

  function optionInTurn(turn?: AssistantTurn) {
    const reply = getGenderReply(turn?.scenario);
    if (reply && 'option' in reply) return reply.option;
    return options.find(({ id }) => turn?.scenario.id === id || turn?.scenario.id === `${id}-exists`);
  }

  function sendOptionReply(reply: GenderReply, text: string) {
    if ('option' in reply && (reply.type === 'proposal' || reply.type === 'settings')) {
      const previous = player.turns.findLast((turn) => turn.role === 'assistant'
        && optionInTurn(turn)?.id === reply.option.id
        && ['settings', 'proposal', undefined].includes(getGenderReply(turn.scenario)?.type)
        && turn.view.blocks.some(({ type }) => type === 'custom'));
      if (previous && !applied.current.has(previous.id)) replaced.current.add(previous.id);
    }
    player.send(genderScenario(reply, text), text);
  }

  function submit(text: string) {
    if (savingCondition) return;
    const priorCondition = getConditionDraft(activeProposal?.scenario);
    const condition = conditionRequest(text, rules,
      activeProposal && !canceled.current.has(activeProposal.id) ? priorCondition : undefined);
    if (condition) {
      if (priorCondition && activeProposal && !applied.current.has(activeProposal.id)) replaced.current.add(activeProposal.id);
      const missing = conditionMissing(saved, condition);
      onReview();
      const review = conditionReview(condition);
      player.send(missing.length && !condition.warning ? missingConditionOptions(missing, condition) : review,
        text.trim().toLowerCase() === conditionCommand ? review.user : text);
      return;
    }

    const normalized = text.trim().replaceAll('’', "'");
    const contextOption = optionInTurn(activeProposal);
    const named = optionForMessage(text);
    const usesCurrentOption = /^(?:call it|rename it|change (?:the )?(?:title|label) to)\b/i.test(normalized);
    const latestSaved = options.find(({ id }) => id === saved.at(-1));
    const errorExample = options.find(({ id }) => normalized.toLowerCase() === `/test ${id}-error`);
    const target = errorExample ?? (usesCurrentOption ? contextOption : named) ?? contextOption ?? named ?? latestSaved;
    const recent = target && player.turns.findLast((turn): turn is AssistantTurn =>
      turn.role === 'assistant' && optionInTurn(turn)?.id === target.id && !canceled.current.has(turn.id)
      && !replaced.current.has(turn.id) && getGenderReply(turn.scenario)?.type !== 'batch');
    const previousReply = getGenderReply(recent?.scenario);
    const config = target && (!saved.includes(target.id) && previousReply && 'option' in previousReply
      ? previousReply.option : settings[target.id] ?? target);
    const testCommand = /^\/test\b/i.test(normalized) && !errorExample;
    const initialName = named?.kind === 'text' && !recent && /^(?:let|allow) buyers.*\btype\b/i.test(normalized);
    let reply: GenderReply | undefined;
    if (!testCommand && config?.kind === 'text' && !initialName) reply = nameRequest(text, config, saved.includes(config.id));
    if (!testCommand && !reply) {
      reply = genderRequest(text, config?.kind === 'swatch' ? config : genderOption, saved, config?.kind === 'swatch');
    }
    if (config?.kind === 'swatch' && previousReply?.type === 'settings' && previousReply.changes.some(({ label }) => label === 'Help text')
      && /\b(?:shorter|more fun|friendlier)\b/i.test(text)) {
      const help = config.id === genderOption.id ? 'Boy or girl? Pick one!' : 'Pick your favorite look!';
      reply = { ...previousReply, option: { ...config, help },
        changes: [{ label: 'Help text', from: config.help || 'None', to: help }],
        intro: 'Haha, okay! How about this one?' };
    }
    if (reply) {
      onReview();
      sendOptionReply(reply, text);
      return;
    }
    if (named) {
      onReview();
      const scenario = saved.includes(named.id) ? existingOption(settings[named.id] ?? named) : reviewOption(named);
      player.send(scenario, testCommand ? scenario.user : text);
      return;
    }
    if (lastProposal && activeProposal?.id === lastProposal.id && !canceled.current.has(lastProposal.id)
      && !applied.current.has(lastProposal.id) && /^(?:ok(?:ay)?|yes|sure)[.!]?$/i.test(text.trim())) {
      if (priorCondition && (!priorCondition.warning || priorCondition.warning.confirm)) {
        player.send(conditionReminder(priorCondition), text);
        return;
      }
      const lastReply = getGenderReply(lastProposal.scenario);
      if (lastReply?.type === 'settings') {
        player.send({ ...reminder, events: [{ at: 350, event: { type: 'answer',
          blocks: [{ type: 'text', text: `Click **${lastReply.action}** to confirm these changes.` }] } }] }, text);
        return;
      }
      if (lastReply?.type === 'proposal' || options.some(({ id }) => id === lastProposal.scenario.id)) {
        player.send(reminder, text);
        return;
      }
    }
    player.send(help, text);
  }

  function chooseStyle(option: SwatchOption, style: SwatchStyle) {
    const updated = { ...option, style };
    const label = style === 'Image swatch' ? 'Keep image swatch' : 'Use this style';
    const reply: GenderReply = saved.includes(option.id)
      ? { type: 'settings', option: updated, action: 'Save style', intro: 'Here’s the new display style.',
        changes: [{ label: 'Style', from: option.style ?? 'Image swatch', to: style }] }
      : { type: 'proposal', option: updated, intro: `Nice pick! Here’s ${option.label.toLowerCase()} in its new look:` };
    sendOptionReply(reply, label);
  }

  return (
    <section className={`${chat.chat} campaign-chat`} aria-label="Fiora">
      <header className="campaign-chat-header">
        <h2>Fiora</h2>
        <button type="button" className="plain-action" onClick={() => { setSavingCondition(false); onReset(); }}>Reset demo</button>
      </header>
      <div className={chat.scroll} ref={viewport} aria-label="Conversation">
        <div className={chat.thread} ref={thread}>
          {!player.turns.length && (
            <div className={chat.empty}>
              <p>Type <code>/test</code> to see campaign scenarios.</p>
              <div className="campaign-starters">
                {options.map(({ id, shortcut }) => (
                  <button key={id} className="outline-button" onClick={() => submit(`/test ${id}`)}>{shortcut}</button>
                ))}
                <button className="outline-button" onClick={() => submit(conditionCommand)}>Preview conditions</button>
              </div>
            </div>
          )}
          {player.turns.map((turn) =>
            turn.role === 'user' ? (
              <UserMessage key={turn.id} text={turn.text} sentAt={turn.at} divider={turn.divider} />
            ) : turn.view.phase === 'stopped' ? (
              <div key={turn.id} className="name-stopped">
                <p><CircleAlert size={16} aria-hidden="true" />Okay, I stopped. Nothing changed.</p>
                <FioraButton emphasis="secondary" isDisabled={turn.id !== lastAssistant?.id}
                  onPress={() => player.press(turn.id, '', 'retry')}>Try again</FioraButton>
              </div>
            ) : (
              <Fragment key={`${turn.id}-${turn.run}`}>
              <ComposedAssistantTurn
                turn={turn}
                disabled={turn.id !== lastAssistant?.id}
                onAction={(block, action, label) => {
                  const condition = getConditionDraft(turn.scenario);
                  if (action === 'load-condition-options' && condition) {
                    onLoadConditionOptions(conditionMissing(saved, condition));
                    player.send(conditionReview(condition), 'Load sample options');
                    return;
                  }
                  if (action === 'buyer-preview') onBuyerPreview();
                  player.press(turn.id, block, action, label);
                }}
                onAnswer={(block, answers) => player.answer(turn.id, block, answers)}
                renderCustom={(blockId) => {
                  const active = turn.id === activeProposal?.id && !player.running;
                  const cancel = () => { canceled.current.add(turn.id); onCancel(); };
                  const genderReply = getGenderReply(turn.scenario);
                  if (blockId === 'gender-followup' && genderReply) {
                    switch (genderReply.type) {
                      case 'styles':
                        return <StyleComparison option={genderReply.option} active={active}
                          onChoose={(style) => chooseStyle(genderReply.option, style)} />;
                      case 'settings':
                        return <GenderSettingsBlock reply={genderReply} active={active} onCancel={cancel}
                          replaced={replaced.current.has(turn.id)} onPreview={onBuyerPreview} onSave={(option) => {
                            applied.current.add(turn.id);
                            if (saved.includes(option.id)) onSaveOption(option);
                            else sendOptionReply({ type: 'proposal', option,
                              intro: 'Here’s the updated option. What do you think?' }, genderReply.action);
                          }} />;
                      case 'batch':
                        return <GenderBatch ids={genderReply.ids} active={active} onAdd={onLoadConditionOptions}
                          onCancel={cancel} onPreview={onBuyerPreview} />;
                      case 'missing-look':
                        return <Completion text={`I couldn’t find that look in ${genderReply.option.layer} yet. Add it to the artwork first, then I can bring it here.`}
                          suggestions={[{ id: 'open-artwork', label: 'Open artwork' }]}
                          onAction={() => window.open('http://127.0.0.1:5174/', '_blank', 'noopener,noreferrer')} />;
                      case 'proposal':
                        return <OptionProposal option={genderReply.option} active={active} intro={genderReply.intro}
                          alreadyAdded={saved.includes(genderReply.option.id)} replaced={replaced.current.has(turn.id)}
                          failOnAdd={genderReply.fail} onAdd={(id) => {
                            applied.current.add(turn.id);
                            onSaveOption(genderReply.option);
                            onAdd(id);
                          }}
                          onTry={onTry} onCancel={cancel} onPreview={onBuyerPreview} />;
                    }
                  }
                  const condition = getConditionDraft(turn.scenario);
                  if (blockId === conditionBlockId && condition) {
                    return <ConditionProposal draft={condition} active={active} replaced={replaced.current.has(turn.id)}
                      onApply={onApplyConditions} onPreview={onBuyerPreview} onSaving={setSavingCondition}
                      onApplied={() => { applied.current.add(turn.id); }} onCancel={cancel} />;
                  }
                  const option = options.find(({ id }) => id === blockId);
                  return option && <OptionProposal option={option} active={active}
                    alreadyAdded={saved.includes(option.id)} onAdd={(id) => {
                      applied.current.add(turn.id);
                      onAdd(id);
                    }} onPreview={onBuyerPreview}
                    showStyleHint={option.kind === 'swatch' && player.turns.find(
                      (item) => item.role === 'assistant' && optionInTurn(item)?.id === option.id)?.id === turn.id}
                    replaced={replaced.current.has(turn.id)}
                    onTry={onTry} onCancel={cancel} />;
                }}
              />
              {turn.view.phase === 'reasoning' && turn.id === lastAssistant?.id && (
                  <div><FioraButton emphasis="secondary" onPress={player.stop}>Stop</FioraButton></div>
                )}
              </Fragment>
            ),
          )}
        </div>
      </div>
      <div className={chat.composer}>
        <Composer running={player.running} disabled={savingCondition} onStop={player.stop} onSend={submit}
          placeholder="Ask Fiora about your campaign…" />
      </div>
    </section>
  );
}
