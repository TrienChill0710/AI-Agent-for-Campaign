import { describe, expect, it } from 'vitest';
import { describeScope } from '@/constants/partnerAuthorize.constant';

describe('describeScope', () => {
  it.each([
    ['shop:read', 'View your shop details'],
    ['libraries:read', 'View your asset libraries'],
    ['libraries:write', 'Change your asset libraries'],
    ['shop:*', 'View and change your shop details'],
    ['*', 'Full access to your shop'],
    ['orders:read', 'View orders'],
    ['odd', 'odd'],
  ])('%s → %s', (scope, words) => {
    expect(describeScope(scope)).toBe(words);
  });
});
