// "Mixed" values: a property panel showing several selected layers shows one value when
// they all agree, or a "Mixed" placeholder when they don't.

export const MIXED = Symbol('mixed');
export type Mixed = typeof MIXED;

export function isMixed<T>(value: T | Mixed): value is Mixed {
  return value === MIXED;
}

export function aggregate<T, V>(
  items: readonly T[],
  get: (item: T) => V,
  isEqual: (a: V, b: V) => boolean = Object.is,
): V | Mixed {
  if (items.length === 0) return MIXED;
  const first = get(items[0]);
  for (let i = 1; i < items.length; i += 1) {
    if (!isEqual(first, get(items[i]))) return MIXED;
  }
  return first;
}

export function mixedNumberProps(value: number | null | Mixed, placeholder = 'Mixed') {
  return isMixed(value) ? { value: null, displayValue: '', placeholder, isMixed: true } : { value };
}

export function mixedTextProps(value: string | Mixed) {
  return isMixed(value) ? { value: '', placeholder: 'Mixed' } : { value };
}
