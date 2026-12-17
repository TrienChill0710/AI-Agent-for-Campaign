import { CircleAlert, TriangleAlert } from 'lucide-react';
import type { CalloutTone } from '../engine/types';
import styles from './Callout.module.css';

export interface CalloutProps {
  tone?: CalloutTone;
  title: string;
  body: string;
}

/**
 * Fiora/Callout — one component, three tones. Default asks to confirm a large
 * change, Warning flags a side effect, Error says what failed and why.
 * Buttons always sit outside the callout.
 */
export function Callout({ tone = 'default', title, body }: CalloutProps) {
  const Icon = tone === 'warning' ? TriangleAlert : tone === 'error' ? CircleAlert : null;
  return (
    <div className={`${styles.root} ${styles[tone]}`} role={tone === 'error' ? 'alert' : undefined}>
      {Icon && (
        <span className={styles.icon}>
          <Icon size={16} aria-hidden='true' />
        </span>
      )}
      <div className={styles.text}>
        <p className={styles.title}>{title}</p>
        <p className={styles.body}>{body}</p>
      </div>
    </div>
  );
}
