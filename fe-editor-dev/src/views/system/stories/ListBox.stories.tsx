'use client';

import { Coffee, type LucideIcon, Shirt, ShoppingBag, Sticker } from 'lucide-react';
import { useState } from 'react';
import type { Selection } from 'react-aria-components';
import ListBox, { ListBoxItem, ListBoxSection } from '@/components/system/ListBox/ListBox';
import Text from '@/components/system/Text';
import { Readout, Story, Variant } from '../StoryKit';

interface Option {
  id: string;
  name: string;
}

const PRINT_AREAS: Option[] = [
  { id: 'front', name: 'Front' },
  { id: 'back', name: 'Back' },
  { id: 'left-sleeve', name: 'Left sleeve' },
  { id: 'right-sleeve', name: 'Right sleeve' },
];

const PRODUCTS: (Option & { icon: LucideIcon; detail: string })[] = [
  { id: 'tee', name: 'Classic tee', icon: Shirt, detail: '12 colors · S–3XL' },
  { id: 'mug', name: 'Ceramic mug', icon: Coffee, detail: '2 colors · 11 oz, 15 oz' },
  { id: 'tote', name: 'Canvas tote', icon: ShoppingBag, detail: '3 colors · one size' },
  { id: 'sticker', name: 'Die-cut sticker', icon: Sticker, detail: 'White vinyl · 4 sizes' },
];

const FONTS: Option[] = [
  'Inter',
  'DM Sans',
  'Poppins',
  'Montserrat',
  'Playfair Display',
  'Lora',
  'Bebas Neue',
  'Oswald',
  'Pacifico',
  'Caveat',
  'Space Grotesk',
  'DM Mono',
].map((name) => ({ id: name.toLowerCase().replace(/\s+/g, '-'), name }));

const FONT_GROUPS = [
  { title: 'Sans serif', fonts: FONTS.slice(0, 4) },
  { title: 'Serif and display', fonts: FONTS.slice(4, 8) },
  { title: 'Script and mono', fonts: FONTS.slice(8) },
];

const NO_FOLDERS: Option[] = [];

function printAreaItems() {
  return PRINT_AREAS.map((area) => (
    <ListBoxItem key={area.id} id={area.id} textValue={area.name}>
      {area.name}
    </ListBoxItem>
  ));
}

function formatSelection(selection: Selection) {
  if (selection === 'all') return 'all';
  const keys = [...selection];
  return keys.length > 0 ? keys.join(', ') : 'none';
}

export default function ListBoxStories() {
  const [exportFormats, setExportFormats] = useState<Selection>(new Set(['png']));
  const [activeSide, setActiveSide] = useState<Selection>(new Set(['front']));
  const [lastOpened, setLastOpened] = useState('none');

  return (
    <>
      <Story
        title='Selection mode'
        description='Without a selection mode the items only highlight. In single and multiple mode selected items get a check mark.'
        layout='grid'
      >
        <Variant label='none'>
          <ListBox aria-label='Print areas' className='w-full'>
            {printAreaItems()}
          </ListBox>
        </Variant>
        <Variant label='single'>
          <ListBox
            aria-label='Active print area'
            className='w-full'
            selectionMode='single'
            defaultSelectedKeys={['front']}
          >
            {printAreaItems()}
          </ListBox>
        </Variant>
        <Variant label='multiple'>
          <ListBox
            aria-label='Enabled print areas'
            className='w-full'
            selectionMode='multiple'
            defaultSelectedKeys={['front', 'back']}
          >
            {printAreaItems()}
          </ListBox>
        </Variant>
      </Story>

      <Story
        title='Sections'
        description='ListBoxSection groups items with a divider between sections. Give it a title, or an aria-label when the title is left out.'
        layout='grid'
      >
        <Variant label='title'>
          <ListBox
            aria-label='Product type'
            className='w-full'
            selectionMode='single'
            defaultSelectedKeys={['hoodie']}
          >
            <ListBoxSection title='Apparel'>
              <ListBoxItem id='tee' textValue='T-shirt'>
                T-shirt
              </ListBoxItem>
              <ListBoxItem id='hoodie' textValue='Hoodie'>
                Hoodie
              </ListBoxItem>
            </ListBoxSection>
            <ListBoxSection title='Drinkware'>
              <ListBoxItem id='mug' textValue='Mug'>
                Mug
              </ListBoxItem>
              <ListBoxItem id='tumbler' textValue='Tumbler'>
                Tumbler
              </ListBoxItem>
            </ListBoxSection>
          </ListBox>
        </Variant>
        <Variant label='aria-label'>
          <ListBox aria-label='Layer actions' className='w-full'>
            <ListBoxSection aria-label='Arrange'>
              <ListBoxItem id='forward' textValue='Bring forward'>
                Bring forward
              </ListBoxItem>
              <ListBoxItem id='backward' textValue='Send backward'>
                Send backward
              </ListBoxItem>
            </ListBoxSection>
            <ListBoxSection aria-label='Edit'>
              <ListBoxItem id='duplicate' textValue='Duplicate'>
                Duplicate
              </ListBoxItem>
              <ListBoxItem id='lock' textValue='Lock layer'>
                Lock layer
              </ListBoxItem>
            </ListBoxSection>
          </ListBox>
        </Variant>
        <Variant label='title + selectionMode'>
          <ListBox
            aria-label='Mockup filters'
            className='w-full'
            selectionMode='multiple'
            defaultSelectedKeys={['flat-lay', 'white']}
          >
            <ListBoxSection title='Scene'>
              <ListBoxItem id='flat-lay' textValue='Flat lay'>
                Flat lay
              </ListBoxItem>
              <ListBoxItem id='lifestyle' textValue='Lifestyle'>
                Lifestyle
              </ListBoxItem>
            </ListBoxSection>
            <ListBoxSection title='Background'>
              <ListBoxItem id='white' textValue='White'>
                White
              </ListBoxItem>
              <ListBoxItem id='transparent' textValue='Transparent'>
                Transparent
              </ListBoxItem>
            </ListBoxSection>
          </ListBox>
        </Variant>
      </Story>

      <Story
        title='Item content'
        description='Items take any node. Pass textValue when the children are not a plain string so type-ahead keeps working.'
        layout='grid'
      >
        <Variant label='Icon'>
          <ListBox
            aria-label='Product with icon'
            className='w-full'
            selectionMode='single'
            defaultSelectedKeys={['mug']}
          >
            {PRODUCTS.map(({ id, name, icon: Icon }) => (
              <ListBoxItem key={id} id={id} textValue={name}>
                <span className='flex items-center gap-2'>
                  <Icon size={16} aria-hidden />
                  {name}
                </span>
              </ListBoxItem>
            ))}
          </ListBox>
        </Variant>
        <Variant label='Description'>
          <ListBox
            aria-label='Product with details'
            className='w-full'
            selectionMode='single'
            defaultSelectedKeys={['tee']}
          >
            {PRODUCTS.map(({ id, name, detail }) => (
              <ListBoxItem key={id} id={id} textValue={name}>
                <span className='flex flex-col'>
                  <span>{name}</span>
                  <Text size='12' color='muted'>
                    {detail}
                  </Text>
                </span>
              </ListBoxItem>
            ))}
          </ListBox>
        </Variant>
        <Variant label='Icon and description'>
          <ListBox
            aria-label='Product with icon and details'
            className='w-full'
            selectionMode='single'
            defaultSelectedKeys={['tote']}
          >
            {PRODUCTS.map(({ id, name, icon: Icon, detail }) => (
              <ListBoxItem key={id} id={id} textValue={name}>
                <span className='flex items-center gap-3'>
                  <Icon size={16} aria-hidden />
                  <span className='flex flex-col'>
                    <span>{name}</span>
                    <Text size='12' color='muted'>
                      {detail}
                    </Text>
                  </span>
                </span>
              </ListBoxItem>
            ))}
          </ListBox>
        </Variant>
      </Story>

      <Story
        title='States'
        description='Disable single items with isDisabled on the item or disabledKeys on the list. A list without items shows an empty message.'
        layout='grid'
      >
        <Variant label='Disabled'>
          <ListBox
            aria-label='Available print areas'
            className='w-full'
            selectionMode='single'
            defaultSelectedKeys={['front']}
            disabledKeys={['right-sleeve']}
          >
            <ListBoxItem id='front' textValue='Front'>
              Front
            </ListBoxItem>
            <ListBoxItem id='back' textValue='Back'>
              Back
            </ListBoxItem>
            <ListBoxItem id='left-sleeve' textValue='Left sleeve' isDisabled>
              Left sleeve
            </ListBoxItem>
            <ListBoxItem id='right-sleeve' textValue='Right sleeve'>
              Right sleeve
            </ListBoxItem>
          </ListBox>
        </Variant>
        <Variant label='Empty'>
          <ListBox aria-label='Font folders' className='w-full' items={NO_FOLDERS}>
            {(folder) => <ListBoxItem textValue={folder.name}>{folder.name}</ListBoxItem>}
          </ListBox>
        </Variant>
      </Story>

      <Story
        title='Long lists'
        description='The list is capped at 320px and scrolls inside. Pass items with a render function to build it from data; both lists hold 12 fonts.'
        layout='grid'
      >
        <Variant label='items'>
          <ListBox
            aria-label='Font family'
            className='w-full'
            selectionMode='single'
            defaultSelectedKeys={['inter']}
            items={FONTS}
          >
            {(font) => <ListBoxItem textValue={font.name}>{font.name}</ListBoxItem>}
          </ListBox>
        </Variant>
        <Variant label='ListBoxSection'>
          <ListBox
            aria-label='Font family by style'
            className='w-full'
            selectionMode='single'
            defaultSelectedKeys={['lora']}
          >
            {FONT_GROUPS.map((group) => (
              <ListBoxSection key={group.title} title={group.title}>
                {group.fonts.map((font) => (
                  <ListBoxItem key={font.id} id={font.id} textValue={font.name}>
                    {font.name}
                  </ListBoxItem>
                ))}
              </ListBoxSection>
            ))}
          </ListBox>
        </Variant>
      </Story>

      <Story
        title='Controlled'
        description='selectedKeys and onSelectionChange hold the selection outside the list. With disallowEmptySelection the last selected item cannot be cleared, and onAction fires when an item is pressed.'
        layout='grid'
      >
        <Variant label='selectedKeys + onSelectionChange' stack>
          <ListBox
            aria-label='Export formats'
            className='w-full'
            selectionMode='multiple'
            selectedKeys={exportFormats}
            onSelectionChange={setExportFormats}
          >
            <ListBoxItem id='png' textValue='PNG'>
              PNG
            </ListBoxItem>
            <ListBoxItem id='jpg' textValue='JPG'>
              JPG
            </ListBoxItem>
            <ListBoxItem id='svg' textValue='SVG'>
              SVG
            </ListBoxItem>
            <ListBoxItem id='pdf' textValue='PDF'>
              PDF
            </ListBoxItem>
          </ListBox>
          <div className='flex flex-wrap gap-2'>
            <Readout label='selectedKeys'>{formatSelection(exportFormats)}</Readout>
          </div>
        </Variant>
        <Variant label='disallowEmptySelection' stack>
          <ListBox
            aria-label='Active side'
            className='w-full'
            selectionMode='single'
            disallowEmptySelection
            selectedKeys={activeSide}
            onSelectionChange={setActiveSide}
          >
            {printAreaItems()}
          </ListBox>
          <div className='flex flex-wrap gap-2'>
            <Readout label='selectedKeys'>{formatSelection(activeSide)}</Readout>
          </div>
        </Variant>
        <Variant label='onAction' stack>
          <ListBox
            aria-label='Open print area'
            className='w-full'
            onAction={(key) => setLastOpened(String(key))}
          >
            {printAreaItems()}
          </ListBox>
          <div className='flex flex-wrap gap-2'>
            <Readout label='last action'>{lastOpened}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
