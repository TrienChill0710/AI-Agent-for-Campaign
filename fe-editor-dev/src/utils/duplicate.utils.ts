/**
 * Spec §7.1: a copy is "[Name] (Copy)", and further copies count on from there
 * as "(Copy) (1)", "(Copy) (2)"…
 */
export function duplicateName(name: string, taken: string[]): string {
  const base = name.replace(/ \(Copy\)(?: \(\d+\))?$/, '');
  const used = new Set(taken);

  const first = `${base} (Copy)`;
  if (!used.has(first)) return first;

  for (let index = 1; ; index += 1) {
    const candidate = `${first} (${index})`;
    if (!used.has(candidate)) return candidate;
  }
}

const plural = (noun: string) => (noun.endsWith('y') ? `${noun.slice(0, -1)}ies` : `${noun}s`);

/** "Collection duplicated", or "3 collections duplicated". */
export function duplicatedMessage(count: number, noun: string): string {
  if (count === 1) return `${noun.charAt(0).toUpperCase()}${noun.slice(1)} duplicated`;
  return `${count} ${plural(noun)} duplicated`;
}
