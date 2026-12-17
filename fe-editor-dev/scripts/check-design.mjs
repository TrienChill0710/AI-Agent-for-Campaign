import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const rootDir = process.cwd();
const srcDir = join(rootDir, 'src');
const ignoredDirs = new Set(['node_modules', '.next', '.git']);
const ignoredFiles = new Set([
  join('src', 'components', 'system', 'Slider', 'Slider.tsx'),
  join('src', 'components', 'system', 'Select', 'Select.tsx'),
  join('src', 'components', 'system', 'IconButton', 'IconButton.tsx'),
]);

const componentRules = [
  {
    name: 'Slider',
    openTagPattern: /<Slider\b/g,
    requiredProps: ['label=', 'aria-label=', 'aria-labelledby='],
    message: 'Slider usage must provide `label`, `aria-label`, or `aria-labelledby`.',
  },
  {
    name: 'Select',
    openTagPattern: /<Select\b/g,
    requiredProps: ['label=', 'aria-label=', 'aria-labelledby='],
    message: 'Select usage must provide `label`, `aria-label`, or `aria-labelledby`.',
  },
  {
    name: 'IconButton',
    openTagPattern: /<IconButton\b/g,
    requiredProps: ['aria-label=', 'aria-labelledby=', 'tooltip='],
    message: 'IconButton usage must provide `aria-label`, `aria-labelledby`, or `tooltip`.',
  },
];

function collectFiles(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    if (ignoredDirs.has(entry)) {
      continue;
    }

    const fullPath = join(dir, entry);
    const stats = statSync(fullPath);

    if (stats.isDirectory()) {
      collectFiles(fullPath, files);
      continue;
    }

    if (!fullPath.endsWith('.ts') && !fullPath.endsWith('.tsx')) {
      continue;
    }

    const relPath = relative(rootDir, fullPath);
    if (ignoredFiles.has(relPath)) {
      continue;
    }

    files.push(fullPath);
  }

  return files;
}

function getLineNumber(source, index) {
  return source.slice(0, index).split('\n').length;
}

function getTagSnippet(source, startIndex) {
  let cursor = startIndex;
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let inTemplate = false;
  let braceDepth = 0;

  while (cursor < source.length) {
    const char = source[cursor];
    const previous = source[cursor - 1];

    if (char === "'" && previous !== '\\' && !inDoubleQuote && !inTemplate) {
      inSingleQuote = !inSingleQuote;
    } else if (char === '"' && previous !== '\\' && !inSingleQuote && !inTemplate) {
      inDoubleQuote = !inDoubleQuote;
    } else if (char === '`' && previous !== '\\' && !inSingleQuote && !inDoubleQuote) {
      inTemplate = !inTemplate;
    } else if (!inSingleQuote && !inDoubleQuote && !inTemplate) {
      if (char === '{') {
        braceDepth += 1;
      } else if (char === '}') {
        braceDepth = Math.max(0, braceDepth - 1);
      } else if (char === '>' && braceDepth === 0) {
        return source.slice(startIndex, cursor + 1);
      }
    }

    cursor += 1;
  }

  return source.slice(startIndex);
}

function findViolations(filePath) {
  const source = readFileSync(filePath, 'utf8');
  const relPath = relative(rootDir, filePath);
  const violations = [];

  for (const rule of componentRules) {
    const matches = source.matchAll(rule.openTagPattern);

    for (const match of matches) {
      const startIndex = match.index ?? 0;
      const tagSnippet = getTagSnippet(source, startIndex);
      const hasRequiredProp = rule.requiredProps.some((prop) => tagSnippet.includes(prop));

      if (hasRequiredProp) {
        continue;
      }

      violations.push({
        filePath: relPath,
        line: getLineNumber(source, startIndex),
        component: rule.name,
        message: rule.message,
      });
    }
  }

  return violations;
}

const files = collectFiles(srcDir);
const violations = files.flatMap(findViolations);

if (violations.length === 0) {
  console.log('design:check passed');
  process.exit(0);
}

console.error('design:check found issues:');
for (const violation of violations) {
  console.error(
    `- ${violation.filePath}:${violation.line} ${violation.component} ${violation.message}`,
  );
}

process.exit(1);
