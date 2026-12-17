import type React from 'react';

/** The input rules under a buyer preview's fields. */
export default function BuyerPreviewRulesList({
  rules,
}: {
  rules: readonly string[];
}): React.ReactElement {
  return (
    <ul className='t10-regular flex list-disc flex-col gap-1 pl-4 text-(--content-neutral-medium)'>
      {rules.map((rule) => (
        <li key={rule}>{rule}</li>
      ))}
    </ul>
  );
}
