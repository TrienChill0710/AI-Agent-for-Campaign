'use client';

import SectionDivider from '@/components/storefront-settings/SectionDivider';
import SettingsMenuRow from '@/components/storefront-settings/SettingsMenuRow';
import { SettingsScreen } from '@/enums/storefront-settings.enum';
import { Fragment } from 'react';

/** The three behaviors, in Figma order (`190:233693`). */
const MENU_ROWS: ReadonlyArray<{
  screen: SettingsScreen;
  title: string;
  description: string;
}> = [
  {
    screen: SettingsScreen.PREVIEW_INTERACTION,
    title: 'Preview image & interaction',
    description: 'Customize how buyers interact with personalization',
  },
  {
    screen: SettingsScreen.OPTION_STYLES,
    title: 'Option styles',
    description: 'Change personalized option style and looks',
  },
  {
    screen: SettingsScreen.CTA_BUTTONS,
    title: 'CTA buttons',
    description: 'Match the call to action to your storefront brand.',
  },
];

export interface SettingsMenuProps {
  onOpen: (screen: SettingsScreen) => void;
}

/**
 * Sidebar menu root: the three behaviors, hairline-separated.
 *
 * Dividers sit *between* rows only — none above the first or below the last.
 */
export default function SettingsMenu({ onOpen }: SettingsMenuProps) {
  return (
    <>
      {MENU_ROWS.map((row, index) => (
        <Fragment key={row.screen}>
          {index > 0 && <SectionDivider />}
          <SettingsMenuRow
            title={row.title}
            description={row.description}
            onOpen={() => onOpen(row.screen)}
          />
        </Fragment>
      ))}
    </>
  );
}
