'use client';

import { createCondition } from '@makeit-pod/core/personalization/conditions/conditions';
import type { CampaignOption } from '@makeit-pod/core/personalization/options/types';
import type { OptionActions } from '../../optionActions';
import ConditionBuilder from './ConditionBuilder';
import ConditionEmptyState from './ConditionEmptyState';

interface ConditionEditorProps {
  targets: CampaignOption[];
  options: CampaignOption[];
  actions: OptionActions;
  pageIdOf?: (option: CampaignOption) => number | null;
  className?: string;
}

export default function ConditionEditor({
  targets,
  options,
  actions,
  pageIdOf,
  className,
}: ConditionEditorProps) {
  const targetIds = new Set(targets.map((target) => target.id));
  const conditions = targets[0]?.conditions ?? [];
  const targetPageId = targets[0] && pageIdOf?.(targets[0]);
  const sources = options.filter(
    (option) => !targetIds.has(option.id) && (!pageIdOf || pageIdOf(option) === targetPageId),
  );

  if (targets.length === 0) return null;
  if (conditions.length === 0) {
    return <ConditionEmptyState onAdd={() => actions.addCondition(targetIds, createCondition())} />;
  }

  return (
    <ConditionBuilder
      className={className}
      targets={targets}
      sources={sources}
      conditions={conditions}
      logic={targets[0].conditionLogic ?? 'and'}
      onAdd={() => actions.addCondition(targetIds, createCondition())}
      onUpdate={(conditionId, patch) => actions.updateCondition(targetIds, conditionId, patch)}
      onRemove={(conditionId) => actions.removeCondition(targetIds, conditionId)}
      onLogicChange={(logic) => actions.setConditionLogic(targetIds, logic)}
    />
  );
}
