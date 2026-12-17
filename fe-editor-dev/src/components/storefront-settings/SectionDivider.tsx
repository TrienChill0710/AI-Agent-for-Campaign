import styles from '@/styles/StorefrontSettings.module.css';

/** 1px hairline separating settings groups inside a card. */
export default function SectionDivider() {
  return <hr className={styles.divider} />;
}
