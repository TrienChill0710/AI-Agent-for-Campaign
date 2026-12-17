'use client';

import { Folder, FolderPlus } from 'lucide-react';
import { useRef, useState } from 'react';
import { Dialog } from 'react-aria-components';
import Button from '@/components/system/Button/Button';
import Popover, { PopoverTrigger } from '@/components/system/Popover/Popover';
import Text from '@/components/system/Text';
import TextField from '@/components/system/TextField/TextField';
import { Readout, Story, Variant } from '../StoryKit';

const PLACEMENTS = ['top', 'right', 'bottom', 'left'] as const;
const ALIGNED_PLACEMENTS = ['bottom start', 'bottom end', 'top start', 'top end'] as const;
const OFFSETS = [0, 16];

const FOLDERS = [
  { key: 'summer', name: 'Summer collection', count: 24 },
  { key: 'holiday', name: 'Holiday designs', count: 12 },
  { key: 'drafts', name: 'Drafts', count: 7 },
];

function PrintAreaHint({ label }: { label: string }) {
  return (
    <Dialog aria-label={label} className='flex w-56 flex-col gap-1 p-4 outline-none'>
      <Text as='p' size='14' weight='semibold'>
        Print area
      </Text>
      <Text as='p' size='12' color='muted'>
        Front · 4500 × 5400 px at 300 DPI.
      </Text>
    </Dialog>
  );
}

export default function PopoverStories() {
  const [isMoveOpen, setIsMoveOpen] = useState(false);
  const [isAnchoredOpen, setIsAnchoredOpen] = useState(false);
  const [folderKey, setFolderKey] = useState('summer');
  const [folderName, setFolderName] = useState('');
  const anchorRef = useRef<HTMLDivElement>(null);

  const selectedFolder = FOLDERS.find((folder) => folder.key === folderKey);

  return (
    <>
      <Story
        title='Placement'
        description='placement picks the side of the trigger. The popover flips to the opposite side when there is not enough room.'
        layout='grid'
        columns={2}
      >
        {PLACEMENTS.map((placement) => (
          <Variant key={placement} label={placement}>
            <PopoverTrigger>
              <Button variant='outline' color='neutral' size='medium'>
                {`Open ${placement} popover`}
              </Button>
              <Popover placement={placement}>
                <PrintAreaHint label={`Print area, ${placement}`} />
              </Popover>
            </PopoverTrigger>
          </Variant>
        ))}
      </Story>

      <Story
        title='Alignment'
        description='A second word aligns the popover to the start or end edge of the trigger instead of centering it.'
        layout='grid'
        columns={2}
      >
        {ALIGNED_PLACEMENTS.map((placement) => (
          <Variant key={placement} label={placement}>
            <PopoverTrigger>
              <Button variant='outline' color='neutral' size='medium'>
                {`Open ${placement} popover`}
              </Button>
              <Popover placement={placement}>
                <PrintAreaHint label={`Print area, ${placement}`} />
              </Popover>
            </PopoverTrigger>
          </Variant>
        ))}
      </Story>

      <Story
        title='Offset'
        description='offset is the gap between the trigger and the popover in pixels; 8 is the default.'
        layout='grid'
        columns={2}
      >
        {OFFSETS.map((offset) => (
          <Variant key={offset} label={`offset={${offset}}`}>
            <PopoverTrigger>
              <Button variant='outline' color='neutral' size='medium'>
                {`Open ${offset}px popover`}
              </Button>
              <Popover placement='bottom' offset={offset}>
                <PrintAreaHint label={`Print area, offset ${offset}`} />
              </Popover>
            </PopoverTrigger>
          </Variant>
        ))}
      </Story>

      <Story
        title='Custom anchor'
        description='triggerRef positions the popover against any element, without a PopoverTrigger. Here the button opens a popover anchored to the card next to it.'
        layout='grid'
        columns={2}
      >
        <Variant label='triggerRef'>
          <Button
            variant='outline'
            color='neutral'
            size='medium'
            onPress={() => setIsAnchoredOpen(true)}
          >
            Open card popover
          </Button>
          <div
            ref={anchorRef}
            className='flex w-56 flex-col gap-1 rounded-xl border border-(--border-neutral-light) bg-(--background-common-surface) p-4'
          >
            <Text size='14' weight='semibold'>
              Classic tee — front
            </Text>
            <Text size='12' color='muted'>
              Mockup · 2000 × 2000 px
            </Text>
          </div>
          <Popover
            triggerRef={anchorRef}
            isOpen={isAnchoredOpen}
            onOpenChange={setIsAnchoredOpen}
            placement='right top'
          >
            <PrintAreaHint label='Print area, anchored to the card' />
          </Popover>
        </Variant>
      </Story>

      <Story
        title='Interactive'
        description='Controlled through isOpen and onOpenChange on PopoverTrigger, an action inside the panel can close it. Uncontrolled, the inner Dialog hands close to its children. The popover has no padding of its own.'
        layout='grid'
        columns={2}
      >
        <Variant label='isOpen + onOpenChange' stack>
          <PopoverTrigger isOpen={isMoveOpen} onOpenChange={setIsMoveOpen}>
            <Button
              variant='outline'
              color='neutral'
              size='medium'
              icon='left'
              iconElement={<Folder size={20} />}
            >
              Open folder popover
            </Button>
            <Popover placement='bottom start' className='w-72 overflow-hidden'>
              <Dialog aria-label='Move to folder' className='flex flex-col outline-none'>
                <div className='border-b border-(--border-neutral-light) px-4 py-3'>
                  <Text as='p' size='14' weight='semibold'>
                    Move to folder
                  </Text>
                </div>
                <div className='flex flex-col gap-1 p-2'>
                  {FOLDERS.map((folder) => (
                    <Button
                      key={folder.key}
                      variant='ghost'
                      color='neutral'
                      size='small'
                      wrapperClassName='flex'
                      className='w-full justify-between! rounded-lg! px-2! py-2!'
                      onPress={() => {
                        setFolderKey(folder.key);
                        setIsMoveOpen(false);
                      }}
                    >
                      {folder.name} · {folder.count}
                    </Button>
                  ))}
                </div>
              </Dialog>
            </Popover>
          </PopoverTrigger>
          <div className='flex flex-wrap gap-2'>
            <Readout label='isOpen'>{String(isMoveOpen)}</Readout>
            <Readout label='folder'>{selectedFolder?.name}</Readout>
          </div>
        </Variant>
        <Variant label='Dialog + close' stack>
          <PopoverTrigger>
            <Button
              variant='outline'
              color='neutral'
              size='medium'
              icon='left'
              iconElement={<FolderPlus size={20} />}
            >
              Open new folder popover
            </Button>
            <Popover placement='bottom start' className='w-72'>
              <Dialog aria-label='New folder' className='outline-none'>
                {({ close }) => (
                  <div className='flex flex-col gap-4 p-4'>
                    <TextField
                      label='Folder name'
                      placeholder='Your folder name'
                      autoFocus
                      value={folderName}
                      onChange={setFolderName}
                    />
                    <div className='flex justify-end gap-2'>
                      <Button variant='outline' color='neutral' size='small' onPress={close}>
                        Cancel
                      </Button>
                      <Button size='small' isDisabled={!folderName.trim()} onPress={close}>
                        Create
                      </Button>
                    </div>
                  </div>
                )}
              </Dialog>
            </Popover>
          </PopoverTrigger>
          <div className='flex flex-wrap gap-2'>
            <Readout label='folder name'>{folderName || '—'}</Readout>
          </div>
        </Variant>
      </Story>
    </>
  );
}
