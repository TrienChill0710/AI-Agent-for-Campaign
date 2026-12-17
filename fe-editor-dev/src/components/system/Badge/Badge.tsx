import styles from '@/styles/system/Badge.module.css';

export type BadgeState = 'active' | 'paused' | 'draft' | 'danger' | 'info';

export type BadgeProps = {
  state?: BadgeState;
  label?: string;
  className?: string;
};

const LABELS: Record<BadgeState, string> = {
  active: 'Active',
  paused: 'Paused',
  draft: 'Draft',
  danger: 'Overdue',
  info: 'Info',
};

export default function Badge({ state = 'active', label, className }: BadgeProps) {
  return (
    <span className={[styles.root, styles[state], className].filter(Boolean).join(' ')}>
      {label ?? LABELS[state]}
    </span>
  );
}
