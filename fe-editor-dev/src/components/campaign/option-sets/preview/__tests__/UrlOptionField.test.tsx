import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { createDefaultArtworkQrcodeLayer } from '@makeit-pod/core/artwork/layers/qrcode/defaults';
import type { ArtworkQrcodeLayer } from '@makeit-pod/core/artwork/layers/qrcode/schema';
import { createOptionSettings } from '@makeit-pod/core/personalization/options/options';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import UrlOptionField from '../fields/UrlOptionField';

/** 1500 UTF-8 bytes: over QR v40-H (1273), within v40-M (2331). */
const LONG_LINK = '漢'.repeat(500);

/** A QR code with a buyer link; with a buyer logo it is drawn at level H, else at M. */
const qrLayer = (uploadImage: boolean): ArtworkQrcodeLayer => {
  const layer = createDefaultArtworkQrcodeLayer({ id: '250', x: 0, y: 0, zCoordinate: 1 });
  return {
    ...layer,
    qrcode: { ...layer.qrcode, personalize: { enabled: true, link: true, uploadImage } },
  };
};

const option: CampaignOption = {
  id: 'set-1',
  type: 'text_input',
  label: 'QR Code',
  origin: 'default',
  sourceElementId: '250',
  sourceBinding: { kind: 'ARTWORK_LAYER', artworkId: 150, facet: 'BASELINE' },
  settings: createOptionSettings('text_input'),
};

function Harness({
  onText,
  initial = '',
  sourceLayer = qrLayer(false),
  item = option,
}: {
  onText: (text: string) => void;
  initial?: string;
  sourceLayer?: ArtworkQrcodeLayer;
  item?: CampaignOption;
}) {
  const [text, setText] = useState(initial);
  return (
    <UrlOptionField
      option={item}
      value={{ text, valueId: null, upload: null }}
      isActive={false}
      input={{ format: 'URL', maxLength: 1000 }}
      sourceLayer={sourceLayer}
      facet='BASELINE'
      onChange={(patch) => {
        setText(patch.text ?? '');
        onText(patch.text ?? '');
      }}
    />
  );
}

const input = () => screen.getByLabelText('QR Code') as HTMLInputElement;
const enter = (text: string) => {
  fireEvent.change(input(), { target: { value: text } });
  fireEvent.keyDown(input(), { key: 'Enter' });
};

describe('UrlOptionField', () => {
  it('sends the link on blur, not per keystroke', async () => {
    const onText = vi.fn();
    render(<Harness onText={onText} />);
    fireEvent.change(input(), { target: { value: 'https://example.com' } });
    expect(onText).not.toHaveBeenCalled();
    fireEvent.blur(input());
    await waitFor(() => expect(onText).toHaveBeenLastCalledWith('https://example.com'));
  });

  it('sends a link once when Enter is followed by a blur', async () => {
    const onText = vi.fn();
    render(<Harness onText={onText} />);
    enter('https://example.com');
    fireEvent.blur(input());
    await waitFor(() => expect(onText).toHaveBeenCalledWith('https://example.com'));
    expect(onText).toHaveBeenCalledTimes(1);
  });

  it('sends no link once the field is emptied: the seller link shows', async () => {
    const onText = vi.fn();
    render(<Harness onText={onText} initial='https://example.com' />);
    enter('  ');
    await waitFor(() => expect(onText).toHaveBeenLastCalledWith(''));
  });

  it("starts at the seller's link and goes back to it once the field is emptied", async () => {
    const onText = vi.fn();
    const withSellerLink: CampaignOption = {
      ...option,
      settings: {
        ...option.settings,
        externalSettings: { defaultValue: 'https://seller.example' },
      },
    };
    render(<Harness onText={onText} item={withSellerLink} />);
    expect(input().value).toBe('https://seller.example');
    enter('https://buyer.example');
    await waitFor(() => expect(onText).toHaveBeenLastCalledWith('https://buyer.example'));
    enter('');
    await waitFor(() => expect(onText).toHaveBeenLastCalledWith(''));
    await waitFor(() => expect(input().value).toBe('https://seller.example'));
  });

  it('checks the link against the code it comes from', async () => {
    const onText = vi.fn();
    render(<Harness onText={onText} />);
    enter(LONG_LINK);
    await waitFor(() => expect(onText).toHaveBeenLastCalledWith(LONG_LINK));
  });

  it('says why a link does not fit, keeping the last one sent', async () => {
    const onText = vi.fn();
    render(<Harness onText={onText} initial='https://example.com' sourceLayer={qrLayer(true)} />);
    enter(LONG_LINK);
    expect(await screen.findByText('This text is too long for a QR code')).toBeTruthy();
    expect(onText).not.toHaveBeenCalled();
  });
});
