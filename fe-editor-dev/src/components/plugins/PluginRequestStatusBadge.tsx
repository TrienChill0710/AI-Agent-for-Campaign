import Badge, { type BadgeState } from '@/components/system/Badge/Badge';
import {
  PLUGIN_REQUEST_STATUS_LABELS,
  type PluginRequestStatus,
} from '@/types/plugin-request.types';

const STATE: Record<PluginRequestStatus, BadgeState> = {
  submitted: 'draft',
  in_review: 'paused',
  in_progress: 'paused',
  done: 'active',
  rejected: 'danger',
};

export default function PluginRequestStatusBadge({ status }: { status: PluginRequestStatus }) {
  return <Badge state={STATE[status]} label={PLUGIN_REQUEST_STATUS_LABELS[status]} />;
}
