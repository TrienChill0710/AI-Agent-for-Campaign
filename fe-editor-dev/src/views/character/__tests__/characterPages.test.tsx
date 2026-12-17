import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DeleteModal from '@/components/modal/DeleteModal';
import CharacterFolderView from '@/views/character/CharacterFolderView';
import CharacterView from '@/views/character/CharacterView';
import { createFakeCharacterApi } from '@/views/character/__tests__/fakeCharacterApi';

const { toastDanger, push } = vi.hoisted(() => ({
  toastDanger: vi.fn(),
  push: vi.fn(),
}));

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: toastDanger, success: vi.fn(), warn: vi.fn() },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/assets/character',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('next/image', () => ({
  // biome-ignore lint/performance/noImgElement: a stand-in for next/image in tests
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

class IdleObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

let api: ReturnType<typeof createFakeCharacterApi>;

beforeEach(() => {
  api = createFakeCharacterApi();
  vi.stubGlobal('fetch', api.fetch);
  vi.stubGlobal('IntersectionObserver', IdleObserver);
  toastDanger.mockReset();
  push.mockReset();
  URL.createObjectURL = vi.fn(() => 'blob:picked');
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => vi.unstubAllGlobals());

function renderPage(page: ReactNode) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      {page}
      <DeleteModal />
    </QueryClientProvider>,
  );
}

const calls = (method: string, path: string) =>
  api.calls.filter((call) => call.method === method && call.path === path);

const openMenu = async (name: string) =>
  userEvent.click(await screen.findByRole('button', { name: `Actions for ${name}` }));
const pick = async (label: string) =>
  userEvent.click(await screen.findByRole('menuitem', { name: label }));
const typeName = async (name: string) => {
  const field = await screen.findByPlaceholderText('Enter name...');
  await userEvent.clear(field);
  await userEvent.type(field, `${name}{Enter}`);
};
const confirmDelete = async () => {
  const dialog = await screen.findByRole('dialog');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
};

describe('character root page', () => {
  it('lists folders and loose characters, even when their ids match', async () => {
    api.addFolder('Mystic Grove', [], 5);
    api.addCharacter('Warrior', null, 5);
    renderPage(<CharacterView />);

    expect(await screen.findByText('Mystic Grove')).toBeInTheDocument();
    expect(screen.getByText('Warrior')).toBeInTheDocument();
    expect(calls('GET', '/api/characters/list')[0].query).toEqual({
      page: '1',
      limit: '20',
      orderBy: 'createdAt',
      orderDirection: 'DESC',
    });
  });

  it('opens a folder on its own record id', async () => {
    api.addFolder('Mystic Grove', [], 5);
    renderPage(<CharacterView />);

    // Folder cards are links now; the card forwards clicks to this one (AssetCard.test).
    expect(await screen.findByRole('link', { name: 'Mystic Grove' })).toHaveAttribute(
      'href',
      '/assets/character/5',
    );
  });

  it('opens a folder as soon as it is created', async () => {
    renderPage(<CharacterView />);

    await userEvent.click(await screen.findByRole('button', { name: /add/i }));
    await userEvent.keyboard('{Enter}');

    await waitFor(() => expect(api.folderNames()).toEqual(['Untitled folder']));
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(expect.stringMatching(/^\/assets\/character\/\d+$/)),
    );
    expect(calls('GET', '/api/characters/list')).toHaveLength(1);
  });

  it('renames a folder and a character through their own endpoints', async () => {
    const folderId = api.addFolder('Mystic Grove');
    const characterId = api.addCharacter('Warrior');
    renderPage(<CharacterView />);

    await openMenu('Mystic Grove');
    await pick('Rename');
    await typeName('Sunrise Tales');
    expect(await screen.findByText('Sunrise Tales')).toBeInTheDocument();

    await openMenu('Warrior');
    await pick('Rename');
    await typeName('Warrior Prime');
    expect(await screen.findByText('Warrior Prime')).toBeInTheDocument();

    expect(calls('PUT', `/api/characters/folder/update/${folderId}`)[0].body).toEqual({
      name: 'Sunrise Tales',
    });
    expect(calls('PUT', `/api/characters/update/${characterId}`)[0].body).toEqual({
      name: 'Warrior Prime',
    });
  });

  it('duplicates a character and a folder', async () => {
    api.addFolder('Mystic Grove');
    const characterId = api.addCharacter('Warrior');
    renderPage(<CharacterView />);

    await openMenu('Warrior');
    await pick('Duplicate');
    expect(await screen.findByText('Warrior (copy)')).toBeInTheDocument();
    expect(calls('POST', '/api/characters/duplicate')[0].body).toEqual({ ids: [characterId] });

    await openMenu('Mystic Grove');
    await pick('Duplicate');
    expect(await screen.findByText('Mystic Grove (copy)')).toBeInTheDocument();
  });

  it('deletes a folder together with the characters inside it', async () => {
    const folderId = api.addFolder('Mystic Grove');
    api.addCharacter('Mage', folderId);
    renderPage(<CharacterView />);

    await openMenu('Mystic Grove');
    await pick('Delete');
    expect(await screen.findByText(/Characters inside a deleted folder/)).toBeInTheDocument();
    await confirmDelete();

    await waitFor(() => expect(api.folderNames()).toEqual([]));
    expect(api.namesIn(folderId)).toEqual([]);
    expect(calls('DELETE', '/api/characters/folder/delete')[0].body).toEqual({
      ids: [folderId],
    });
    await waitFor(() => expect(screen.queryByText('Mystic Grove')).toBeNull());
  });

  it('moves a loose character into a folder', async () => {
    const folderId = api.addFolder('Mystic Grove');
    const characterId = api.addCharacter('Warrior');
    renderPage(<CharacterView />);

    await openMenu('Warrior');
    await pick('Move');
    await userEvent.click(await screen.findByRole('button', { name: /Mystic Grove/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Move to Folder' }));

    await waitFor(() => expect(api.namesIn(folderId)).toEqual(['Warrior']));
    expect(calls('POST', '/api/characters/move-to-folder')[0].body).toEqual({
      characterIds: [characterId],
      folderId,
    });
    await waitFor(() => expect(screen.queryByText('Warrior')).toBeNull());
  });

  it('opens a character in the info panel from a click on its picture', async () => {
    api.addCharacter('Warrior');
    renderPage(<CharacterView />);
    const picture = (await screen.findByRole('checkbox', { name: 'Select Warrior' })).closest(
      '.aspect-square',
    ) as HTMLElement;

    await userEvent.click(picture);

    expect(await screen.findByDisplayValue('Warrior')).toBeInTheDocument();
  });

  it('shows dates and saves a new tag from the info panel', async () => {
    const characterId = api.addCharacter('Warrior');
    renderPage(<CharacterView />);

    await openMenu('Warrior');
    await pick('View information');
    expect(
      await screen.findAllByText(new Date('2026-09-21T04:04:27.000Z').toLocaleDateString()),
    ).toHaveLength(2);

    await userEvent.click(screen.getByRole('button', { name: 'Add tag' }));
    await userEvent.type(screen.getByPlaceholderText('Search for an option'), 'Hero');
    await userEvent.click(await screen.findByRole('button', { name: /Create/ }));

    await waitFor(() =>
      expect(api.character(characterId)?.tags.map((tag) => tag.name)).toEqual(['Hero']),
    );
    expect(calls('POST', `/api/characters/add-tags/${characterId}`)[0].body).toEqual({
      tagIds: [],
      tagName: 'Hero',
    });
    expect(await screen.findByText('Hero')).toBeInTheDocument();
  });

  it('offers no thumbnail change for a character', async () => {
    api.addCharacter('Warrior');
    renderPage(<CharacterView />);

    await openMenu('Warrior');
    expect(await screen.findByRole('menuitem', { name: 'Delete' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Change thumbnail' })).toBeNull();
  });

  it('asks the API to sort by name', async () => {
    api.addCharacter('Zed');
    api.addCharacter('Ann');
    renderPage(<CharacterView />);
    await screen.findByText('Zed');

    await userEvent.click(screen.getByRole('button', { name: /Sort|None/ }));
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Name (A → Z)' }));

    await waitFor(() =>
      expect(calls('GET', '/api/characters/list').at(-1)?.query).toMatchObject({
        orderBy: 'name',
        orderDirection: 'ASC',
      }),
    );
  });

  it('searches the root through the API', async () => {
    api.addFolder('Warriors Guild');
    api.addCharacter('Warrior');
    api.addCharacter('Mage');
    renderPage(<CharacterView />);
    await screen.findByText('Mage');

    await userEvent.type(screen.getByRole('searchbox'), 'war');

    await waitFor(() =>
      expect(calls('GET', '/api/characters/list').some((call) => call.query.search === 'war')).toBe(
        true,
      ),
    );
  });
});

describe('character folder page', () => {
  it('lists the characters inside under the folder name', async () => {
    const folderId = api.addFolder('Mystic Grove');
    api.addCharacter('Mage', folderId);
    api.addCharacter('Warrior');
    renderPage(<CharacterFolderView folderId={String(folderId)} />);

    expect(await screen.findByText('Mage')).toBeInTheDocument();
    expect(await screen.findByText('Mystic Grove')).toBeInTheDocument();
    expect(screen.queryByText('Warrior')).toBeNull();
  });

  it('sends a character back to the root', async () => {
    const folderId = api.addFolder('Mystic Grove');
    const characterId = api.addCharacter('Mage', folderId);
    renderPage(<CharacterFolderView folderId={String(folderId)} />);

    await openMenu('Mage');
    await pick('Move');
    await userEvent.click(await screen.findByRole('button', { name: /Home/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Move to Folder' }));

    await waitFor(() => expect(api.namesIn(null)).toEqual(['Mage']));
    expect(calls('POST', '/api/characters/remove-from-folder')[0].body).toEqual({
      characterIds: [characterId],
    });
  });

  // US-13K Frame 158: Info with nothing picked shows the folder, its characters as Elements.
  it('shows the folder with its characters as elements when Info opens', async () => {
    const folderId = api.addFolder('Mystic Grove');
    api.addCharacter('Mage', folderId);
    api.addCharacter('Healer', folderId);
    renderPage(<CharacterFolderView folderId={String(folderId)} />);

    await screen.findByText('Mage');
    await userEvent.click(screen.getByRole('button', { name: 'Info' }));

    expect(await screen.findByRole('button', { name: 'Show Mage' })).toBeInTheDocument();
    // The category rail also says "Elements"; the panel adds a second one.
    expect(screen.getAllByText('Elements')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Show Healer' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete folder' })).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveValue('Mystic Grove');
  });

  it('deletes a character from the info panel', async () => {
    const folderId = api.addFolder('Mystic Grove');
    const characterId = api.addCharacter('Mage', folderId);
    renderPage(<CharacterFolderView folderId={String(folderId)} />);

    await openMenu('Mage');
    await pick('View information');
    await userEvent.click(await screen.findByRole('button', { name: 'Delete character' }));
    await confirmDelete();

    await waitFor(() => expect(api.namesIn(folderId)).toEqual([]));
    expect(calls('DELETE', '/api/characters/delete')[0].body).toEqual({ ids: [characterId] });
  });
});
