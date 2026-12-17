'use client';

import { useEffect, useState } from 'react';
import TextField from '@/components/system/TextField/TextField';
import { ITEM_SLIDER_MAX, ITEM_SLIDER_MIN } from '@/constants/pricing.constant';
import { clampItemCount } from '@/utils/pricing-tier-math.util';
import { formatItemCount } from '@/utils/pricing.util';

interface PricingItemCountFieldProps {
  /** Volume currently being priced, as the estimator holds it. */
  readonly totalItems: number;
  /** Receives the committed count, already clamped to the estimator's range. */
  readonly onCommit: (items: number) => void;
}

/**
 * Editable item-count input for the cost estimator, paired with the slider.
 *
 * Holds the keystrokes as a draft string rather than clamping on every one:
 * clamping mid-typing would rewrite `5` into the minimum before the merchant
 * could finish typing `500`, and strip a cleared field back to a number they
 * are trying to replace. The draft is committed — parsed, clamped, formatted —
 * on blur and on Enter.
 */
export default function PricingItemCountField({
  totalItems,
  onCommit,
}: PricingItemCountFieldProps) {
  const [draft, setDraft] = useState<string | null>(null);

  // Drop the draft whenever the value changes elsewhere (the slider, or a fresh
  // count from the API), so the field goes back to mirroring the real volume
  // instead of showing a stale half-typed number.
  // biome-ignore lint/correctness/useExhaustiveDependencies: resyncing is keyed on the incoming value, not on the draft it clears.
  useEffect(() => setDraft(null), [totalItems]);

  /**
   * Commits the draft: strips the separators this field itself renders, then
   * parses what remains.
   *
   * Only the thousands separators and surrounding space are removed. Stripping
   * every non-digit instead would reinterpret rather than reject bad input —
   * `12.5` became `125` and `-500` became `500`, quoting the merchant a price
   * for a volume they never typed. Anything that is not a plain number is
   * discarded, restoring the last good value.
   */
  const commit = () => {
    if (draft === null) return;

    setDraft(null);

    const cleaned = draft.replace(/[,\s]/g, '');

    // An emptied field means "no items", not "keep what was there" — the
    // merchant cleared it deliberately.
    if (cleaned === '') {
      onCommit(ITEM_SLIDER_MIN);
      return;
    }

    // Rejects `12e3`, `1.2.3`, `abc` and any stray sign, all of which `Number`
    // would otherwise coerce into a plausible-looking count.
    if (!/^\d+(\.\d+)?$/.test(cleaned)) return;

    // Fractional counts round down: there is no such thing as half an item, and
    // rounding up would price one the merchant did not ask for.
    onCommit(clampItemCount(Math.floor(Number(cleaned)), ITEM_SLIDER_MIN, ITEM_SLIDER_MAX));
  };

  return (
    // Width lives on the wrapper: TextField's module pins `.root` to 100%,
    // which outranks Tailwind's layered utilities.
    <div className='w-26'>
      <TextField
        aria-label='Total items'
        // Raw while typing, thousands-separated once committed.
        value={draft ?? formatItemCount(totalItems)}
        onChange={setDraft}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit();
        }}
        inputMode='numeric'
      />
    </div>
  );
}
