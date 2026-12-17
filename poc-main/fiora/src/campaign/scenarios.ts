import type { Scenario } from '../components/fiora-chat/compose/scenarios';
import { options, type CampaignOption } from './options';
import { conditionCommand } from './conditions';

export function reviewOption(option: CampaignOption): Scenario {
  const { id, label, layer, prompt } = option;
  if (option.kind === 'text') {
    return {
      id,
      title: label,
      user: prompt,
      events: [
        { at: 420, event: { type: 'lead', text: 'Ooh, a name field, lovely! Let me set it up with your rules.' } },
        { at: 1450, event: { type: 'step', status: 'Reading your rules…', title: 'Pick the field',
          detail: 'A name is one short line, so Text input fits.' } },
        { at: 2600, event: { type: 'step', status: 'Setting up the text field…', title: 'Apply your rules',
          detail: '12 characters, English letters and spaces only, no emojis.' } },
        { at: 3750, event: { type: 'step', status: 'Setting up the text field…', title: 'Keep the space bar working',
          detail: 'Trim text stays off, so a single space counts as “no text”.' } },
        { at: 4850, event: { type: 'answer', blocks: [{ type: 'custom', id }] } },
      ],
    };
  }
  return {
    id,
    title: label,
    user: prompt,
    events: [
      { at: 400, event: { type: 'lead', text: `I’ll find the ${layer.toLowerCase()} on the front page and prepare an option.` } },
      { at: 1400, event: {
        type: 'step', status: `Finding the ${layer.toLowerCase()}…`,
        title: `Find ${layer}`, detail: `${layer} is on the front page.`,
      } },
      { at: 2350, event: {
        type: 'step', status: 'Checking the available looks…',
        title: 'Read its images', detail: `${option.swatches.length} looks are available.`,
      } },
      { at: 3400, event: { type: 'answer', blocks: [{ type: 'custom', id }] } },
    ],
  };
}

export const reminder: Scenario = {
  id: 'confirm-option', title: 'Confirm the option', user: 'ok',
  events: [{ at: 350, event: {
    type: 'answer', blocks: [{ type: 'text', text: 'Almost there! Just click **Add option** and I’ll add it for you.' }],
  } }],
};

export function existingOption(option: CampaignOption): Scenario {
  return {
    id: `${option.id}-exists`, title: option.label, user: option.prompt,
    events: [{ at: 350, event: { type: 'answer', blocks: [{
      type: 'completion', text: `${option.label} is already on the front page.`,
      suggestions: [{ role: 'secondary', label: 'Preview as buyer', action: 'buyer-preview' }],
    }] } }],
  };
}

export const help: Scenario = {
  id: 'campaign-help', title: 'Campaign test commands', user: '/test',
  events: [{ at: 300, event: { type: 'answer', blocks: [{
    type: 'text', text: `Try ${[...options.map(({ id }) => `**/test ${id}**`), `**${conditionCommand}**`].join(', ')}.`,
  }] } }],
};

export function optionForMessage(text: string) {
  const normalized = text.trim().replaceAll('’', "'").toLowerCase();
  if (normalized.startsWith('/test')) {
    return options.find(({ id }) => normalized === `/test ${id}` ||
      (id === 'baby-name' && normalized === '/test text-review'));
  }
  return options.find(({ match }) => match.test(normalized));
}
