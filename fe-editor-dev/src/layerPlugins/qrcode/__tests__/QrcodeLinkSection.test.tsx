import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_QRCODE_CONFIG,
  cloneQrcodeConfig,
} from '@makeit-pod/core/artwork/layers/qrcode/defaults';
import QrcodeLinkSection from '../ui/panel/QrcodeLinkSection';

const toast = vi.hoisted(() => ({ success: vi.fn(), danger: vi.fn(), warn: vi.fn() }));
vi.mock('@/components/system/Toast/Toast', () => ({ default: toast, toast }));

function renderSection(config = cloneQrcodeConfig(DEFAULT_QRCODE_CONFIG)) {
  const onGenerate = vi.fn();
  render(<QrcodeLinkSection config={config} onGenerate={onGenerate} />);
  const input = screen.getByRole('textbox', { name: 'Link' });
  const type = (value: string) => fireEvent.change(input, { target: { value } });
  const blur = () => fireEvent.blur(input);
  return { onGenerate, input, type, blur };
}

beforeEach(() => vi.clearAllMocks());

describe('QrcodeLinkSection', () => {
  it('has no Generate button', () => {
    renderSection();
    expect(screen.queryByRole('button', { name: 'Generate QR' })).toBeNull();
  });

  it('edits only the draft while typing, and encodes it on blur', () => {
    const { onGenerate, type, blur } = renderSection();
    type('  kenh14.vn  ');
    expect(onGenerate).not.toHaveBeenCalled();

    blur();
    expect(onGenerate).toHaveBeenCalledWith('kenh14.vn');
    expect(toast.success).toHaveBeenCalledWith('Generated successfully');
  });

  it('generates on Enter', () => {
    const { onGenerate, input, type } = renderSection();
    type('https://a.b');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onGenerate).toHaveBeenCalledWith('https://a.b');
  });

  it('does nothing when the link is unchanged', () => {
    const { onGenerate, blur } = renderSection();
    blur();
    expect(onGenerate).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('reports a failed generation for empty text and leaves the code unchanged', () => {
    const { onGenerate, type, blur } = renderSection();
    type('   ');
    blur();
    expect(onGenerate).not.toHaveBeenCalled();
    expect(toast.danger).toHaveBeenCalledWith('Generation failed', expect.any(String));
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('reports a rejected draft once when Enter is followed by blur', () => {
    const { input, type, blur } = renderSection();
    type('   ');
    fireEvent.keyDown(input, { key: 'Enter' });
    blur();
    expect(toast.danger).toHaveBeenCalledTimes(1);

    type('  ');
    blur();
    expect(toast.danger).toHaveBeenCalledTimes(2);
  });

  it('checks the link at level H while buyers may add a logo', () => {
    const config = cloneQrcodeConfig(DEFAULT_QRCODE_CONFIG);
    config.personalize = { enabled: true, link: false, uploadImage: true };
    const { onGenerate, type, blur } = renderSection(config);
    // 1500 UTF-8 bytes: fits level M (2331) but not H (1273).
    type('ệ'.repeat(500));
    blur();
    expect(onGenerate).not.toHaveBeenCalled();
    expect(toast.danger).toHaveBeenCalledWith('Generation failed', expect.any(String));
  });
});
