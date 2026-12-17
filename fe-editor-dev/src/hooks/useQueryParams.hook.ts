import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import type { ParsedQs } from 'qs';
import qs from 'qs';
import { useCallback } from 'react';
import { qsToString } from '@/utils/common.util';

export type Params = Record<
  string,
  string | string[] | number | number[] | boolean | undefined | ParsedQs | ParsedQs[]
>;

export default function useQueryParams() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = qs.parse(searchParams.toString());
  const setParams = useCallback(
    (newParams: Params, newPathname = pathname) => {
      const qsRes = qsToString({ ...params, ...newParams } as Params);
      router.push(`${newPathname}?${qsRes}`, {
        scroll: false,
      });
    },
    [pathname, router, params],
  );
  const resetParams = useCallback(
    (resetParams?: Params) => {
      const qsRes = resetParams && `?${qsToString(resetParams)}`;
      router.push(`${pathname}${qsRes ?? ''}`, {
        scroll: false,
      });
    },
    [pathname, router],
  );

  const removeParamsByKey = useCallback(
    (keysToRemove: string[] | string, newParams?: Params) => {
      const updatedQuery = Object.fromEntries(
        Object.entries(params).filter(([key]) => !keysToRemove.includes(key)),
      );
      const qsRes = Object.keys(updatedQuery).length
        ? `?${qsToString({ ...(updatedQuery as Params), ...newParams })}`
        : '';
      router.push(`${pathname}${qsRes || ''}`, {
        scroll: false,
      });
    },
    [params, pathname, router],
  );

  const handleCheckboxChange = (
    field: string,
    paramValue: string | number,
    value: string | number | undefined,
  ) => {
    if (value) {
      const updatedFieldValues = [...((params?.[field] as string[]) || []), String(paramValue)];
      setParams({ [field]: updatedFieldValues });
    } else {
      setParams({
        [field]: (params?.[field] as string[]).filter((item) => item !== String(paramValue)),
      });
    }
  };

  const isValueExist = (field: string, paramValue: string | number): boolean => {
    const fieldValue = params?.[field] as string[];
    return Array.isArray(fieldValue) && fieldValue.includes(String(paramValue));
  };

  const getTotalParams = (field: string) => {
    return Array.isArray(params?.[field]) ? (params?.[field] as string[]).length : 0;
  };

  const getMatchingKeys = (
    referenceList: { key: string; value: string }[] | string[] = [],
    targetKeys: string[] = [],
  ): string[] =>
    targetKeys.filter(
      (targetKey) =>
        Array.isArray(referenceList) &&
        referenceList.some((item) =>
          typeof item === 'string' ? item === targetKey : item.key === targetKey,
        ),
    );

  return {
    params,
    setParams,
    resetParams,
    removeParamsByKey,
    handleCheckboxChange,
    isValueExist,
    getTotalParams,
    getMatchingKeys,
  };
}
