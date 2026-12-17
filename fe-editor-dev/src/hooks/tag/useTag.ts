'use client';

import { useQuery } from '@tanstack/react-query';
import { TAG_LIST_QUERY_KEY } from '@/hooks/tag/useTagList';
import { fetchTag } from '@/lib/services/tag.service';

export const tagDetailQueryKey = (id: number | string) => [
  TAG_LIST_QUERY_KEY,
  'detail',
  String(id),
];

export function useTag(id: number | string | null) {
  return useQuery({
    queryKey: tagDetailQueryKey(id ?? ''),
    queryFn: () => fetchTag(id as number | string),
    enabled: id !== null,
  });
}
