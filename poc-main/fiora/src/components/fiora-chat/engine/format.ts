/** "Worked for 2.4s" under 10 s, whole seconds after. */
export function formatWorkedFor(ms: number): string {
  const seconds = ms / 1000;
  if (seconds < 10) {
    const rounded = Math.max(0.1, Math.round(seconds * 10) / 10);
    return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1)}s`;
  }
  return `${Math.round(seconds)}s`;
}

/** Text of the user message that replaces an answered Question card. */
export function formatAnswers(answers: { selected: string[]; custom: string }[]): string {
  return answers
    .map(({ selected, custom }) => [...selected, custom.trim()].filter(Boolean).join(', '))
    .filter(Boolean)
    .join(' · ');
}
