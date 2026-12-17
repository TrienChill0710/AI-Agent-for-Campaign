'use client';

import { Link2, SquareArrowOutUpRight } from 'lucide-react';
import FioraLogo from '@/assets/images/fiora-integration/fiora-logo.svg';
import MakeitLogo from '@/assets/images/fiora-integration/makeit-logo.svg';
import Button from '@/components/system/Button/Button';

interface FioraLinkPanelProps {
  /** The MakeIt account (left side) — the shop until the API exposes the owner's email. */
  readonly makeitAccount: string;
  readonly connected: boolean;
  /** Email of the linked Fiora account (right side when connected). */
  readonly fioraEmail: string | null;
  /** The connect tab is open (UC01 steps 2–4). */
  readonly isConnecting?: boolean;
  readonly isLaunching?: boolean;
  readonly isDisconnecting?: boolean;
  readonly onConnect: () => void;
  readonly onOpenFiora: () => void;
  readonly onDisconnect: () => void;
}

/**
 * Link panel (spec P05 §4, Figma 364:15348 / 364:15319): MakeIt (the app in use) on the left,
 * Fiora on the right, the link icon in between — grey + dashed when not connected, blue +
 * solid when connected.
 */
export default function FioraLinkPanel({
  makeitAccount,
  connected,
  fioraEmail,
  isConnecting = false,
  isLaunching = false,
  isDisconnecting = false,
  onConnect,
  onOpenFiora,
  onDisconnect,
}: FioraLinkPanelProps) {
  const line = `flex-1 border-t ${
    connected
      ? 'border-solid border-(--border-neutral-light)'
      : 'border-dashed border-(--border-neutral-medium)'
  }`;

  return (
    <section
      aria-label='Fiora connection'
      className='flex flex-col items-center gap-12.25 rounded-2xl border border-(--border-neutral-light) bg-(--background-common-surface) px-6 pt-15.5 pb-8'
    >
      <div className='flex w-full max-w-167.75 items-start'>
        <div className='flex w-45 shrink-0 flex-col items-center gap-6'>
          <MakeitLogo
            aria-label='MakeIt'
            role='img'
            className='h-8 w-43.25 text-(--content-neutral-strong)'
          />
          <p className='m-0 t14-medium w-full truncate text-center text-(--content-neutral-strong)'>
            {makeitAccount}
          </p>
        </div>

        {/* Figma: the circle shares the logos' top edge; the line runs through its center. */}
        <div className='flex h-10 flex-1 items-center' aria-hidden='true'>
          <span className={line} />
          <span
            data-connected={connected}
            className={`flex size-10 shrink-0 items-center justify-center rounded-full text-(--content-on-subtle-action-primary) ${
              connected ? 'bg-(--background-info-default)' : 'bg-(--background-common-disable)'
            }`}
          >
            <Link2 size={24} />
          </span>
          <span className={line} />
        </div>

        <div className='flex w-45 shrink-0 flex-col items-center gap-6'>
          <FioraLogo
            aria-label='Fiora'
            role='img'
            className='h-8 w-28.5 text-(--content-neutral-strong)'
          />
          <p
            className={`m-0 t14-medium w-full truncate text-center ${
              connected ? 'text-(--content-neutral-strong)' : 'text-(--content-neutral-light)'
            }`}
          >
            {connected ? (fioraEmail ?? 'Connected') : 'Not connected'}
          </p>
        </div>
      </div>

      {connected ? (
        <div className='flex items-center gap-3'>
          <Button
            variant='outline'
            color='neutral'
            size='medium'
            isDisabled={isDisconnecting}
            onPress={onDisconnect}
          >
            Disconnect
          </Button>
          <Button
            size='medium'
            icon='right'
            iconElement={<SquareArrowOutUpRight size={20} aria-hidden='true' />}
            isDisabled={isLaunching}
            onPress={onOpenFiora}
          >
            Open Fiora
          </Button>
        </div>
      ) : (
        <Button size='medium' isDisabled={isConnecting} onPress={onConnect}>
          Connect Fiora
        </Button>
      )}
    </section>
  );
}
