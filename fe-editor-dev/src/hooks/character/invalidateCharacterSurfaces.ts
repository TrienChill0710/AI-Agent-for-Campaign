import type { QueryClient } from '@tanstack/react-query';

export const CHARACTER_QUERY_KEY = 'characters';

export function invalidateCharacterSurfaces(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: [CHARACTER_QUERY_KEY] });
}
