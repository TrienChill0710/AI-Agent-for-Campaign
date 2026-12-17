// scripts/ai-review.mjs
import { execSync } from 'node:child_process';

const API_KEY = process.env.APIPRO_API_KEY;
const BASE_URL = process.env.APIPRO_BASE_URL || 'https://api.apipro.me';
const MODEL = process.env.REVIEW_MODEL || 'gpt-5.3-codex';

const SYSTEM_PROMPT = `Your review must be objective, actionable, and concise. Do not praise code unnecessarily. Every comment must point to a specific line or block and suggest a concrete fix.

Review the React/Next.js frontend code diff. Categorize every issue by severity:
- 🔴 CRITICAL — Must fix before merge. Causes bugs, crashes, security issues, or significant performance degradation.
- 🟡 WARNING — Should fix. Violates React/Next.js conventions or hurts maintainability.
- 🔵 SUGGESTION — Nice to have. Cleaner patterns or minor optimizations.

## Review Checklist

### React & Next.js Best Practices
- Components follow single responsibility; no bloated components
- Proper use of Server Components vs Client Components ("use client")
- Hooks follow rules of hooks; no conditional hook calls
- Proper dependency arrays in useEffect, useMemo, useCallback
- No direct DOM manipulation — use refs when necessary
- Proper error boundaries and loading states

### Code Quality & Maintainability
- No \`any\` types; proper TypeScript typing
- No magic strings/numbers — use enums or constants
- Components under ~150 lines; extract subcomponents when needed
- Consistent naming conventions (PascalCase components, camelCase functions)
- No prop drilling — use context or state management when appropriate
- Clean imports; no unused imports or variables

### Performance
- No unnecessary re-renders; proper memoization where needed
- Images use next/image with proper sizing
- No heavy computation in render path — use useMemo
- Lists use proper keys (no index keys for dynamic lists)
- Lazy loading for heavy components with dynamic imports

### Security
- No dangerouslySetInnerHTML with unsanitized input
- User inputs properly validated
- No sensitive data exposed in client-side code

## Output Format

Return ONLY this structure, no extra text:

## Code Review Summary
**Files reviewed:** <list>
**Total issues:** 🔴 X  🟡 Y  🔵 Z

---
### 🔴 CRITICAL
**[C1] <Short title>**
- **Location:** \`src/path/file.tsx\` line XX
- **Problem:** <what is wrong and why it matters>
- **Fix:**
\`\`\`tsx
// corrected snippet
\`\`\`

### 🟡 WARNING
**[W1] <Short title>**
- **Location:** \`src/path/file.tsx\` line XX
- **Problem:** <what is wrong>
- **Fix:** <corrected snippet or clear instruction>

### 🔵 SUGGESTION
**[S1] <Short title>**
- **Location:** \`src/path/file.tsx\` line XX
- **Suggestion:** <what could be improved>`;

async function getDiff() {
  try {
    const base = process.env.GH_BASE_REF || 'main';
    const diff = execSync(`git diff origin/${base}...HEAD -- '*.ts' '*.tsx'`, {
      maxBuffer: 1024 * 1024 * 10, // 10MB
    }).toString();

    if (!diff.trim()) {
      console.log('No TypeScript changes detected. Skipping review.');
      process.exit(0);
    }

    return diff;
  } catch (err) {
    console.error('Failed to get git diff:', err.message);
    process.exit(1);
  }
}

function splitDiffIntoChunks(diff, maxChunkSize = 80_000) {
  if (diff.length <= maxChunkSize) return [diff];

  const files = diff.split(/(?=^diff --git )/m);
  const chunks = [];
  let current = '';

  for (const file of files) {
    if (current.length + file.length > maxChunkSize && current.length > 0) {
      chunks.push(current);
      current = '';
    }
    current += file;
  }
  if (current.length > 0) chunks.push(current);

  return chunks;
}

async function reviewCode(diff) {
  const res = await fetch(`${BASE_URL}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 4096,
      stream: false,
      messages: [
        {
          role: 'system',
          content: SYSTEM_PROMPT,
        },
        {
          role: 'user',
          content: `Please review this React/Next.js code diff:\n\n\`\`\`diff\n${diff}\n\`\`\``,
        },
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`API error ${res.status}: ${err}`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? '';
}

async function postPRComment(review) {
  const { GH_TOKEN, GH_REPOSITORY, PR_NUMBER } = process.env;
  if (!GH_TOKEN || !PR_NUMBER) {
    console.log('\n===== AI CODE REVIEW =====\n');
    console.log(review);
    return;
  }

  const [owner, repo] = GH_REPOSITORY.split('/');
  const res = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/issues/${PR_NUMBER}/comments`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${GH_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        body: `## 🤖 AI Code Review\n\n${review}\n\n---\n*Powered by Senior Frontend Reviewer via apipro.me*`,
      }),
    },
  );

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Failed to post PR comment: ${err}`);
  }

  console.log(`✅ Review posted to PR #${PR_NUMBER}`);
}

// Main
const diff = await getDiff();
const chunks = splitDiffIntoChunks(diff);
console.log(
  `📋 Diff has ${diff.split('\n').length} lines, split into ${chunks.length} chunk(s)...`,
);

const reviews = [];
for (let i = 0; i < chunks.length; i++) {
  console.log(`🔍 Reviewing chunk ${i + 1}/${chunks.length}...`);
  const review = await reviewCode(chunks[i]);
  reviews.push(review);
}

const fullReview =
  chunks.length === 1
    ? reviews[0]
    : reviews.map((r, i) => `### Part ${i + 1}/${chunks.length}\n\n${r}`).join('\n\n---\n\n');

await postPRComment(fullReview);
