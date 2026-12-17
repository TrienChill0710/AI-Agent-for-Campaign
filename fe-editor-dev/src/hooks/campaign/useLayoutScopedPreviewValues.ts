import { useCallback, useMemo, useState } from 'react';
import type {
  OptionPreviewValue,
  OptionPreviewValues,
} from '@makeit-pod/core/personalization/preview';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import { getPreviewValue } from '@makeit-pod/core/personalization/resolve';
import { isLayoutOption } from '@/lib/campaign/campaignPageLayout';
import { optionPageId } from '@/lib/campaign/campaignPageOrder';

type PageRef = { id: number };
type ScopedValues = Record<string, OptionPreviewValues>;

const SHARED_SCOPE = '';
const NO_VALUES: OptionPreviewValues = {};
const NO_SCOPES: ScopedValues = {};

const layoutScopeOf = (layoutOption: CampaignOption, shared: OptionPreviewValues): string =>
  `${layoutOption.id}:${getPreviewValue(layoutOption, shared).valueId ?? ''}`;

export function useLayoutScopedPreviewValues(
  options: readonly CampaignOption[],
  pages: readonly PageRef[],
) {
  const [scopes, setScopes] = useState<ScopedValues>(NO_SCOPES);

  const layoutOptions = useMemo(() => options.filter(isLayoutOption), [options]);

  const values = useMemo<OptionPreviewValues>(() => {
    const shared = scopes[SHARED_SCOPE] ?? NO_VALUES;
    if (layoutOptions.length === 0) return shared;
    return Object.assign(
      {},
      shared,
      ...layoutOptions.map((layoutOption) => scopes[layoutScopeOf(layoutOption, shared)]),
    );
  }, [layoutOptions, scopes]);

  const setValue = useCallback(
    (id: string, patch: Partial<OptionPreviewValue>) => {
      const option = options.find((item) => item.id === id);
      const pageId = option && !isLayoutOption(option) ? optionPageId(option, pages) : null;
      const layoutOption =
        pageId == null
          ? undefined
          : layoutOptions.find((item) => optionPageId(item, pages) === pageId);
      setScopes((prev) => {
        const scope = layoutOption
          ? layoutScopeOf(layoutOption, prev[SHARED_SCOPE] ?? NO_VALUES)
          : SHARED_SCOPE;
        const current = prev[scope] ?? NO_VALUES;
        return { ...prev, [scope]: { ...current, [id]: { ...current[id], ...patch } } };
      });
    },
    [layoutOptions, options, pages],
  );

  const reset = useCallback(() => setScopes(NO_SCOPES), []);

  return { values, setValue, reset };
}
