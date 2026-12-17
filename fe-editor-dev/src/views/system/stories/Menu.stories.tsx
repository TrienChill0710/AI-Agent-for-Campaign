'use client';

import {
  Archive,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  FolderInput,
  Image,
  LayoutTemplate,
  Pencil,
  Share2,
  Trash2,
  Type,
} from 'lucide-react';
import { useState } from 'react';
import type { PopoverProps, Selection } from 'react-aria-components';
import { SubmenuTrigger } from 'react-aria-components';
import Button from '@/components/system/Button/Button';
import Menu, {
  MenuItem,
  MenuSection,
  MenuSeparator,
  MenuTrigger,
} from '@/components/system/Menu/Menu';
import { Readout, Story, Variant } from '../StoryKit';

const PLACEMENTS: NonNullable<PopoverProps['placement']>[] = [
  'bottom start',
  'bottom end',
  'top start',
];

const SORT_OPTIONS = [
  { id: 'updated', label: 'Last updated' },
  { id: 'created', label: 'Date created' },
  { id: 'name', label: 'Name' },
];

const EXPORT_FORMATS = [
  { id: 'png', label: 'PNG' },
  { id: 'jpg', label: 'JPG' },
  { id: 'svg', label: 'SVG' },
  { id: 'pdf', label: 'PDF' },
];

const FOLDERS = ['Holiday 2026', 'Best sellers', 'Drafts'];

function TriggerButton({ children }: { children: string }) {
  return (
    <Button
      variant='outline'
      color='neutral'
      size='medium'
      icon='right'
      iconElement={<ChevronDown size={20} />}
    >
      {children}
    </Button>
  );
}

function selectionToList(selection: Selection, allKeys: string[]) {
  const keys = selection === 'all' ? allKeys : [...selection].map(String);
  return keys.length > 0 ? keys.join(', ') : 'none';
}

export default function MenuStories() {
  const [lastAction, setLastAction] = useState('none');
  const [sortBy, setSortBy] = useState<Selection>(new Set(['updated']));
  const [formats, setFormats] = useState<Selection>(new Set(['png', 'pdf']));
  const [isOpen, setIsOpen] = useState(false);

  const isSelected = (selection: Selection, id: string) => selection === 'all' || selection.has(id);

  return (
    <>
      <Story
        title='Item content'
        description='MenuItem takes startContent, a keyboard shortcut, a description line and endContent around its label. Open each menu to compare.'
        layout='grid'
      >
        <Variant label='startContent + shortcut'>
          <MenuTrigger>
            <TriggerButton>Open layer menu</TriggerButton>
            <Menu>
              <MenuItem
                id='copy'
                textValue='Copy layer'
                startContent={<Copy size={16} />}
                shortcut={['cmd', 'C']}
              >
                Copy layer
              </MenuItem>
              <MenuItem
                id='rename'
                textValue='Rename layer'
                startContent={<Pencil size={16} />}
                shortcut={['cmd', 'R']}
              >
                Rename layer
              </MenuItem>
              <MenuItem
                id='export'
                textValue='Export layer'
                startContent={<Download size={16} />}
                shortcut={['cmd', 'shift', 'E']}
              >
                Export layer
              </MenuItem>
            </Menu>
          </MenuTrigger>
        </Variant>
        <Variant label='description'>
          <MenuTrigger>
            <TriggerButton>Open add menu</TriggerButton>
            <Menu>
              <MenuItem
                id='text'
                textValue='Text'
                startContent={<Type size={16} />}
                description='Add a headline or a personalized name'
              >
                Text
              </MenuItem>
              <MenuItem
                id='image'
                textValue='Image'
                startContent={<Image size={16} />}
                description='Upload from your device or library'
              >
                Image
              </MenuItem>
              <MenuItem
                id='template'
                textValue='Template'
                startContent={<LayoutTemplate size={16} />}
                description='Start from a ready-made layout'
              >
                Template
              </MenuItem>
            </Menu>
          </MenuTrigger>
        </Variant>
        <Variant label='endContent'>
          <MenuTrigger>
            <TriggerButton>Open share menu</TriggerButton>
            <Menu>
              <MenuItem id='link' textValue='Copy share link' endContent={<Share2 size={16} />}>
                Copy share link
              </MenuItem>
              <MenuItem
                id='download'
                textValue='Download mockups'
                endContent={<Download size={16} />}
              >
                Download mockups
              </MenuItem>
            </Menu>
          </MenuTrigger>
        </Variant>
      </Story>

      <Story
        title='States'
        description='The danger variant marks destructive actions. isDisabled on an item, or disabledKeys on the menu, dims the item and blocks it.'
        layout='grid'
      >
        <Variant label='danger'>
          <MenuTrigger>
            <TriggerButton>Open artwork menu</TriggerButton>
            <Menu>
              <MenuItem id='duplicate' textValue='Duplicate' startContent={<Copy size={16} />}>
                Duplicate
              </MenuItem>
              <MenuItem id='archive' textValue='Archive' startContent={<Archive size={16} />}>
                Archive
              </MenuItem>
              <MenuItem
                id='delete'
                textValue='Delete artwork'
                variant='danger'
                startContent={<Trash2 size={16} />}
              >
                Delete artwork
              </MenuItem>
            </Menu>
          </MenuTrigger>
        </Variant>
        <Variant label='isDisabled'>
          <MenuTrigger>
            <TriggerButton>Open campaign menu</TriggerButton>
            <Menu>
              <MenuItem id='edit' textValue='Edit campaign' startContent={<Pencil size={16} />}>
                Edit campaign
              </MenuItem>
              <MenuItem
                id='export'
                textValue='Export mockups'
                startContent={<Download size={16} />}
                description='Publish the campaign first'
                isDisabled
              >
                Export mockups
              </MenuItem>
              <MenuItem
                id='delete'
                textValue='Delete campaign'
                variant='danger'
                startContent={<Trash2 size={16} />}
                isDisabled
              >
                Delete campaign
              </MenuItem>
            </Menu>
          </MenuTrigger>
        </Variant>
        <Variant label="disabledKeys={['archive']}">
          <MenuTrigger>
            <TriggerButton>Open mockup menu</TriggerButton>
            <Menu disabledKeys={['archive']}>
              <MenuItem id='duplicate' textValue='Duplicate' startContent={<Copy size={16} />}>
                Duplicate
              </MenuItem>
              <MenuItem id='archive' textValue='Archive' startContent={<Archive size={16} />}>
                Archive
              </MenuItem>
            </Menu>
          </MenuTrigger>
        </Variant>
      </Story>

      <Story
        title='Submenus, sections and separators'
        description='SubmenuTrigger from react-aria-components nests a second Menu under an item. MenuSection groups items under an optional title, and MenuSeparator is a standalone divider.'
        layout='grid'
      >
        <Variant label='SubmenuTrigger'>
          <MenuTrigger>
            <TriggerButton>Open nested menu</TriggerButton>
            <Menu>
              <MenuItem id='duplicate' textValue='Duplicate' startContent={<Copy size={16} />}>
                Duplicate
              </MenuItem>
              <SubmenuTrigger>
                <MenuItem
                  id='move'
                  textValue='Move to folder'
                  startContent={<FolderInput size={16} />}
                  endContent={<ChevronRight size={16} />}
                >
                  Move to folder
                </MenuItem>
                <Menu placement='right top'>
                  {FOLDERS.map((folder) => (
                    <MenuItem key={folder} id={folder} textValue={folder}>
                      {folder}
                    </MenuItem>
                  ))}
                </Menu>
              </SubmenuTrigger>
              <MenuItem
                id='delete'
                textValue='Delete'
                variant='danger'
                startContent={<Trash2 size={16} />}
              >
                Delete
              </MenuItem>
            </Menu>
          </MenuTrigger>
        </Variant>
        <Variant label='MenuSection'>
          <MenuTrigger>
            <TriggerButton>Open sectioned menu</TriggerButton>
            <Menu>
              <MenuSection title='Edit'>
                <MenuItem
                  id='copy'
                  textValue='Copy'
                  startContent={<Copy size={16} />}
                  shortcut={['cmd', 'C']}
                >
                  Copy
                </MenuItem>
                <MenuItem
                  id='rename'
                  textValue='Rename'
                  startContent={<Pencil size={16} />}
                  shortcut={['cmd', 'R']}
                >
                  Rename
                </MenuItem>
              </MenuSection>
              <MenuSection title='Organize'>
                <MenuItem
                  id='move'
                  textValue='Move to folder'
                  startContent={<FolderInput size={16} />}
                >
                  Move to folder
                </MenuItem>
                <MenuItem id='archive' textValue='Archive' startContent={<Archive size={16} />}>
                  Archive
                </MenuItem>
              </MenuSection>
              <MenuSection aria-label='Danger zone'>
                <MenuItem
                  id='delete'
                  textValue='Delete'
                  variant='danger'
                  startContent={<Trash2 size={16} />}
                  shortcut={['delete']}
                >
                  Delete
                </MenuItem>
              </MenuSection>
            </Menu>
          </MenuTrigger>
        </Variant>
        <Variant label='MenuSeparator'>
          <MenuTrigger>
            <TriggerButton>Open separated menu</TriggerButton>
            <Menu>
              <MenuItem id='duplicate' textValue='Duplicate' startContent={<Copy size={16} />}>
                Duplicate
              </MenuItem>
              <MenuItem id='download' textValue='Download' startContent={<Download size={16} />}>
                Download
              </MenuItem>
              <MenuSeparator />
              <MenuItem
                id='delete'
                textValue='Delete'
                variant='danger'
                startContent={<Trash2 size={16} />}
              >
                Delete
              </MenuItem>
            </Menu>
          </MenuTrigger>
        </Variant>
      </Story>

      <Story
        title='Selection'
        description='selectionMode keeps a set of selected keys. The menu draws no indicator itself, so render one in endContent.'
        layout='grid'
      >
        <Variant label='single' stack>
          <MenuTrigger>
            <TriggerButton>Open sort menu</TriggerButton>
            <Menu
              selectionMode='single'
              disallowEmptySelection
              selectedKeys={sortBy}
              onSelectionChange={setSortBy}
            >
              {SORT_OPTIONS.map((option) => (
                <MenuItem
                  key={option.id}
                  id={option.id}
                  textValue={option.label}
                  endContent={isSelected(sortBy, option.id) ? <Check size={16} /> : undefined}
                >
                  {option.label}
                </MenuItem>
              ))}
            </Menu>
          </MenuTrigger>
          <div className='flex flex-wrap gap-2'>
            <Readout label='selectedKeys'>
              {selectionToList(
                sortBy,
                SORT_OPTIONS.map((option) => option.id),
              )}
            </Readout>
          </div>
        </Variant>
        <Variant label='multiple' stack>
          <MenuTrigger>
            <TriggerButton>Open formats menu</TriggerButton>
            <Menu selectionMode='multiple' selectedKeys={formats} onSelectionChange={setFormats}>
              {EXPORT_FORMATS.map((format) => (
                <MenuItem
                  key={format.id}
                  id={format.id}
                  textValue={format.label}
                  endContent={isSelected(formats, format.id) ? <Check size={16} /> : undefined}
                >
                  {format.label}
                </MenuItem>
              ))}
            </Menu>
          </MenuTrigger>
          <div className='flex flex-wrap gap-2'>
            <Readout label='selectedKeys'>
              {selectionToList(
                formats,
                EXPORT_FORMATS.map((format) => format.id),
              )}
            </Readout>
          </div>
        </Variant>
      </Story>

      <Story
        title='Placement'
        description='placement sets the side and alignment of the menu relative to its trigger; bottom start is the default.'
        layout='grid'
      >
        {PLACEMENTS.map((placement) => (
          <Variant key={placement} label={placement}>
            <MenuTrigger>
              <TriggerButton>{`Open ${placement} menu`}</TriggerButton>
              <Menu placement={placement} offset={8}>
                <MenuItem id='duplicate' textValue='Duplicate'>
                  Duplicate
                </MenuItem>
                <MenuItem id='archive' textValue='Archive'>
                  Archive
                </MenuItem>
              </Menu>
            </MenuTrigger>
          </Variant>
        ))}
      </Story>

      <Story
        title='Interactive'
        description='onAction receives the key of the chosen item. MenuTrigger accepts isOpen and onOpenChange when the open state lives outside the menu.'
        layout='grid'
      >
        <Variant label='onAction' stack>
          <MenuTrigger>
            <TriggerButton>Open actions menu</TriggerButton>
            <Menu onAction={(key) => setLastAction(String(key))}>
              <MenuItem id='rename' textValue='Rename' startContent={<Pencil size={16} />}>
                Rename
              </MenuItem>
              <MenuItem id='duplicate' textValue='Duplicate' startContent={<Copy size={16} />}>
                Duplicate
              </MenuItem>
              <MenuItem id='archive' textValue='Archive' startContent={<Archive size={16} />}>
                Archive
              </MenuItem>
            </Menu>
          </MenuTrigger>
          <div className='flex flex-wrap gap-2'>
            <Readout label='last action'>{lastAction}</Readout>
          </div>
        </Variant>
        <Variant label='isOpen + onOpenChange' stack>
          <MenuTrigger isOpen={isOpen} onOpenChange={setIsOpen}>
            <TriggerButton>Open controlled menu</TriggerButton>
            <Menu>
              <MenuItem id='rename' textValue='Rename'>
                Rename
              </MenuItem>
              <MenuItem id='duplicate' textValue='Duplicate'>
                Duplicate
              </MenuItem>
            </Menu>
          </MenuTrigger>
          <div className='flex flex-wrap gap-2'>
            <Readout label='isOpen'>{String(isOpen)}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
