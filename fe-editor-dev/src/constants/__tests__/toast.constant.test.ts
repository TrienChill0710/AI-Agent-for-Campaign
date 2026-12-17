import { describe, expect, it } from 'vitest';
import { MUTATION_MESSAGE } from '@/constants/toast.constant';
import { FioraMutationKey } from '@/enums/fiora.enum';

describe('MUTATION_MESSAGE — Fiora link (P05)', () => {
  it('Disconnect: its own "Disconnected with Fiora" toast replaces the generic success toast', () => {
    expect(MUTATION_MESSAGE.NO_SHOW_MESSAGE_SUCCESS[FioraMutationKey.DISCONNECT]).toBe(true);
    // Errors still reach the user through the global error toast.
    expect(MUTATION_MESSAGE.NO_SHOW_MESSAGE_ERROR[FioraMutationKey.DISCONNECT]).toBeUndefined();
  });
});
