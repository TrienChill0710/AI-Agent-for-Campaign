'use client';

import { Button } from 'react-aria-components';
import { TEST_COMMANDS } from '../engine/scenarios';
import styles from './CommandList.module.css';

/** `/test` reply: every command with its pass condition ("Đúng khi…"). Click to run. */
export function CommandList({
  onRun,
  disabled,
}: {
  onRun: (command: string) => void;
  disabled?: boolean;
}) {
  return (
    <ul className={styles.list}>
      {TEST_COMMANDS.map((command) => (
        <li key={command.name}>
          <Button
            className={styles.row}
            isDisabled={disabled}
            onPress={() => onRun(`/test ${command.name}`)}
          >
            <span className={styles.head}>
              <code className={styles.command}>/test {command.name}</code>
              <span className={styles.pattern}>{command.pattern}</span>
            </span>
            <span className={styles.check}>Đúng khi: {command.check}</span>
          </Button>
        </li>
      ))}
    </ul>
  );
}
