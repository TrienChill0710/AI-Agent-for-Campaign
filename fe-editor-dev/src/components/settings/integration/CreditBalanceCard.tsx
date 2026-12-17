import TokenIcon from '@/assets/images/fiora-integration/token.svg';
import { creditUsage } from '@/utils/credit-usage.util';

/** Ruler (Figma 31:3734): 5 segments of 16 short ticks, a tall tick closing each 20%. */
const SEGMENTS = Array.from({ length: 5 }, (_, segment) => segment);
const MINOR_TICKS = Array.from({ length: 16 }, (_, tick) => tick);
/** White dots on the filled bar, one per 20% mark it covers (Figma "Rule hiển thị credit"). */
const MARKS = [20, 40, 60, 80];
const numberFormat = new Intl.NumberFormat('en-US');

interface CreditBalanceCardProps {
  readonly spent: number;
  readonly total: number;
}

/**
 * Credit balance card (spec P05 §5, Figma 31:3769 / 47:5789): pink gradient bar up to 89%,
 * red from 90% (≤ 10% left) with the percent pill outlined red and the warning line.
 */
export default function CreditBalanceCard({ spent, total }: CreditBalanceCardProps) {
  const usage = creditUsage(spent, total);
  const fill = usage.low ? 'var(--background-credit-used-low)' : 'var(--background-credit-used)';

  return (
    <section
      aria-label='Credit balance'
      // Figma 452:16394 row: the 2 cards split it in half (461 / 462). Figma 47:5795 (normal): 170 high, padding 20 20 16, justify-between.
      // Figma 47:6147 (≤ 10% left): padding 20, gap 10 — grows with the bordered pill + warning.
      className={`flex min-w-0 flex-1 basis-0 flex-col rounded-2xl border border-(--border-neutral-light) bg-(--background-common-surface) ${
        usage.low ? 'gap-2.5 p-5' : 'h-42.5 justify-between px-5 pt-5 pb-4'
      }`}
    >
      <div className='flex items-center gap-2'>
        <h3 className='m-0 t16-semibold text-(--content-neutral-strong)'>Credit balance</h3>
        <TokenIcon aria-hidden='true' className='size-5 p-px text-(--content-neutral-medium)' />
      </div>

      <div className='flex flex-col gap-3'>
        <div className='flex items-center justify-between'>
          <p className='m-0 flex items-center gap-1.75'>
            <span className='t14-medium text-(--content-neutral-strong)'>Spent</span>
            <span className='flex items-end gap-0.5'>
              <span className='t20-semibold leading-5! text-(--content-neutral-strong)'>
                {numberFormat.format(spent)}
              </span>
              <span className='t14-regular text-(--content-neutral-medium)'>/</span>
              <span className='t14-regular text-(--content-neutral-medium)'>
                {numberFormat.format(total)}
              </span>
            </span>
          </p>
          <span
            data-low={usage.low}
            className={`t16-semibold rounded-full px-2.5 py-1 ${
              usage.low
                ? 'border border-(--content-danger-default) bg-(--background-danger-subtle) text-(--content-danger-default)'
                : 'bg-(--background-neutral-medium) text-(--content-neutral-strong)'
            }`}
          >
            {usage.label}
          </span>
        </div>

        <div className='flex flex-col gap-2'>
          <div
            role='progressbar'
            aria-label='Credits spent'
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={usage.percent}
            aria-valuetext={`${usage.label} of credits spent`}
            className='relative h-6'
          >
            {/* Ruler shows only past the used band (Figma 47:5789) — no tick peeking under its rounded ends. */}
            <div
              className='absolute inset-0 flex items-end justify-between'
              style={{ clipPath: `inset(0 0 0 max(6px, ${usage.percent}%))` }}
              aria-hidden='true'
            >
              {SEGMENTS.map((segment) => (
                <span key={segment} className='contents'>
                  {MINOR_TICKS.map((tick) => (
                    <span key={tick} className='h-3 w-px bg-(--border-neutral-medium)' />
                  ))}
                  <span className='h-6 w-px bg-(--border-neutral-medium)' />
                </span>
              ))}
            </div>
            {/* Filled bar: a 6px pill at 0%, then grows with the percent. */}
            <div
              data-fill
              aria-hidden='true'
              className='absolute inset-y-0 left-0 min-w-1.5 rounded-full'
              style={{ width: `${usage.percent}%`, backgroundImage: fill }}
            >
              {MARKS.filter((mark) => mark < usage.percent).map((mark) => (
                <span
                  key={mark}
                  className='absolute top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--background-white-default)'
                  style={{ left: `${(mark / usage.percent) * 100}%` }}
                />
              ))}
            </div>
          </div>
          {usage.low && usage.remainingPercent > 0 && (
            <p className='m-0 t12-regular text-(--content-danger-default)'>
              Only {usage.remainingPercent}% credit left!
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
