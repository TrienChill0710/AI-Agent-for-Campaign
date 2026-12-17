import type { ReactNode } from 'react';
import type { FioraConnection } from '@/lib/services/fiora.service';

const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

interface LinkedFioraAccountCardProps {
  readonly fioraEmail: string;
  readonly trialBonus: NonNullable<FioraConnection['trialBonus']>;
  readonly trialBonusCredits: number;
  readonly plan: NonNullable<FioraConnection['plan']>;
}

function Field({ label, children }: { readonly label: string; readonly children: ReactNode }) {
  return (
    <div className='flex min-w-0 flex-col gap-1'>
      <p className='m-0 t12-regular text-(--content-neutral-medium)'>{label}</p>
      {children}
    </div>
  );
}

/** Info card when Connected (spec P05 §4.2, Figma 362:12624). */
export default function LinkedFioraAccountCard({
  fioraEmail,
  trialBonus,
  trialBonusCredits,
  plan,
}: LinkedFioraAccountCardProps) {
  return (
    <section
      aria-label='Linked account'
      className='flex min-w-0 flex-1 basis-0 gap-14 rounded-2xl border border-(--border-neutral-light) bg-(--background-common-surface) p-5'
    >
      {/* Figma 452:16394 "Status": 2 columns 56 apart — account on top, subscription at the
          bottom (justify-between, full height); trial bonus beside them. */}
      <div className='flex min-w-0 flex-col justify-between gap-4'>
        <Field label='Linked Fiora Account'>
          <p className='m-0 t16-semibold truncate text-(--content-neutral-strong)'>{fioraEmail}</p>
        </Field>
        <Field label='Fiora Subscription'>
          <div className='flex items-center gap-2.5 text-(--content-neutral-strong)'>
            <p className='m-0 t16-semibold'>{plan.name}</p>
            <span className='t12-regular whitespace-nowrap rounded-full border border-(--border-neutral-medium) px-2 py-0.75'>
              {usd.format(plan.priceCents / 100)} / mo
            </span>
          </div>
        </Field>
      </div>

      <Field label='Trial Bonus Status'>
        {trialBonus === 'granted' ? (
          <p className='m-0 t16-semibold text-(--content-neutral-strong)'>
            +{trialBonusCredits} trial credits
          </p>
        ) : (
          <>
            <p className='m-0 t16-semibold text-(--content-neutral-strong)'>Already claimed</p>
            <p className='m-0 t12-regular text-(--content-neutral-medium)'>
              Given on a previous connection
            </p>
          </>
        )}
      </Field>
    </section>
  );
}
