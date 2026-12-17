/** Warning threshold (spec P05 §5): ≤ 10% credit left (≥ 90% spent) — integer comparison. */
const LOW_CREDIT_USED_PERCENT = 90;

export interface CreditUsage {
  /** Spent percent, floored (0..100) — length of the progress bar. */
  readonly percent: number;
  /** Right-hand label: "99%", "100%" (only when fully spent), "<1%" (spent but under 1%). */
  readonly label: string;
  /** ≤ 10% left: bar and label turn red, the warning line shows. */
  readonly low: boolean;
  /** Percent left for "Only {n}% credit left!". */
  readonly remainingPercent: number;
}

/** Credit balance card (spec P05 §5). */
export function creditUsage(spent: number, total: number): CreditUsage {
  if (total <= 0) return { percent: 0, label: '0%', low: false, remainingPercent: 0 };
  const used = Math.min(Math.max(spent, 0), total);
  // Floored, integer math (0.57 * 100 = 56.99… in floats): 99.6% → 99%; 100% only when spent out.
  const percent = used >= total ? 100 : Math.min(99, Math.floor((used * 100) / total));
  const label = used > 0 && percent < 1 ? '<1%' : `${percent}%`;
  return {
    percent,
    label,
    low: used * 100 >= total * LOW_CREDIT_USED_PERCENT,
    remainingPercent: 100 - percent,
  };
}
