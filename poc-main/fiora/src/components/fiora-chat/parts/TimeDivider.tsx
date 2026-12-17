import styles from './TimeDivider.module.css';

const DAY_MS = 86_400_000;

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/**
 * "11:44 PM" today · "Yesterday, 11:44 PM" · "Monday, 11:44 PM" within a week ·
 * "Dec 12, 11:44 PM" older · "Dec 12, 2025, 11:44 PM" another year. 12h or 24h
 * follows the user's locale.
 */
export function formatChatTime(at: Date, now: Date = new Date(), locale?: string) {
  const time = at.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });
  const days = Math.round((startOfDay(now) - startOfDay(at)) / DAY_MS);
  if (days <= 0) return time;
  if (days === 1) return `Yesterday, ${time}`;
  if (days < 7) return `${at.toLocaleDateString(locale, { weekday: 'long' })}, ${time}`;
  const sameYear = at.getFullYear() === now.getFullYear();
  const date = at.toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
  return `${date}, ${time}`;
}

/** Fiora/Time divider — centred time that separates chat sessions. Only before a user message. */
export function TimeDivider({ at, now }: { at: Date; now?: Date }) {
  return (
    <div className={styles.root}>
      <time className={styles.time} dateTime={at.toISOString()}>
        {formatChatTime(at, now)}
      </time>
    </div>
  );
}
