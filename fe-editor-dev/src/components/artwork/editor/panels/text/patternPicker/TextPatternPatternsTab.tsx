'use client';

import { History, Upload } from 'lucide-react';
import type React from 'react';
import PlayingCardsFanIcon from '@/assets/icons/playing-cards-fan.svg';
import { useState } from 'react';
import SearchNoResult from '@/components/artwork/editor/panels/presets/shared/SearchNoResult';
import Button from '@/components/system/Button/Button';
import SearchField from '@/components/system/SearchField/SearchField';
import {
  PRESET_PATTERN_STYLES,
  patternChoiceKey,
  presetPatternChoice,
  type PatternChoice,
} from '@/lib/artwork/patternChoice';
import { PatternTile, PatternTileGrid, patternChoiceLabel } from './PatternTile';

const SHOWN_PER_GROUP = 6;

export type PatternViewAll = 'uploaded' | 'recent';

const PRESET_CHOICES = PRESET_PATTERN_STYLES.map(presetPatternChoice);

function GroupHeader({
  icon,
  title,
  onViewAll,
}: {
  icon: React.ReactNode;
  title: string;
  onViewAll?: () => void;
}): React.ReactElement {
  return (
    <div className='flex h-5 items-center gap-2'>
      <span className='flex size-4 shrink-0 items-center justify-center text-(--content-neutral-strong)'>
        {icon}
      </span>
      <span className='t12-semibold min-w-0 flex-1 truncate text-(--content-neutral-strong)'>
        {title}
      </span>
      {onViewAll ? (
        <button
          type='button'
          onClick={onViewAll}
          className='t12-medium cursor-pointer text-(--content-neutral-medium) outline-none hover:text-(--content-neutral-strong)'
        >
          View all
        </button>
      ) : null}
    </div>
  );
}

function Group({ children }: { children: React.ReactNode }): React.ReactElement {
  return (
    <section className='flex flex-col gap-4 border-b border-(--border-neutral-light) px-4 py-5 last:border-b-0'>
      {children}
    </section>
  );
}

function EmptyGroupText({ children }: { children: React.ReactNode }): React.ReactElement {
  return <p className='t12-regular m-0 text-(--content-neutral-medium)'>{children}</p>;
}

interface TextPatternPatternsTabProps {
  uploaded: PatternChoice[];
  isUploadedLoading: boolean;
  recent: PatternChoice[];
  selectedKey: string | null;
  onSelect: (choice: PatternChoice) => void;
  onDeleteUploaded: (choice: PatternChoice) => void;
  onViewAll: (kind: PatternViewAll) => void;
  onUpload: () => void;
}

export default function TextPatternPatternsTab({
  uploaded,
  isUploadedLoading,
  recent,
  selectedKey,
  onSelect,
  onDeleteUploaded,
  onViewAll,
  onUpload,
}: TextPatternPatternsTabProps): React.ReactElement {
  const [query, setQuery] = useState('');
  const keyword = query.trim().toLowerCase();

  const tile = (choice: PatternChoice, options: { large?: boolean; deletable?: boolean } = {}) => (
    <PatternTile
      key={patternChoiceKey(choice)}
      choice={choice}
      large={options.large}
      selected={patternChoiceKey(choice) === selectedKey}
      onSelect={onSelect}
      onDelete={options.deletable ? () => onDeleteUploaded(choice) : undefined}
    />
  );

  const matches = keyword
    ? [...uploaded, ...PRESET_CHOICES].filter((choice) =>
        patternChoiceLabel(choice).toLowerCase().includes(keyword),
      )
    : [];

  return (
    <>
      <div className='shrink-0 border-b border-(--border-neutral-light) px-4 pt-5 pb-4.75'>
        <SearchField
          aria-label='Search patterns'
          placeholder='Search patterns...'
          value={query}
          onChange={setQuery}
          size='small'
        />
      </div>
      <div className='min-h-0 flex-1 overflow-y-auto'>
        {keyword ? (
          matches.length > 0 ? (
            <PatternTileGrid className='px-4 py-5'>
              {matches.map((choice) => tile(choice))}
            </PatternTileGrid>
          ) : (
            <div className='px-4 py-5'>
              <SearchNoResult />
            </div>
          )
        ) : (
          <>
            <Group>
              <GroupHeader
                icon={<Upload size={16} />}
                title='Uploaded patterns'
                onViewAll={uploaded.length > 0 ? () => onViewAll('uploaded') : undefined}
              />
              {isUploadedLoading ? (
                <PatternTileGrid>
                  {Array.from({ length: SHOWN_PER_GROUP }, (_, index) => (
                    <span
                      key={index}
                      className='aspect-square animate-pulse rounded-xl bg-(--background-neutral-light)'
                    />
                  ))}
                </PatternTileGrid>
              ) : uploaded.length > 0 ? (
                <PatternTileGrid>
                  {uploaded
                    .slice(0, SHOWN_PER_GROUP)
                    .map((choice) => tile(choice, { deletable: true }))}
                </PatternTileGrid>
              ) : (
                <EmptyGroupText>No uploaded patterns yet</EmptyGroupText>
              )}
            </Group>
            <Group>
              <GroupHeader
                icon={<History size={16} />}
                title='Recently used'
                onViewAll={recent.length > 0 ? () => onViewAll('recent') : undefined}
              />
              {recent.length > 0 ? (
                <PatternTileGrid>
                  {recent.slice(0, SHOWN_PER_GROUP).map((choice) => tile(choice))}
                </PatternTileGrid>
              ) : (
                <EmptyGroupText>No recently used patterns</EmptyGroupText>
              )}
            </Group>
            <Group>
              <GroupHeader icon={<PlayingCardsFanIcon className='size-4' />} title='All patterns' />
              <PatternTileGrid large>
                {PRESET_CHOICES.map((choice) => tile(choice, { large: true }))}
              </PatternTileGrid>
            </Group>
          </>
        )}
      </div>
      <div className='shrink-0 border-t border-(--border-neutral-light) px-4 pt-4 pb-3.75'>
        <Button
          variant='outline'
          color='neutral'
          size='small'
          onPress={onUpload}
          className='w-full justify-center'
          wrapperClassName='flex w-full'
        >
          Upload pattern
        </Button>
      </div>
    </>
  );
}
