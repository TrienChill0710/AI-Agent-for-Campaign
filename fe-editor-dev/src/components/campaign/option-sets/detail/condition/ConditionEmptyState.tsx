'use client';

import EmptyCondition from '@/assets/images/campaign/empty_condition.svg';
import PanelEmptyState from '../../PanelEmptyState';

export default function ConditionEmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <PanelEmptyState
      icon={<EmptyCondition aria-hidden='true' />}
      title='No condition yet'
      description='Add or create your first condition to get started.'
      actionLabel='Add condition'
      onAction={onAdd}
    />
  );
}
