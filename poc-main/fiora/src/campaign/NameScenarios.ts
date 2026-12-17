import type { GenderChange, GenderReply } from './GenderScenarios';
import type { NameOption } from './options';

export function nameRequest(text: string, option: NameOption, saved: boolean): GenderReply | undefined {
  const message = text.trim().replaceAll('’', "'");
  if (message.toLowerCase() === '/test baby-name-error') {
    return { type: 'proposal', option, intro: 'Here’s your name field, set up with your rules.', fail: true };
  }
  const next = { ...option };
  const changes: GenderChange[] = [];
  let intro = 'Here are the settings for your name field:';
  let action = 'Save changes';
  const label = message.match(/(?:call it|rename .*? to|change (?:the )?label to)\s+(.+?)(?=,|\s+and\s+|[.!]?$)/i)?.[1];
  if (label) {
    next.label = label;
    changes.push({ label: 'Option label', from: option.label, to: label });
    action = 'Rename';
  }
  const limit = message.match(/\b([1-9]\d{0,2})\s*characters?\b/i);
  if (limit) {
    next.maxLength = Number(limit[1]);
    changes.push({ label: 'Max length', from: String(option.maxLength), to: limit[1],
      detail: `Buyers can type up to ${limit[1]} characters.` });
    intro = 'Sure! A little more room for longer names:';
    action = 'Change limit';
  }
  if (/\bcapitali[sz](?:e|ation)\b/i.test(message)) {
    next.capitalize = !/\b(?:no|stop|disable|turn off)\b/i.test(message);
    changes.push({ label: 'Capitalization', from: option.capitalize ? 'Aa' : 'None', to: next.capitalize ? 'Aa' : 'None',
      detail: next.capitalize ? '“emma rose” becomes “Emma Rose”.' : undefined });
    intro = 'Good idea! Here’s how the names will look:';
    action = 'Capitalize names';
  }
  const copy = message.match(/\bplaceholder\s+(?:to|as|say)\s+(.+?)(?=\s+and\s+|[.!]?$)/i)?.[1]?.replace(/^["“]|["”]$/g, '');
  if (copy) {
    next.placeholder = copy;
    changes.push({ label: 'Placeholder', from: option.placeholder ?? 'Type here', to: copy });
    intro = 'Ooh, nice! Here are the new words:';
    action = 'Save placeholder';
  }
  if (/\bhelp text\b/i.test(message)) {
    next.help = message.match(/\bhelp text\s*(?:to|:|say)\s*["“]?(.+?)["”]?$/i)?.[1]
      ?? 'English letters only, no emojis. Want it blank? Just press the space bar.';
    changes.push({ label: 'Help text', from: 'Current', to: 'Updated', detail: next.help });
  }
  if (/\b(?:use|allow|enable|accept|include)\s+(?:buyers\s+to\s+use\s+)?emojis?\b/i.test(message) && !/\bno emojis\b/i.test(message)) {
    next.allowEmoji = true;
    next.help = option.trim ? 'Emojis are welcome!' : 'Emojis are welcome! Want it blank? Press the space bar.';
    changes.push({ label: 'Allow emojis', from: option.allowEmoji ? 'On' : 'Off', to: 'On' },
      { label: 'Restrict input', from: option.allowEmoji ? 'No limit' : 'English only', to: 'No limit',
        detail: 'The English-only rule would block emojis.' },
      { label: 'Help text', from: 'Current', to: 'Updated', detail: next.help });
    intro = 'Happy to! Emojis need two more tweaks, so I lined them up:';
  }
  if (/\b(?:longer (?:message|text) box|text area|more room)\b/i.test(message)) {
    next.multiline = true;
    if (!limit) next.maxLength = Math.max(option.maxLength, 50);
    changes.push({ label: 'Field type', from: 'Text input', to: 'Text area' });
    action = 'Use text area';
  }
  if (/\btrim\b/i.test(message) && !/\b(?:keep|off|single space)\b/i.test(message) && !option.trim) {
    next.trim = true;
    next.help = next.allowEmoji ? 'Emojis are welcome!' : 'Please use standard English only and exclude emojis.';
    return { type: 'settings', option: next, changes, intro: 'Hmm, careful with this one!',
      action: 'Turn it on anyway', warning: { title: 'This would remove the blank option',
        body: 'A single space means “no text” right now. Trimming turns it into an empty name, so buyers couldn’t leave it blank.',
        cancel: 'Keep it off' } };
  }
  if (changes.length === 1 && label && !saved) {
    return { type: 'proposal', option: next, intro: 'Love it! Short and sweet. Better?' };
  }
  const uniqueChanges = [...new Map(changes.map((change) => [change.label, change])).values()];
  if (!uniqueChanges.length) return;
  return { type: 'settings', option: next, changes: uniqueChanges, intro,
    action: uniqueChanges.length > 1 ? `Save ${uniqueChanges.length} changes` : action };
}
