'use client';

import { type ReactNode, useState } from 'react';
import Badge from '@/components/system/Badge/Badge';
import Button from '@/components/system/Button/Button';
import Dialog from '@/components/system/Dialog/Dialog';
import Text from '@/components/system/Text';
import TextField from '@/components/system/TextField/TextField';
import { Readout, Story, Variant } from '../StoryKit';

const WIDTHS = [400, 568, 720];
const EXPORT_SIZE = '2000 × 2000 px';

const PLACEMENTS = [
  { name: 'Front', size: '4500 × 5400 px' },
  { name: 'Back', size: '4500 × 5400 px' },
  { name: 'Left sleeve', size: '1200 × 1200 px' },
  { name: 'Right sleeve', size: '1200 × 1200 px' },
  { name: 'Neck label', size: '900 × 900 px' },
  { name: 'Pocket', size: '1050 × 1050 px' },
  { name: 'Hood', size: '3000 × 1800 px' },
  { name: 'Front lower hem', size: '3600 × 900 px' },
  { name: 'Back yoke', size: '3600 × 1200 px' },
  { name: 'Left cuff', size: '900 × 600 px' },
  { name: 'Right cuff', size: '900 × 600 px' },
  { name: 'Inside label', size: '900 × 900 px' },
];

function Paragraph({ children }: { children: ReactNode }) {
  return (
    <Text as='p' size='14' color='muted'>
      {children}
    </Text>
  );
}

function Trigger({ children, onPress }: { children: string; onPress?: () => void }) {
  return (
    <Button variant='outline' color='neutral' size='medium' onPress={onPress}>
      {children}
    </Button>
  );
}

export default function DialogStories() {
  const [openId, setOpenId] = useState<string | null>(null);
  const [artworkName, setArtworkName] = useState('Summer sunset tee');
  const [draftName, setDraftName] = useState(artworkName);
  const [copies, setCopies] = useState(0);

  const close = () => setOpenId(null);
  const bind = (id: string) => ({
    isOpen: openId === id,
    onOpenChange: (isOpen: boolean) => setOpenId(isOpen ? id : null),
  });

  return (
    <>
      <Story
        title='Anatomy'
        description='Dialog.Header, Dialog.Body and Dialog.Footer stack inside Dialog.Content. showClose={false} removes the close button, and header children render between the title and the close button.'
        layout='grid'
      >
        <Variant label='default'>
          <Trigger onPress={() => setOpenId('anatomy')}>Open export dialog</Trigger>
          <Dialog.Root {...bind('anatomy')} width={480}>
            <Dialog.Content>
              <Dialog.Header title='Export mockups' onClose={close} />
              <Dialog.Body>
                <div className='p-6'>
                  <Paragraph>
                    All 12 mockups of the campaign are exported as PNG files at {EXPORT_SIZE}.
                  </Paragraph>
                </div>
              </Dialog.Body>
              <Dialog.Footer>
                <Button variant='outline' color='neutral' size='small' onPress={close}>
                  Cancel
                </Button>
                <Button size='small' onPress={close}>
                  Export
                </Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Root>
        </Variant>
        <Variant label='showClose={false}'>
          <Trigger onPress={() => setOpenId('no-close')}>Open publish dialog</Trigger>
          <Dialog.Root {...bind('no-close')} width={480}>
            <Dialog.Content>
              <Dialog.Header title='Publish campaign' showClose={false} />
              <Dialog.Body>
                <div className='p-6'>
                  <Paragraph>
                    12 products will be published to demo.myshopify.com. Buyers can order them right
                    away.
                  </Paragraph>
                </div>
              </Dialog.Body>
              <Dialog.Footer>
                <Button variant='outline' color='neutral' size='small' onPress={close}>
                  Not now
                </Button>
                <Button size='small' onPress={close}>
                  Publish
                </Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Root>
        </Variant>
        <Variant label='children'>
          <Trigger onPress={() => setOpenId('header-children')}>Open status dialog</Trigger>
          <Dialog.Root {...bind('header-children')} width={480}>
            <Dialog.Content>
              <Dialog.Header title='Holiday campaign' onClose={close}>
                <div className='mr-3 ml-auto'>
                  <Badge state='active' label='Published' />
                </div>
              </Dialog.Header>
              <Dialog.Body>
                <div className='p-6'>
                  <Paragraph>Published on 12 November · 12 products · 3 option sets.</Paragraph>
                </div>
              </Dialog.Body>
            </Dialog.Content>
          </Dialog.Root>
        </Variant>
      </Story>

      <Story
        title='Width'
        description='width is in pixels. Without it the dialog shrinks to its content. It never grows past the window minus a 24px margin.'
        layout='grid'
      >
        {WIDTHS.map((width) => (
          <Variant key={width} label={`width={${width}}`}>
            <Trigger
              onPress={() => setOpenId(`width-${width}`)}
            >{`Open ${width}px dialog`}</Trigger>
            <Dialog.Root {...bind(`width-${width}`)} width={width}>
              <Dialog.Content>
                <Dialog.Header title='Export mockups' onClose={close} />
                <Dialog.Body>
                  <div className='p-6'>
                    <Paragraph>
                      This dialog is {width}px wide. All 12 mockups of the campaign are exported as
                      PNG files at {EXPORT_SIZE}.
                    </Paragraph>
                  </div>
                </Dialog.Body>
                <Dialog.Footer>
                  <Button variant='outline' color='neutral' size='small' onPress={close}>
                    Cancel
                  </Button>
                  <Button size='small' onPress={close}>
                    Export
                  </Button>
                </Dialog.Footer>
              </Dialog.Content>
            </Dialog.Root>
          </Variant>
        ))}
      </Story>

      <Story
        title='Dismissal and scrolling'
        description='A click on the backdrop closes the dialog unless isDismissable is false. modalClassName styles the modal; with a fixed height the header and footer stay in place and only Dialog.Body scrolls.'
        layout='grid'
      >
        <Variant label='default'>
          <Trigger onPress={() => setOpenId('dismissable')}>Open details dialog</Trigger>
          <Dialog.Root {...bind('dismissable')} width={480}>
            <Dialog.Content>
              <Dialog.Header title='Artwork details' onClose={close} />
              <Dialog.Body>
                <div className='p-6'>
                  <Paragraph>
                    Summer sunset tee · 4500 × 5400 px · 3 layers. Click outside the dialog to close
                    it.
                  </Paragraph>
                </div>
              </Dialog.Body>
            </Dialog.Content>
          </Dialog.Root>
        </Variant>
        <Variant label='isDismissable={false}'>
          <Trigger onPress={() => setOpenId('delete')}>Open delete dialog</Trigger>
          <Dialog.Root {...bind('delete')} width={522} isDismissable={false}>
            <Dialog.Content aria-label='Confirm delete'>
              <Dialog.Body>
                <div className='flex flex-col gap-4 p-6'>
                  <Text as='div' size='24' weight='semibold'>
                    Delete artwork?
                  </Text>
                  <Paragraph>
                    “Summer sunset tee” is used in 2{' '}campaigns. Deleting it removes it from both
                    and cannot be{' '}undone.
                  </Paragraph>
                </div>
              </Dialog.Body>
              <Dialog.Footer className='gap-3! border-t-0! pt-0!'>
                <Button variant='outline' color='neutral' size='small' onPress={close}>
                  Cancel
                </Button>
                <Button size='small' onPress={close}>
                  Delete
                </Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Root>
        </Variant>
        <Variant label='modalClassName'>
          <Trigger onPress={() => setOpenId('scroll')}>Open print areas dialog</Trigger>
          <Dialog.Root {...bind('scroll')} width={568} modalClassName='h-112'>
            <Dialog.Content>
              <Dialog.Header title='Print areas' onClose={close} />
              <Dialog.Body>
                <ul className='flex flex-col px-6 py-2'>
                  {PLACEMENTS.map((placement) => (
                    <li
                      key={placement.name}
                      className='flex items-center justify-between border-b border-(--border-neutral-light) py-3 last:border-b-0'
                    >
                      <Text size='14' weight='medium'>
                        {placement.name}
                      </Text>
                      <Text size='14' color='muted'>
                        {placement.size}
                      </Text>
                    </li>
                  ))}
                </ul>
              </Dialog.Body>
              <Dialog.Footer>
                <Button size='small' onPress={close}>
                  Done
                </Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Root>
        </Variant>
      </Story>

      <Story
        title='Interactive'
        description='Controlled, Dialog.Root takes isOpen and onOpenChange. Uncontrolled, Dialog.Trigger owns the open state and Dialog.Content receives close through a render function.'
        layout='grid'
      >
        <Variant label='isOpen + onOpenChange' stack>
          <Trigger
            onPress={() => {
              setDraftName(artworkName);
              setOpenId('rename');
            }}
          >
            Open rename dialog
          </Trigger>
          <div className='flex flex-wrap gap-2'>
            <Readout label='artwork name'>{artworkName}</Readout>
          </div>
          <Dialog.Root {...bind('rename')} width={480}>
            <Dialog.Content>
              <Dialog.Header title='Rename artwork' onClose={close} />
              <Dialog.Body>
                <div className='flex flex-col gap-4 p-6'>
                  <Paragraph>
                    The new name shows up in the artwork library and in campaigns.
                  </Paragraph>
                  <TextField
                    label='Artwork name'
                    placeholder='Enter a name'
                    autoFocus
                    value={draftName}
                    onChange={setDraftName}
                  />
                </div>
              </Dialog.Body>
              <Dialog.Footer>
                <Button variant='outline' color='neutral' size='small' onPress={close}>
                  Cancel
                </Button>
                <Button
                  size='small'
                  isDisabled={!draftName.trim()}
                  onPress={() => {
                    setArtworkName(draftName.trim());
                    close();
                  }}
                >
                  Save name
                </Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Root>
        </Variant>
        <Variant label='Dialog.Trigger' stack>
          <Dialog.Trigger>
            <Trigger>Open duplicate dialog</Trigger>
            <Dialog.Root width={480}>
              <Dialog.Content>
                {({ close: closeDialog }) => (
                  <>
                    <Dialog.Header title='Duplicate mockup' onClose={closeDialog} />
                    <Dialog.Body>
                      <div className='p-6'>
                        <Paragraph>
                          A copy of “Classic tee — front” is added to the same folder with all of
                          its print areas.
                        </Paragraph>
                      </div>
                    </Dialog.Body>
                    <Dialog.Footer>
                      <Button variant='outline' color='neutral' size='small' onPress={closeDialog}>
                        Cancel
                      </Button>
                      <Button
                        size='small'
                        onPress={() => {
                          setCopies((count) => count + 1);
                          closeDialog();
                        }}
                      >
                        Duplicate
                      </Button>
                    </Dialog.Footer>
                  </>
                )}
              </Dialog.Content>
            </Dialog.Root>
          </Dialog.Trigger>
          <div className='flex flex-wrap gap-2'>
            <Readout label='copies'>{copies}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
