import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { patchCharacterTags } from '@/hooks/character/patchCharacterLists';
import { characterFolderQueryKey } from '@/hooks/character/useCharacterFolder';
import type { TagRecord } from '@/types/library.types';

const tag = (id: number, name: string) => ({ id, name }) as TagRecord;

describe('patchCharacterTags', () => {
  it('writes the stored tags into the root list and the folder record, without a request', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(['characters', 'list', 'root', {}], {
      pages: [
        {
          items: [
            { id: 4, type: 'FOLDER', tags: [] },
            { id: 4, type: 'CHARACTER', tags: [] },
          ],
        },
      ],
      pageParams: [1],
    });
    queryClient.setQueryData(characterFolderQueryKey(4), { id: 4, type: 'FOLDER', tags: [] });

    patchCharacterTags(queryClient, { id: 4, type: 'FOLDER' }, [tag(1, 'Hero')]);

    const list = queryClient.getQueryData<{
      pages: Array<{ items: Array<{ tags: TagRecord[] }> }>;
    }>(['characters', 'list', 'root', {}]);
    expect(list?.pages[0].items.map((entry) => entry.tags.length)).toEqual([1, 0]);
    expect(
      queryClient.getQueryData<{ tags: TagRecord[] }>(characterFolderQueryKey(4))?.tags,
    ).toEqual([tag(1, 'Hero')]);
  });

  it('leaves the folder record alone when a character is tagged', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(characterFolderQueryKey(4), { id: 4, type: 'FOLDER', tags: [] });

    patchCharacterTags(queryClient, { id: 4, type: 'CHARACTER' }, [tag(1, 'Hero')]);

    expect(
      queryClient.getQueryData<{ tags: TagRecord[] }>(characterFolderQueryKey(4))?.tags,
    ).toEqual([]);
  });
});
