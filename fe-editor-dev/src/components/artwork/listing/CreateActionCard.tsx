'use client';

import classNames from 'classnames';
import Button from '@/components/system/Button/Button';
import { getCreateCardArt } from '@/constants/artwork.constants';
import type { CreateActionKind } from '@/types/artwork.types';
import styles from '@/components/artwork/artwork.module.css';

interface CreateActionCardProps {
  kind: CreateActionKind;
  onPress: () => void;
}

export default function CreateActionCard({ kind, onPress }: CreateActionCardProps) {
  const art = getCreateCardArt(kind);
  const BackArt = art.back;
  const FrontArt = art.front;

  return (
    <Button
      variant='ghost'
      color='neutral'
      size='medium'
      className={classNames(styles.createCard, art.cardClassName)}
      wrapperClassName={styles.buttonWrapFull}
      onPress={onPress}
    >
      <span className={styles.createCardLabel}>{art.label}</span>
      <BackArt className={styles.createCardBack} />
      <FrontArt className={styles.createCardFront} />
    </Button>
  );
}
