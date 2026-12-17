'use client';

import { useEffect, useState } from 'react';
import CreditBalanceCard from '@/components/settings/integration/CreditBalanceCard';
import DisconnectFioraDialog from '@/components/settings/integration/DisconnectFioraDialog';
import FioraIntro from '@/components/settings/integration/FioraIntro';
import FioraLinkPanel from '@/components/settings/integration/FioraLinkPanel';
import LinkedFioraAccountCard from '@/components/settings/integration/LinkedFioraAccountCard';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useFioraConnection } from '@/hooks/useFioraConnection';
import { useDisconnectFiora } from '@/hooks/useFioraIntegration';
import { DEFAULT_FIORA_FIGURES } from '@/constants/fiora.constant';

/**
 * Setting → Integration on the MakeIt side (spec P05 §4, UC01), on the real link API
 * (`/api/fiora/*`): Not connected → intro + Connect Fiora (connect flow in a new tab); Connected →
 * Open Fiora (signed in), Disconnect, and the Credit balance / linked account cards once the API
 * returns those figures.
 */
export default function IntegrationSettings() {
  const { connection, status, fioraEmail, isLaunching, connect, launch } = useFioraConnection();
  const { shopDomain } = useCurrentUser();
  const { disconnect, isDisconnecting } = useDisconnectFiora();
  const [isDisconnectOpen, setDisconnectOpen] = useState(false);
  const connected = status === 'connected';

  // Another tab disconnected while the dialog was open → nothing left to disconnect.
  useEffect(() => {
    if (!connected) setDisconnectOpen(false);
  }, [connected]);

  if (status === 'checking') {
    return (
      <div className='flex flex-col gap-6' aria-busy='true'>
        <div className='h-7 w-56 animate-pulse rounded-lg bg-(--background-neutral-light)' />
        <div className='h-65 animate-pulse rounded-2xl bg-(--background-neutral-light)' />
      </div>
    );
  }

  const linkedEmail = fioraEmail ?? '';
  // The MakeIt account email Fiora holds (`makeitEmail`); the shop until it arrives.
  const makeitAccount = connection?.makeitEmail || shopDomain || '';
  // The Credit balance and info cards always show (spec P05 §4.2). Until be-editor passes
  // Fiora's figures through, they show these defaults: no credit used, the first-link bonus
  // (IN-05) and the Free plan.
  const credits = connection?.credits ?? DEFAULT_FIORA_FIGURES.credits;
  const plan = connection?.plan ?? DEFAULT_FIORA_FIGURES.plan;
  const trialBonus = connection?.trialBonus ?? DEFAULT_FIORA_FIGURES.trialBonus;
  const trialBonusCredits =
    connection?.trialBonusCredits ?? DEFAULT_FIORA_FIGURES.trialBonusCredits;

  return (
    <div className='flex flex-col gap-4'>
      {/* Figma 452:16394: title T20/Semibold tracking −1px at top 20 in a 166-wide box, badge at
          left 198 / top 22 (12 after the box, background info/subtle = #e6f1fe), panel at top 72. */}
      <div className='mb-2 flex items-center gap-3'>
        <h2
          className='m-0 t20-semibold min-w-41.5 tracking-[-1px] text-(--content-neutral-strong)' // design-allow-arbitrary: Figma letter-spacing/tight −1px
        >
          Fiora AI Integration
        </h2>
        {connected && (
          <span className='t12-medium rounded-2xl bg-(--base-info-50) px-2 py-1 text-(--content-info-strong)'>
            Connected
          </span>
        )}
      </div>

      <FioraLinkPanel
        makeitAccount={makeitAccount}
        connected={connected}
        fioraEmail={fioraEmail}
        isConnecting={status === 'connecting'}
        isLaunching={isLaunching}
        isDisconnecting={isDisconnecting}
        onConnect={() => void connect()}
        onOpenFiora={() => void launch()}
        onDisconnect={() => setDisconnectOpen(true)}
      />

      {connected ? (
        <>
          {/* Figma: Credit 461 + Status 463 across 942 → 18 apart. */}
          <div className='flex flex-col gap-4 xl:flex-row xl:gap-4.5'>
            <CreditBalanceCard spent={credits.spent} total={credits.total} />
            <LinkedFioraAccountCard
              fioraEmail={linkedEmail}
              trialBonus={trialBonus}
              trialBonusCredits={trialBonusCredits}
              plan={plan}
            />
          </div>
          <DisconnectFioraDialog
            isOpen={isDisconnectOpen}
            makeitEmail={makeitAccount}
            fioraEmail={linkedEmail}
            activeCampaigns={connection?.activeCampaigns ?? 0}
            isPending={isDisconnecting}
            onClose={() => setDisconnectOpen(false)}
            onConfirm={() => disconnect(undefined, { onSettled: () => setDisconnectOpen(false) })}
          />
        </>
      ) : (
        // Figma 364:15390: the intro starts 56 below the link panel (16 gap + 40).
        <div className='pt-10'>
          <FioraIntro />
        </div>
      )}
    </div>
  );
}
