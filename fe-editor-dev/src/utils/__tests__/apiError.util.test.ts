import { describe, expect, it } from 'vitest';
import { apiErrorMessage } from '@/utils/apiError.util';

const FALLBACK = 'Save failed. Please try again.';

/**
 * Message priority when the backend rejects a request:
 * details[].message → message → fallback text.
 */
describe('apiErrorMessage', () => {
  it('prefers the first details entry that carries a message', () => {
    const error = {
      statusCode: 400,
      message: 'generic message',
      details: [{ field: 'name', message: 'Name is required' }],
    };
    expect(apiErrorMessage(error, FALLBACK)).toBe('Name is required');
  });

  it('skips detail entries without a message', () => {
    const error = {
      statusCode: 422,
      message: 'Validation failed',
      details: [{ field: 'name' }, { field: 'x', message: 'X is invalid' }],
    };
    expect(apiErrorMessage(error, FALLBACK)).toBe('X is invalid');
  });

  it('falls back to message when there are no details', () => {
    const error = { statusCode: 500, message: 'Upstream exploded' };
    expect(apiErrorMessage(error, FALLBACK)).toBe('Upstream exploded');
  });

  it('falls back to the default text when the error has no message either', () => {
    const error = { statusCode: 500 };
    expect(apiErrorMessage(error, FALLBACK)).toBe(FALLBACK);
  });

  it('returns the fallback for anything that is not an API error', () => {
    expect(apiErrorMessage(new Error('boom'), FALLBACK)).toBe(FALLBACK);
    expect(apiErrorMessage('plain string', FALLBACK)).toBe(FALLBACK);
    expect(apiErrorMessage(undefined, FALLBACK)).toBe(FALLBACK);
  });
});
