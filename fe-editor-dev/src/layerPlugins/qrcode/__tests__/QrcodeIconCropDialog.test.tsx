import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { QrIconFrame } from '@makeit-pod/core/artwork/layers/qrcode/engine/qrcode.enum';
import {
  createDefaultQrIcon,
  createQrUploadIcon,
} from '@makeit-pod/core/artwork/layers/qrcode/icons';
import { unitPath } from '@makeit-pod/core/artwork/layers/qrcode/engine/qr-unit-path';
import { parseSvgFrameOutline, SvgFrameError } from '../ui/panel/iconCrop/parseSvgFrameOutline';
import QrcodeIconCropDialog from '../ui/panel/iconCrop/QrcodeIconCropDialog';
import QrcodeIconSection from '../ui/panel/QrcodeIconSection';

vi.mock('../ui/panel/iconPicker/QrcodeIconPicker', () => ({ default: () => null }));

const image = {
  src: 'https://cdn.example.com/media/logo.png',
  naturalWidth: 200,
  naturalHeight: 100,
};

describe('parseSvgFrameOutline', () => {
  it('fits the shapes of an SVG into the unit box', () => {
    const d = parseSvgFrameOutline(
      '<svg xmlns="http://www.w3.org/2000/svg"><rect x="10" y="20" width="40" height="20"/></svg>',
    );
    const points = unitPath(d).flatMap((c) => ('x' in c ? [c.x, c.y] : []));
    expect(Math.min(...points)).toBeCloseTo(0, 2);
    expect(Math.max(...points)).toBeCloseTo(1, 2);
  });

  it('copies only geometry into the page, never handlers, scripts or images', () => {
    const before = document.body.innerHTML;
    const onload = vi.fn();
    (window as unknown as { __svgOnload: () => void }).__svgOnload = onload;
    parseSvgFrameOutline(
      `<svg xmlns="http://www.w3.org/2000/svg" onload="window.__svgOnload()">
        <script>window.__svgOnload()</script>
        <image href="x" onerror="window.__svgOnload()"/>
        <path d="M0 0 L10 0 L10 10 Z" onclick="window.__svgOnload()"/>
      </svg>`,
    );
    expect(onload).not.toHaveBeenCalled();
    // The off-screen copy is removed again.
    expect(document.body.innerHTML).toBe(before);
  });

  it('refuses files without an outline', () => {
    expect(() => parseSvgFrameOutline('<svg xmlns="http://www.w3.org/2000/svg"/>')).toThrow(
      SvgFrameError,
    );
    expect(() => parseSvgFrameOutline('not svg')).toThrow(SvgFrameError);
  });

  it('refuses entity declarations, oversized files and non-finite shapes', () => {
    const svg = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
    expect(() =>
      parseSvgFrameOutline(
        `<!DOCTYPE svg [<!ENTITY a "x">]>${svg('<rect width="1" height="1"/>')}`,
      ),
    ).toThrow(SvgFrameError);
    expect(() => parseSvgFrameOutline(svg('<rect width="1" height="1"/>'.repeat(501)))).toThrow(
      /too detailed/,
    );
    expect(() =>
      parseSvgFrameOutline(
        svg(`${'<g>'.repeat(40)}<rect width="1" height="1"/>${'</g>'.repeat(40)}`),
      ),
    ).toThrow(/too detailed/);
    expect(() => parseSvgFrameOutline(svg('<path d="M0 0L1e999 0L1 1Z"/>'))).toThrow(SvgFrameError);
  });
});

describe('QrcodeIconCropDialog', () => {
  it('lists the design frames and saves the chosen one', () => {
    const onSave = vi.fn();
    render(
      <QrcodeIconCropDialog
        isOpen
        image={image}
        initialCrop={undefined}
        onCancel={vi.fn()}
        onSave={onSave}
      />,
    );
    expect(screen.getByText('Select frame')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Upload SVG/Vector' })).toBeTruthy();
    for (const label of ['Square', 'Squircle', 'Circle', 'Heart', 'Crown', 'Ticket']) {
      expect(screen.getByRole('button', { name: label })).toBeTruthy();
    }
    // A new crop starts square, showing the whole image.
    expect(screen.getByRole('button', { name: 'Square' }).getAttribute('aria-pressed')).toBe(
      'true',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Circle' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSave).toHaveBeenCalledWith({
      frame: QrIconFrame.CIRCLE,
      scale: 0.5,
      offsetX: 0,
      offsetY: 0,
    });
  });
});

describe('QrcodeIconSection Edit Icon', () => {
  const upload = createQrUploadIcon({
    name: 'Logo',
    ...image,
    artworkAssetId: 4,
    tintable: false,
    color: '#000000',
    opacity: 100,
  });

  it('offers Edit Icon for image icons only, and saves the crop onto the icon', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <QrcodeIconSection icon={createDefaultQrIcon()} content='https://a.b' onChange={onChange} />,
    );
    expect(screen.queryByRole('button', { name: 'Edit Icon' })).toBeNull();

    rerender(<QrcodeIconSection icon={upload} content='https://a.b' onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit Icon' }));
    fireEvent.click(screen.getByRole('button', { name: 'Heart' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onChange).toHaveBeenCalledWith({
      ...upload,
      crop: { frame: QrIconFrame.HEART, scale: 0.5, offsetX: 0, offsetY: 0 },
    });
  });

  it('hides Edit Icon for an image saved without its size', () => {
    const sizeless = { ...upload, naturalWidth: 0, naturalHeight: 0 };
    render(<QrcodeIconSection icon={sizeless} content='https://a.b' onChange={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Edit Icon' })).toBeNull();
  });
});
