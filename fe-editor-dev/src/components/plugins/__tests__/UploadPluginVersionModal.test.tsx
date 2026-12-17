import { createHash } from 'node:crypto';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const uploadPluginVersion = vi.hoisted(() => vi.fn());
vi.mock('@/lib/services/runtimePlugin.service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/services/runtimePlugin.service')>()),
  uploadPluginVersion,
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), danger: vi.fn() }));
vi.mock('@/components/system/Toast/Toast', () => ({ default: toast }));

const { default: UploadPluginVersionModal } = await import('../UploadPluginVersionModal');

const BUNDLE = 'var plugin = { bake: function () { return null; } };';
const sha256 = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex');
const manifestJson = (overrides: Record<string, unknown> = {}) =>
  JSON.stringify({
    id: 'acme.badge',
    version: '1.2.0',
    protocol: 1,
    type: 'ACME_BADGE',
    name: 'Badge',
    defaultSize: { width: 240, height: 240 },
    defaults: { label: 'Hi' },
    propsSchema: {
      type: 'object',
      required: ['label'],
      properties: { label: { type: 'string', title: 'Label' } },
    },
    bundle: { sha256: sha256(BUNDLE) },
    ...overrides,
  });

const manifestFile = (text = manifestJson()) => new File([text], 'manifest.json');
const bundleFile = (code = BUNDLE) => new File([code], 'plugin.js');

function renderModal({ applyAccept = true } = {}) {
  const onClose = vi.fn();
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const user = userEvent.setup({ applyAccept });
  render(
    <QueryClientProvider client={queryClient}>
      <UploadPluginVersionModal isOpen onClose={onClose} />
    </QueryClientProvider>,
  );
  return { user, onClose };
}

const uploadButton = () => screen.getByRole('button', { name: 'Upload' });

beforeEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe('UploadPluginVersionModal', () => {
  it('keeps Upload disabled until a manifest and a bundle are chosen', async () => {
    const { user } = renderModal();
    expect(uploadButton()).toBeDisabled();

    await user.upload(screen.getByLabelText('Manifest file'), manifestFile());
    expect(uploadButton()).toBeDisabled();

    await user.upload(screen.getByLabelText('Bundle file'), bundleFile());
    expect(uploadButton()).toBeEnabled();
  });

  it('refuses a bundle that is not a .js file as soon as it is picked', async () => {
    // A browser's picker can still be told "All files", so the accept filter is not relied on.
    const { user } = renderModal({ applyAccept: false });

    await user.upload(screen.getByLabelText('Bundle file'), new File(['x'], 'plugin.txt'));

    expect(await screen.findByText(/Only JS files are supported/)).toBeInTheDocument();
    expect(uploadButton()).toBeDisabled();
  });

  it('shows a hash mismatch under the bundle and uploads nothing', async () => {
    const { user } = renderModal();
    await user.upload(screen.getByLabelText('Manifest file'), manifestFile());
    await user.upload(screen.getByLabelText('Bundle file'), bundleFile(`${BUNDLE}\n// edited`));

    await user.click(uploadButton());

    expect(await screen.findByText(/SHA-256 differs/)).toBeInTheDocument();
    expect(uploadPluginVersion).not.toHaveBeenCalled();
  });

  it('asks for the icon the manifest names', async () => {
    const { user } = renderModal();
    await user.upload(
      screen.getByLabelText('Manifest file'),
      manifestFile(manifestJson({ icon: 'icon.svg' })),
    );
    await user.upload(screen.getByLabelText('Bundle file'), bundleFile());

    await user.click(uploadButton());

    expect(await screen.findByText(/names the icon "icon.svg"/)).toBeInTheDocument();
    expect(uploadPluginVersion).not.toHaveBeenCalled();
  });

  it('uploads a valid version with the manifest text, then confirms and closes', async () => {
    uploadPluginVersion.mockResolvedValue({ pluginId: 'acme.badge', version: '1.2.0' });
    const { user, onClose } = renderModal();
    const bundle = bundleFile();
    await user.upload(screen.getByLabelText('Manifest file'), manifestFile());
    await user.upload(screen.getByLabelText('Bundle file'), bundle);

    await user.click(uploadButton());

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(uploadPluginVersion).toHaveBeenCalledWith(
      { manifestText: manifestJson(), bundle, icon: null },
      { signal: expect.any(AbortSignal) },
    );
    expect(toast.success).toHaveBeenCalledWith('acme.badge@1.2.0 uploaded', expect.any(String));
  });

  it('explains a version that already exists and stays open', async () => {
    uploadPluginVersion.mockRejectedValue({
      timestamp: '',
      statusCode: 409,
      error: 'Conflict',
      message: 'exists',
    });
    const { user, onClose } = renderModal();
    await user.upload(screen.getByLabelText('Manifest file'), manifestFile());
    await user.upload(screen.getByLabelText('Bundle file'), bundleFile());

    await user.click(uploadButton());

    expect(await screen.findByRole('alert')).toHaveTextContent(/already exists/);
    expect(onClose).not.toHaveBeenCalled();
    expect(uploadButton()).toBeEnabled();
  });

  it('aborts an upload in flight when closed', async () => {
    let signal: AbortSignal | undefined;
    uploadPluginVersion.mockImplementation((_upload, options) => {
      signal = options.signal;
      return new Promise(() => {});
    });
    const { user, onClose } = renderModal();
    await user.upload(screen.getByLabelText('Manifest file'), manifestFile());
    await user.upload(screen.getByLabelText('Bundle file'), bundleFile());
    await user.click(uploadButton());
    await waitFor(() => expect(signal).toBeDefined());

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(signal?.aborted).toBe(true);
    expect(onClose).toHaveBeenCalled();
  });

  it('recovers when the check itself fails (e.g. no WebCrypto on an http origin)', async () => {
    vi.spyOn(crypto.subtle, 'digest').mockRejectedValueOnce(new Error('insecure context'));
    const { user } = renderModal();
    await user.upload(screen.getByLabelText('Manifest file'), manifestFile());
    await user.upload(screen.getByLabelText('Bundle file'), bundleFile());

    await user.click(uploadButton());

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not be checked/);
    expect(uploadButton()).toBeEnabled();
    expect(uploadPluginVersion).not.toHaveBeenCalled();
  });

  it('uploads nothing when closed while the files are being checked', async () => {
    const realDigest = crypto.subtle.digest.bind(crypto.subtle);
    let finishDigest: () => void = () => {};
    vi.spyOn(crypto.subtle, 'digest').mockImplementationOnce(
      (algorithm, data) =>
        new Promise((resolve) => {
          finishDigest = () => void realDigest(algorithm, data).then(resolve);
        }),
    );
    const { user, onClose } = renderModal();
    await user.upload(screen.getByLabelText('Manifest file'), manifestFile());
    await user.upload(screen.getByLabelText('Bundle file'), bundleFile());
    await user.click(uploadButton());

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    finishDigest();

    expect(onClose).toHaveBeenCalledTimes(1);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(uploadPluginVersion).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
  });
});
