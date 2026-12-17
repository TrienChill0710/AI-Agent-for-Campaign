export interface RichToken {
  text: string;
  bold: boolean;
}

/** Splits "a **b c** d" into word tokens, keeping the bold flag and trailing spaces. */
export function tokenizeRichText(source: string): RichToken[] {
  const tokens: RichToken[] = [];
  const parts = source.split('**');
  parts.forEach((part, index) => {
    const bold = index % 2 === 1;
    const words = part.match(/\S+\s*|\s+/g) ?? [];
    for (const word of words) tokens.push({ text: word, bold });
  });
  return tokens;
}

export function countWords(source: string | undefined): number {
  return source ? tokenizeRichText(source).length : 0;
}

export function plainText(source: string): string {
  return source.replaceAll('**', '');
}
