const ITALIC_SUFFIX = ' Italic';

export const italicFamily = (family: string): string => `${family}${ITALIC_SUFFIX}`;

export const uprightFamilyOf = (name: string): string | null =>
  name.endsWith(ITALIC_SUFFIX) ? name.slice(0, -ITALIC_SUFFIX.length) : null;
