import { ChevronDown } from 'lucide-react';
import Text from '@/components/system/Text/Text';
import styles from '@/styles/StorefrontSettings.module.css';

export interface SectionHeaderProps {
  title: string;
  description?: string;
  /**
   * Current disclosure state. Pass together with `onToggle` to make the header
   * a real collapse control; omit both for a static header with no chevron.
   */
  isExpanded?: boolean;
  onToggle?: () => void;
}

/**
 * Card header: title, optional description, optional collapse control.
 *
 * The disclosure is controlled — the owning section holds the state, so a tab
 * can collapse several sections coherently (design spec §9 pattern C).
 */
export default function SectionHeader({
  title,
  description,
  isExpanded,
  onToggle,
}: SectionHeaderProps) {
  const text = (
    <div className={styles.sectionHeaderText}>
      <Text as='h2' size='18' weight='semibold'>
        {title}
      </Text>
      {description && (
        <Text size='14' weight='regular' color='muted'>
          {description}
        </Text>
      )}
    </div>
  );

  if (!onToggle) {
    return <header className={styles.sectionHeader}>{text}</header>;
  }

  return (
    <header className={styles.sectionHeader}>
      <button
        type='button'
        className={styles.sectionHeaderToggle}
        aria-expanded={isExpanded ?? false}
        onClick={onToggle}
      >
        {text}
        <ChevronDown
          size={24}
          className={[styles.sectionHeaderIcon, isExpanded && styles.sectionHeaderIconOpen]
            .filter(Boolean)
            .join(' ')}
          aria-hidden
        />
      </button>
    </header>
  );
}
