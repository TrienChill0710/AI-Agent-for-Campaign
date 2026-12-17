import { describe, expect, it } from 'vitest';
import { conditionRequest, conditionVisible, genderRules, mergeConditions } from './conditions';
import { genderRequest } from './GenderScenarios';
import { nameRequest } from './NameScenarios';
import { nameOption, options } from './options';

describe('campaign follow-up scenarios', () => {
  it.each(['skin-color', 'boy-hair', 'girl-hair'])('compares styles and changes the default for %s', (id) => {
    const option = options.find((item) => item.id === id);
    if (option?.kind !== 'swatch') throw new Error('Expected a swatch option');
    expect(genderRequest('Show me other looks', option, [], true)?.type).toBe('styles');
    const namesRequest = id === 'skin-color' ? 'Just show the tone names' : 'Just show the style names';
    expect(genderRequest(namesRequest, option, [], true)).toMatchObject({
      type: 'proposal', option: { style: 'Text swatch' },
    });
    const missingRequest = id === 'skin-color' ? 'Add a deeper skin tone too' : 'Add a red hair style too';
    expect(genderRequest(missingRequest, option, [], true)).toMatchObject({ type: 'missing-look' });
    const value = option.swatches[0].value;
    expect(genderRequest(`Start with ${value}`, option, [option.id], true)).toMatchObject({
      type: 'settings', option: { defaultIndex: 0 },
    });
  });

  it('proposes the related emoji changes and warns about removing the blank-name behavior', () => {
    expect(nameRequest('Let buyers use emojis too', nameOption, true)).toMatchObject({
      action: 'Save 3 changes', option: { allowEmoji: true },
    });
    expect(nameRequest('Trim extra spaces from names', nameOption, true)).toMatchObject({
      warning: { cancel: 'Keep it off' }, option: { trim: true },
    });
  });

  it('applies AND and OR with the selected values and uses saved rules to detect a loop', () => {
    const and = conditionRequest('Show boy hair style when the gender is boy and the skin color is dark', []);
    if (!and) throw new Error('Expected a condition');
    const or = conditionRequest('Make it either one', [], and);
    if (!or) throw new Error('Expected a revised condition');
    const values = { 'baby-gender': 'Boy', 'skin-color': 'Light' } as const;
    expect(conditionVisible('boy-hair', and.rules, values)).toBe(false);
    expect(conditionVisible('boy-hair', or.rules, values)).toBe(true);
    expect(conditionRequest("Show Choose Baby's Gender only when Boy hair style is Auburn", genderRules))
      .toMatchObject({ warning: { title: 'That would make a loop' } });
  });

  it('replaces only the targeted rules and clears dependencies when the source is removed', () => {
    const draft = conditionRequest('Show baby’s name only for girls', genderRules);
    if (!draft) throw new Error('Expected a replacement');
    expect(draft.warning?.confirm).toBe('Replace rule');
    const rules = mergeConditions(genderRules, draft);
    expect(conditionVisible('baby-name', rules, { 'baby-gender': 'Boy' })).toBe(false);
    expect(conditionVisible('boy-hair', rules, { 'baby-gender': 'Boy' })).toBe(true);
    const removal = conditionRequest("Remove Choose Baby's Gender", rules);
    if (!removal) throw new Error('Expected a removal');
    expect(removal.warning?.title).toBe('4 options depend on this one');
    expect(mergeConditions(rules, removal)).toEqual([]);
  });
});
