import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { signedFile } from '@/test-utils/uploadFiles';

vi.mock('@/hooks/useCurrentUser', () => ({
  useCurrentUser: () => ({ shopId: 7, shopName: 'acme', initials: 'AC', isLoading: false }),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), danger: vi.fn() }));
vi.mock('@/components/system/Toast/Toast', () => ({ default: toast }));

const { default: PluginRequestModal } = await import('../PluginRequestModal');
const { localPluginRequestApi } = await import('@/lib/services/pluginRequest.service');

const DESCRIPTION = 'Draws the night sky for a date and place the buyer picks.';

function renderModal() {
  const onClose = vi.fn();
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const user = userEvent.setup();
  render(
    <QueryClientProvider client={queryClient}>
      <PluginRequestModal isOpen onClose={onClose} />
    </QueryClientProvider>,
  );
  return { user, onClose };
}

const submit = () => screen.getByRole('button', { name: 'Send request' });
const stored = () => localPluginRequestApi(window.localStorage, 7).list();

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
});

describe('PluginRequestModal', () => {
  it('requires a name and a description', async () => {
    const { user } = renderModal();

    await user.click(submit());

    expect(await screen.findByText('Name is required')).toBeInTheDocument();
    expect(screen.getByText('Describe what the plugin should do')).toBeInTheDocument();
    await expect(stored()).resolves.toEqual([]);
  });

  it('asks for a name of at least 3 characters', async () => {
    const { user } = renderModal();
    await user.type(screen.getByLabelText('Name'), 'St');
    await user.type(screen.getByLabelText('What should it do?'), DESCRIPTION);

    await user.click(submit());

    expect(await screen.findByText('Use at least 3 characters')).toBeInTheDocument();
  });

  it('asks for a description of at least 20 characters', async () => {
    const { user } = renderModal();
    await user.type(screen.getByLabelText('Name'), 'Star map');
    await user.type(screen.getByLabelText('What should it do?'), 'Sky');

    await user.click(submit());

    expect(await screen.findByText('Use at least 20 characters')).toBeInTheDocument();
  });

  it('sends the request, confirms and closes', async () => {
    const { user, onClose } = renderModal();
    await user.type(screen.getByLabelText('Name'), 'Star map');
    await user.type(screen.getByLabelText('What should it do?'), DESCRIPTION);
    await user.type(screen.getByLabelText('What should buyers be able to change?'), 'Date, city');

    await user.click(submit());

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(toast.success).toHaveBeenCalledWith('Request sent', expect.any(String));
    await expect(stored()).resolves.toMatchObject([
      {
        name: 'Star map',
        description: DESCRIPTION,
        usedFor: 'artwork_element',
        buyerControls: 'Date, city',
        status: 'submitted',
      },
    ]);
  });

  it('attaches up to 5 reference images and keeps their names', async () => {
    const { user, onClose } = renderModal();
    await user.type(screen.getByLabelText('Name'), 'Star map');
    await user.type(screen.getByLabelText('What should it do?'), DESCRIPTION);
    await user.upload(screen.getByLabelText('Reference images'), [
      signedFile('sky.png'),
      signedFile('poster.jpg'),
    ]);
    await user.click(screen.getByRole('button', { name: 'Remove poster.jpg' }));

    await user.click(submit());

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    const [request] = await stored();
    expect(request.referenceImages).toEqual([{ fileName: 'sky.png', url: null }]);
  });

  it('refuses a sixth reference image', async () => {
    const { user } = renderModal();

    await user.upload(
      screen.getByLabelText('Reference images'),
      ['a', 'b', 'c', 'd', 'e', 'f'].map((name) => signedFile(`${name}.png`)),
    );

    expect(await screen.findByText(/up to 5 images/)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(5);
  });

  it('refuses a reference image that is not PNG, JPG or WebP', async () => {
    const user = userEvent.setup({ applyAccept: false });
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <PluginRequestModal isOpen onClose={vi.fn()} />
      </QueryClientProvider>,
    );

    await user.upload(screen.getByLabelText('Reference images'), signedFile('logo.svg'));

    expect(await screen.findByText(/logo\.svg: Only PNG, JPG, and WEBP/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove logo.svg' })).not.toBeInTheDocument();
  });
});
