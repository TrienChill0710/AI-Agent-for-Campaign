import type { Scenario } from '../components/fiora-chat/compose/scenarios';
import { options, type OptionId } from './options';

export const conditionCommand = '/test conditions';
export const conditionBlockId = 'gender-conditions';
const conditionPrompt = "If the gender is boy, show skin color, boy hair style and baby's name. If it's girl, show skin color, girl hair style and baby's name.";

type Clause = { option: OptionId; values: string[] };
export type ConditionRule = { when: Clause[]; show: OptionId[]; logic?: 'And' | 'Or' };
export type ConditionDraft = {
  rules: ConditionRule[];
  targets: OptionId[];
  intro: string;
  summary?: string;
  fail?: boolean;
  displayRules?: { rule: ConditionRule; number: number }[];
  warning?: { title: string; body: string; confirm?: string; cancel?: string };
  remove?: OptionId;
};

export const genderRules: ConditionRule[] = [
  { when: [{ option: 'baby-gender', values: ['Boy'] }], show: ['skin-color', 'boy-hair', 'baby-name'] },
  { when: [{ option: 'baby-gender', values: ['Girl'] }], show: ['skin-color', 'girl-hair', 'baby-name'] },
];

const labels = new Map(options.map(({ id, label }) => [id, label]));
export const conditionLabel = (id: OptionId) => labels.get(id) ?? id;
const applyOnly = (rules: ConditionRule[], targets: OptionId[]) => rules
  .map((rule) => ({ ...rule, show: rule.show.filter((id) => !targets.includes(id)) }))
  .filter(({ show }) => show.length > 0);

export function mergeConditions(current: ConditionRule[], draft: ConditionDraft) {
  if (draft.remove) {
    return applyOnly(current.filter(({ when }) => !when.some(({ option }) => option === draft.remove)), [draft.remove]);
  }
  return [...applyOnly(current, draft.targets), ...draft.rules];
}

export function conditionMissing(saved: OptionId[], draft: ConditionDraft) {
  const required = new Set(draft.rules.flatMap(({ when, show }) => [...when.map(({ option }) => option), ...show]));
  return [...required].filter((id) => !saved.includes(id));
}

function makesLoop(rules: ConditionRule[]) {
  function visits(id: OptionId, path: OptionId[]): boolean {
    if (path.includes(id)) return true;
    return rules.some(({ show, when }) => show.includes(id) &&
      when.some(({ option }) => visits(option, [...path, id])));
  }
  return options.some(({ id }) => visits(id, []));
}

export function conditionVisible(id: OptionId, rules: ConditionRule[], values: Partial<Record<OptionId, string>>) {
  function visible(target: OptionId, path: OptionId[]): boolean {
    if (path.includes(target)) return false;
    const relevant = rules.filter(({ show }) => show.includes(target));
    return relevant.length === 0 || relevant.some(({ when, logic }) => {
      const matches = (clause: Clause) => clause.values.includes(values[clause.option] ?? '')
        && visible(clause.option, [...path, target]);
      return logic === 'Or' ? when.some(matches) : when.every(matches);
    });
  }
  return visible(id, []);
}

function targetsIn(message: string): OptionId[] {
  return options.filter(({ match }) => match.test(message)).map(({ id }) => id);
}

function clausesIn(message: string): Clause[] {
  const test = (value: string) => ` ${message.replace(/[^\w ]/g, ' ')} `.includes(` ${value.toLowerCase()} `);
  return options.flatMap((option) => {
    if (option.kind !== 'swatch') return [];
    const values = option.id === 'baby-gender'
      ? /\b(?:any|either|both) genders?\b/.test(message) ? ['Boy', 'Girl']
        : /\bhair\b/.test(message) && !option.match.test(message) ? []
          : ['Boy', 'Girl'].filter((value) => test(value) || test(`${value}s`))
      : option.swatches.filter(({ value }) => test(value)).map(({ value }) => value);
    return values.length ? [{ option: option.id, values }] : [];
  });
}

export function conditionRequest(text: string, current: ConditionRule[], pending?: ConditionDraft): ConditionDraft | undefined {
  const message = text.trim().replaceAll('’', "'").toLowerCase();
  if (/^\/test conditions(?:-error)?$/.test(message)
    || (/\bif\b.*\bshow\b.*\bif\b.*\bshow\b/.test(message) && /\bboy\b/.test(message) && /\bgirl\b/.test(message))) {
    return { rules: genderRules, targets: [...new Set(genderRules.flatMap(({ show }) => show))],
      intro: 'Here’s how your options will show. What do you think?',
      summary: 'Baby skin color and Baby’s Name are in both rules, so they show for either choice.',
      fail: message.endsWith('-error') };
  }
  const remove = message.match(/^(?:remove|delete)\s+(.+)/)?.[1];
  const removeId = remove ? targetsIn(remove)[0] : undefined;
  if (removeId) {
    const affected = new Set(current.filter(({ when }) => when.some(({ option }) => option === removeId)).flatMap(({ show }) => show));
    if (!affected.size) return;
    return { rules: [], targets: [], remove: removeId, intro: 'Quick check before I remove it.',
      warning: { title: `${affected.size} ${affected.size === 1 ? 'option depends' : 'options depend'} on this one`,
        body: `Removing ${conditionLabel(removeId)} will remove its rules. The affected options will show without those conditions.`,
        confirm: 'Remove anyway', cancel: 'Keep it' } };
  }
  const join = /\b(?:either one|either condition|or instead|use or|switch to or|change.* to or)\b/.test(message) ? 'Or'
    : /\b(?:both|and instead|use and|switch to and|change.* to and)\b/.test(message) ? 'And' : undefined;
  if (pending && !/\bshow\b/.test(message) && join && pending.rules.some(({ when }) => when.length > 1)) {
    return { ...pending, rules: pending.rules.map((rule) => rule.when.length > 1 ? { ...rule, logic: join } : rule),
      intro: join === 'Or' ? 'No problem! Now it shows when either is true:' : 'Now it shows when both conditions are true:', fail: false };
  }
  const source = pending?.rules ?? current;
  const hide = message.match(/^hide\s+(.+?)\s+for\s+(girls?|boys?)\b/);
  if (hide) {
    const targets = targetsIn(hide[1]);
    const hiddenValue = hide[2].startsWith('girl') ? 'Girl' : 'Boy';
    const changedRules: NonNullable<ConditionDraft['displayRules']> = [];
    const rules = source.flatMap((rule, index) => {
      const clause = rule.when.find(({ option, values }) => option === 'baby-gender' && values.includes(hiddenValue));
      const affected = rule.show.filter((id) => targets.includes(id));
      if (!clause || !affected.length) return [rule];
      const revised = { ...rule, when: rule.when.map((item) => item === clause ? { ...item, values: [hiddenValue] } : item),
        show: rule.show.filter((id) => !targets.includes(id)) };
      changedRules.push({ rule: revised, number: index + 1 });
      const otherValues = clause.values.filter((value) => value !== hiddenValue);
      if (!otherValues.length) return [revised];
      const other = { ...rule, when: rule.when.map((item) => item === clause ? { ...item, values: otherValues } : item) };
      return [revised, other];
    });
    if (changedRules.length) {
      const hasRemaining = rules.some(({ show }) => show.some((id) => targets.includes(id)));
      if (!hasRemaining) {
        rules.push({ when: [{ option: 'baby-gender', values: [hiddenValue === 'Girl' ? 'Boy' : 'Girl'] }], show: targets });
      }
      return { rules: rules.filter(({ show }) => show.length), displayRules: changedRules,
        targets: [...new Set(source.flatMap(({ show }) => show))],
        intro: `Sure! I took it out of the ${hiddenValue.toLowerCase()} rule:` };
    }
    if (targets.length) {
      return { rules: [{ when: [{ option: 'baby-gender', values: [hiddenValue === 'Girl' ? 'Boy' : 'Girl'] }], show: targets }],
        targets, intro: `Here’s the rule to hide those options for ${hiddenValue.toLowerCase()}s:` };
    }
  }
  const request = message.match(/\bshow\s+(.+?)\s+(?:only\s+)?(?:when|if|for)\s+(.+)/);
  if (!request) return;
  const targets = targetsIn(request[1]);
  const when = clausesIn(request[2]);
  if (!targets.length || !when.length) return;
  const logic = /\bor\b/.test(request[2]) ? 'Or' : 'And';
  const draft: ConditionDraft = {
    rules: [{ when, show: targets, logic }], targets,
    intro: when.length > 1 ? `Two conditions, joined with ${logic}:`
      : targets.length > 1 ? 'They share the same condition, so I put them in one rule:' : 'Easy! Here’s the rule:',
  };
  if (makesLoop(mergeConditions(current, draft))) {
    return { ...draft, intro: 'Hmm, careful with this one!',
      warning: { title: 'That would make a loop', body: `The visibility of ${targets.map(conditionLabel).join(', ')} and its condition would depend on each other.` } };
  }
  if (current.some(({ show }) => show.some((id) => targets.includes(id)))) {
    const names = targets.map(conditionLabel).join(', ');
    draft.warning = { title: targets.length === 1 ? `${names} already has a rule` : 'These options already have rules',
      body: 'Applying this rule will replace the current conditions for the selected options.',
      confirm: 'Replace rule', cancel: 'Keep current' };
    draft.intro = 'Quick check first!';
  }
  return draft;
}

export type ConditionScenario = Scenario & { draft: ConditionDraft };
export const getConditionDraft = (scenario?: Scenario) => (scenario as ConditionScenario | undefined)?.draft;

export function conditionReview(draft: ConditionDraft): ConditionScenario {
  return {
    id: conditionBlockId, title: 'Set conditions', user: conditionPrompt, draft,
    events: [
      { at: 420, event: { type: 'lead', text: 'I’ll check your options and their conditions.' } },
      { at: 1450, event: { type: 'step', status: 'Reading your options…', title: 'Check the front page',
        detail: 'Find the options and check which values can control their visibility.' } },
      { at: 2400, event: { type: 'step', status: 'Building the rules…', title: 'Check for rule conflicts',
        detail: 'Check existing rules and their dependencies.' } },
      { at: 3300, event: { type: 'answer', blocks: [{ type: 'custom', id: conditionBlockId }] } },
    ],
  };
}

export function missingConditionOptions(missing: OptionId[], draft: ConditionDraft): ConditionScenario {
  return {
    id: 'condition-missing-options', title: 'Options needed', user: conditionPrompt, draft,
    events: [{ at: 350, event: { type: 'answer', blocks: [{
      type: 'callout', tone: 'confirm', title: 'These rules need options on the front page',
      body: `Add ${missing.map(conditionLabel).join(', ')}, or load the missing sample options to try the rules.`,
      buttons: [{ role: 'primary', label: 'Load sample options', action: 'load-condition-options' }],
    }] } }],
  };
}

export const conditionAction = (draft: ConditionDraft) => draft.warning?.confirm
  ?? ((draft.displayRules ?? draft.rules).length === 1 ? 'Apply rule' : `Apply ${(draft.displayRules ?? draft.rules).length} rules`);

export function isConditionReminder(scenario?: Scenario) {
  return scenario?.id === 'confirm-conditions';
}

export function conditionReminder(draft: ConditionDraft): Scenario {
  return {
    id: 'confirm-conditions', title: 'Confirm the rules', user: 'ok',
    events: [{ at: 350, event: { type: 'answer', blocks: [
      { type: 'text', text: `Almost there! Click **${conditionAction(draft)}** to confirm.` },
    ] } }],
  };
}
