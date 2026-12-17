import styles from './PlanList.module.css';

/** Fiora/Plan item stack — numbered steps of a proposed plan. */
export function PlanList({ items }: { items: string[] }) {
  return (
    <ol className={styles.list}>
      {items.map((item, index) => (
        <li key={item} className={styles.item}>
          <span className={styles.number}>{index + 1}</span>
          <span className={styles.label}>{item}</span>
        </li>
      ))}
    </ol>
  );
}
