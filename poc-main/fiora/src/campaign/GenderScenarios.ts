import type { Scenario } from '../components/fiora-chat/compose/scenarios';
import { genderOption, options, type CampaignOption, type OptionId, type SwatchOption } from './options';

export const otherStyles = [
  { name: 'Dropdown swatch', detail: 'Saves space, still shows the pictures' },
  { name: 'Text swatch', detail: 'Just the names, quick to tap' },
  { name: 'Dropdown', detail: 'Names only, the most compact' },
] as const;

export type GenderChange = {
  label: string;
  from: string;
  to: string;
  detail?: string;
};

export type SettingReply = { type: 'settings'; option: CampaignOption; changes: GenderChange[];
  action: string; intro: string; pickDefault?: boolean; warning?: { title: string; body: string; cancel: string } };

export type GenderReply =
  | { type: 'proposal'; option: CampaignOption; intro: string; fail?: boolean }
  | { type: 'styles'; option: SwatchOption }
  | SettingReply
  | { type: 'batch'; ids: OptionId[]; option: SwatchOption }
  | { type: 'missing-look'; option: SwatchOption };

export type GenderScenario = Scenario & { genderReply: GenderReply };

export function genderScenario(reply: GenderReply, user: string): GenderScenario {
  const option = 'option' in reply ? reply.option : undefined;
  return {
    id: `option-${reply.type}`, title: option?.label ?? 'Add options', user, genderReply: reply,
    events: [
      { at: 400, event: { type: 'lead', text: 'I’ll check your options on the front page.' } },
      { at: 1450, event: { type: 'step', status: 'Checking the options…',
        title: 'Check the front page', detail: option ? `Found ${option.layer} on the front page.` : 'Look for the requested options.' } },
      { at: 2300, event: { type: 'answer', blocks: [{ type: 'custom', id: 'gender-followup' }] } },
    ],
  };
}

export function getGenderReply(scenario: Scenario | undefined): GenderReply | undefined {
  return (scenario as GenderScenario | undefined)?.genderReply;
}

const suggestedHelp = 'Choose the baby’s gender. The baby in the picture will change.';

export function genderRequest(text: string, option: SwatchOption, saved: OptionId[], inContext: boolean): GenderReply | undefined {
  const normalized = text.trim().replaceAll('’', "'").toLowerCase();
  if (normalized === `/test ${option.id}-error`) {
    return { type: 'proposal', option, intro: 'Here’s what your buyers will see. What do you think?', fail: true };
  }
  if (/\b(?:add|let|allow|show)\b/.test(normalized) && /\band\b/.test(normalized)) {
    const matches = options.filter(({ match }) => match.test(normalized)).map(({ id }) => id);
    const ids: OptionId[] = /\bhair\b.*\bskin\b|\bskin\b.*\bhair\b/.test(normalized) && !matches.some((id) => id === 'boy-hair' || id === 'girl-hair')
      ? ['boy-hair', 'girl-hair', 'skin-color'] : matches;
    const missing = ids.filter((id) => !saved.includes(id));
    if (ids.length > 1 && missing.length) return { type: 'batch', ids: missing, option };
  }
  if (!inContext) return;
  if (/\badd\s+(?:(?:a|an)\s+)?(?:third|new|another|extra)\s+(?:(?:baby|hair|skin)\s+)?(?:gender|look|value|colou?r|tone|shade|style|hairstyle)\b/.test(normalized)
    || /\badd\s+(?:a|an)\s+.+?\s+(?:look|shade|(?:skin )?tone|hair ?style|hair colou?r)\b/.test(normalized)) {
    return { type: 'missing-look', option };
  }
  const style = (['Dropdown swatch', 'Text swatch', 'Image swatch', 'Dropdown'] as const)
    .find((candidate) => new RegExp(`\\b${candidate.toLowerCase()}\\b`).test(normalized)) ??
    (/\b(?:show (?:me )?the words|words only|text only|just (?:use |show )?words|just words|(?:just|only) (?:show |use )?(?:the )?(?:(?:tone|style|hair ?style|colou?r|look) )?names|names only)\b/.test(normalized)
      ? 'Text swatch' : undefined);
  if (style) {
    const changed = { ...option, style };
    if (saved.includes(option.id)) return {
      type: 'settings', option: changed, intro: 'Here’s the new display style.', action: 'Save style',
      changes: [{ label: 'Style', from: option.style ?? 'Image swatch', to: style }],
    };
    return { type: 'proposal', option: changed, intro: style === 'Text swatch'
      ? 'Got it, words only! Here’s how it looks:'
      : style === 'Dropdown' ? 'Sure thing! Here it is as a dropdown:' : `Here’s ${option.label.toLowerCase()} in its new look:` };
  }
  if (/\b(?:other|another|different|more)\s+(?:(?:display|style)\s+)?(?:look|style|way|format)s?\b|đổi kiểu|kiểu khác/.test(normalized)) {
    return { type: 'styles', option };
  }
  const changes: GenderChange[] = [];
  const next = { ...option };
  const label = text.match(/(?:rename .+? to|change (?:the )?(?:title|label) to|call (?:it|this option))\s+(.+?)(?=,|\s+and\s+|[.!]?$)/i)?.[1]?.trim().replace(/^["“']|["”']$/g, '');
  if (label) {
    changes.push({ label: 'Option label', from: option.label, to: label });
    next.label = label;
  }
  const required = /\b(?:optional|not required)\b/.test(normalized) ? false : /\brequired\b/.test(normalized) ? true : undefined;
  if (required !== undefined) {
    const from = option.required === false ? 'Optional' : 'Required';
    changes.push({ label: 'Required', from, to: required ? 'Required' : 'Optional',
      detail: required ? 'Buyers must pick a value before they can add to cart.' : 'Buyers can skip this and keep the original look.' });
    next.required = required;
  }
  const helpRequest = /\bhelp text\b/.test(normalized);
  const helpText = text.match(/(?:help text\s*(?:to|say|:)|use this\s*:?)\s*["“]?(.+?)["”]?$/i)?.[1]?.trim();
  if (helpRequest || (/\buse this\b/.test(normalized) && helpText)) {
    next.help = helpText || (option.id === genderOption.id ? suggestedHelp : `Choose ${option.label.toLowerCase()} to see it on your artwork.`);
    changes.push({ label: 'Help text', from: option.help || 'None', to: next.help });
  }
  const defaultRequest = /\bdefault\b|\bstart with\b|\bpreselect\b/.test(normalized);
  const values = [...option.swatches].sort((left, right) => right.value.length - left.value.length);
  const defaultPhrase = normalized.match(/(?:default(?: to| is)?|start with|preselect) (.+)/)?.[1];
  const mentions = (phrase: string, value: string) => ` ${phrase.replace(/[^\w ]/g, ' ')} `.includes(` ${value.toLowerCase()} `);
  const requestedDefault = values.find(({ value }) => defaultPhrase && mentions(defaultPhrase, value))
    ?? values.find(({ value }) => mentions(normalized.split(/\band\b/)[0], value));
  if (defaultRequest && requestedDefault) {
    next.defaultIndex = option.swatches.findIndex(({ value }) => value === requestedDefault.value);
    changes.push({ label: 'Default value', from: option.swatches[option.defaultIndex]?.value ?? 'None',
      to: option.swatches[next.defaultIndex].value });
  }
  const first = values.find(({ value }) => /\b(?:put|move|show|order)\b/.test(normalized) && normalized.includes(`${value.toLowerCase()} first`))?.value;
  if (first) {
    const defaultValue = next.swatches[next.defaultIndex]?.value;
    next.swatches = [...option.swatches].sort((a, b) =>
      Number(b.value === first) - Number(a.value === first));
    next.defaultIndex = next.swatches.findIndex(({ value }) => value === defaultValue);
    changes.push({ label: 'Swatch order', from: option.swatches.map(({ value }) => value).join(', '), to: next.swatches.map(({ value }) => value).join(', ') });
  }
  if (!saved.includes(option.id) && (changes.length || first)) {
    return { type: 'proposal', option: next, intro: first ? `I moved ${first} to the front. Better?` : 'Here’s the updated option. What do you think?' };
  }
  if (defaultRequest && !requestedDefault) return {
    type: 'settings', option, changes: [], action: 'Set as default', pickDefault: true,
    intro: 'Fun part! Which one should buyers see first?',
  };
  if (!changes.length) return;
  const [change] = changes;
  const action = changes.length > 1 ? `Save ${changes.length} changes` : ({
    'Option label': 'Rename', Required: required ? 'Make required' : 'Make optional', 'Help text': option.help ? 'Save help text' : 'Add help text',
    'Default value': 'Set as default', 'Swatch order': 'Save order',
  })[change.label] ?? 'Save';
  const intro = changes.length > 1 ? `On it! Here are your ${changes.length} changes:` : ({
    'Option label': 'Ooh, that’s shorter! Here’s the new title:',
    Required: required ? 'Good call! That way nobody forgets to pick one.' : 'No problem! Buyers can skip it then.',
    'Help text': 'Sure! I wrote one for you. How does this sound?',
    'Default value': 'Here’s the new default.',
  })[change.label] ?? 'Here’s the change for you to review.';
  return { type: 'settings', option: next, changes, action, intro };
}

export const batchOptions = (ids: OptionId[]) => ids.flatMap((id) => options.filter((option) => option.id === id));
