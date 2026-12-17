#!/usr/bin/env node
/**
 * Block Tailwind arbitrary values (`prefix-[<value>]` and `[<property>:<value>]`)
 * in newly added or modified lines. Existing legacy code is grandfathered
 * because this hook inspects the staged diff, not full file contents.
 *
 * Escape hatch: add `// design-allow-arbitrary: <reason>` on the same line.
 *
 * Triggered from lefthook pre-commit.
 */

import { execSync } from 'node:child_process';

const VALUE_PREFIXES = [
  'text',
  'bg',
  'fill',
  'stroke',
  'w',
  'h',
  'min-w',
  'min-h',
  'max-w',
  'max-h',
  'p',
  'px',
  'py',
  'pt',
  'pr',
  'pb',
  'pl',
  'm',
  'mx',
  'my',
  'mt',
  'mr',
  'mb',
  'ml',
  'top',
  'left',
  'right',
  'bottom',
  'inset',
  'border',
  'leading',
  'tracking',
  'font',
  'gap',
  'space-x',
  'space-y',
  'grid-cols',
  'grid-rows',
  'opacity',
  'shadow',
  'rounded',
  'ring',
  'translate-x',
  'translate-y',
  'rotate',
  'scale',
  'outline',
  'decoration',
  'z',
];

const ARBITRARY_VALUE = new RegExp(
  String.raw`(?:^|[\s:'"\`])(` + VALUE_PREFIXES.join('|') + String.raw`)-\[[^\]]+\]`,
);
// Match CSS arbitrary properties like `[display:flex]` or `[mask-type:luminance]`
// but NOT TypeScript index signatures like `{ [key: string]: boolean }`.
const ARBITRARY_PROPERTY = /\[[a-z][a-z-]*:[^\]}]+\]/;
// Also an index signature on its own line, e.g. `  [key: string]: unknown;`.
const TS_INDEX_SIGNATURE =
  /\{\s*\[key:|\bas\s+\{\s*\[key:|^\s*\[\w+:\s*(?:string|number|symbol)\]\s*[?:]/;
const ESCAPE_COMMENT = /design-allow-arbitrary/;

let diff = '';
try {
  diff = execSync(
    "git diff --cached -U0 --diff-filter=AM --no-color -- '*.tsx' '*.ts' ':(exclude)src/lib/api/**'",
    {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    },
  );
} catch {
  process.exit(0);
}

if (!diff.trim()) {
  process.exit(0);
}

const violations = [];
let currentFile = '';
let currentLine = 0;

for (const rawLine of diff.split('\n')) {
  if (rawLine.startsWith('+++ b/')) {
    currentFile = rawLine.slice(6);
    continue;
  }
  if (rawLine.startsWith('@@')) {
    const match = rawLine.match(/\+(\d+)/);
    if (match) currentLine = Number.parseInt(match[1], 10) - 1;
    continue;
  }
  if (rawLine.startsWith('+++') || rawLine.startsWith('---')) continue;
  if (rawLine.startsWith('-')) continue;
  if (!rawLine.startsWith('+')) continue;

  currentLine += 1;
  const content = rawLine.slice(1);

  if (ESCAPE_COMMENT.test(content)) continue;
  if (TS_INDEX_SIGNATURE.test(content)) continue;
  if (ARBITRARY_VALUE.test(content) || ARBITRARY_PROPERTY.test(content)) {
    violations.push({ file: currentFile, line: currentLine, content: content.trim() });
  }
}

if (violations.length === 0) {
  process.exit(0);
}

console.error('\n❌ Tailwind arbitrary values found in newly added/modified lines:\n');
for (const v of violations) {
  console.error(`  ${v.file}:${v.line}`);
  console.error(`    ${v.content}\n`);
}
console.error('Use one of:');
console.error(
  '  • Existing CSS variable token   text-(--content-strong), bg-(--background-primary-default)',
);
console.error('  • <Text> primitive              <Text size="14" weight="medium" color="muted">');
console.error('  • Utility class                 t14-medium, t24-semibold');
console.error('  • New @utility in src/styles/   for repeated one-off patterns');
console.error('\nOr document the exception on the same line:');
console.error('  // design-allow-arbitrary: <reason>\n');
process.exit(1);
