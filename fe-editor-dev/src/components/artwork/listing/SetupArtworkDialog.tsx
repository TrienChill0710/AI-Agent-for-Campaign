'use client';

import classNames from 'classnames';
import { Link, Shirt, X } from 'lucide-react';
import { Heading } from 'react-aria-components';
import { LabeledNumberInput } from '@/components/common/LabeledNumberInput';
import Button from '@/components/system/Button/Button';
import Dialog from '@/components/system/Dialog/Dialog';
import IconButton from '@/components/system/IconButton/IconButton';
import Select, { SelectItem } from '@/components/system/Select/Select';
import {
  formatTemplateDimension,
  MAX_SETUP_RESOLUTION,
  MIN_SETUP_RESOLUTION,
  parseArtworkNumericInput,
} from '@/lib/artwork/setupArtwork';
import type { ArtworkSetupUnit } from '@makeit-pod/core/shared/geometry/units';
import type { SetupOption } from '@/types/artwork.types';

interface SetupArtworkDialogProps {
  isOpen: boolean;
  setupOptions: SetupOption[];
  selectedOptionId: string | null;
  widthValue: string;
  heightValue: string;
  resolution: string;
  unit: ArtworkSetupUnit;
  isAspectRatioLocked: boolean;
  dimensionError?: string | null;
  resolutionError?: string | null;
  isSubmitting?: boolean;
  isSubmitDisabled?: boolean;
  submitLabel?: string;
  onOpenChange: (isOpen: boolean) => void;
  onOptionChange: (optionId: string) => void;
  onWidthChange: (value: string) => void;
  onHeightChange: (value: string) => void;
  onResolutionChange: (value: string) => void;
  onUnitChange: (value: ArtworkSetupUnit) => void;
  onAspectRatioLockedChange: (value: boolean) => void;
  onSubmit: () => void;
}

function SetupOptionIcon({ icon: Icon }: { icon: SetupOption['icon'] }) {
  if (!Icon) return <Shirt size={32} color='var(--content-neutral-medium)' />;
  return <Icon aria-hidden className='size-8 shrink-0 text-(--content-neutral-medium)' />;
}

function blockInvalidNumberKey(event: React.KeyboardEvent<HTMLInputElement>) {
  if (event.key === '-' || event.key === 'e' || event.key === 'E' || event.key === '+') {
    event.preventDefault();
  }
}

export default function SetupArtworkDialog({
  isOpen,
  setupOptions,
  selectedOptionId,
  widthValue,
  heightValue,
  resolution,
  unit,
  isAspectRatioLocked,
  dimensionError,
  resolutionError,
  isSubmitting = false,
  isSubmitDisabled = false,
  submitLabel = 'Create layout',
  onOpenChange,
  onOptionChange,
  onWidthChange,
  onHeightChange,
  onResolutionChange,
  onUnitChange,
  onAspectRatioLockedChange,
  onSubmit,
}: SetupArtworkDialogProps) {
  const parsedWidthValue = parseArtworkNumericInput(widthValue);
  const parsedHeightValue = parseArtworkNumericInput(heightValue);
  const parsedResolutionValue = parseArtworkNumericInput(resolution);

  return (
    <Dialog.Root
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      modalClassName='w-[min(1180px,calc(100vw-32px))] max-h-[calc(100vh-32px)] rounded-xl' // design-allow-arbitrary: keep existing setup artwork modal sizing
    >
      <Dialog.Content>
        <div className='flex h-20 items-center gap-6 border-b border-(--border-neutral-light) pl-6 pr-2 py-4'>
          <Heading
            slot='title'
            level={2}
            className='t24-semibold m-0 flex-1 text-(--content-neutral-strong)'
          >
            Setup artwork
          </Heading>
          <IconButton
            size='48'
            icon={<X size={24} />}
            aria-label='Close'
            onPress={() => onOpenChange(false)}
            isDisabled={isSubmitting}
          />
        </div>

        <Dialog.Body className='flex flex-1 min-h-0 min-w-0 flex-row overflow-hidden p-0'>
          <div className='flex min-h-0 flex-1 flex-col overflow-hidden p-4 sm:p-6'>
            <h3 className='mb-4 mt-0 shrink-0 t18-semibold text-(--content-neutral-strong)'>
              Popular
            </h3>
            <div className='grid min-h-0 flex-1 grid-cols-1 content-start lg:grow-0 lg:basis-150 gap-4 overflow-y-auto sm:grid-cols-2 sm:gap-5 sm:pr-1 lg:grid-cols-3 lg:gap-6'>
              {setupOptions.map((option) => (
                <button
                  key={option.id}
                  type='button'
                  aria-pressed={option.id === selectedOptionId}
                  className={classNames(
                    'flex cursor-pointer flex-col items-center justify-center gap-4 rounded-2xl border-2 border-transparent px-6 py-12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--border-primary-default) min-h-46',
                    option.id === selectedOptionId
                      ? 'border-(--border-primary-default)! bg-(--background-common-surface)!'
                      : 'bg-(--background-neutral-light)',
                  )}
                  onClick={() => onOptionChange(option.id)}
                >
                  <SetupOptionIcon icon={option.icon} />
                  <div className='flex h-10 w-full flex-col items-center justify-center gap-1'>
                    <p className='m-0 text-center t14-medium text-(--content-neutral-strong)'>
                      {option.name}
                    </p>
                    <p className='m-0 text-center t12-regular text-(--content-neutral-medium)'>
                      {formatTemplateDimension(option)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className='flex min-h-0 w-(--width-aside-264) shrink-0 flex-col overflow-hidden border-l border-(--border-neutral-light)'>
            <div className='flex-1 p-4 sm:p-6'>
              <h3 className='mb-4 mt-0 shrink-0 t18-semibold text-(--content-neutral-strong)'>
                Settings
              </h3>
              <div className='mt-6 flex flex-col gap-2'>
                <p className='m-0 t12-medium text-(--content-neutral-medium)'>Dimension</p>
                <div className='flex items-center gap-2'>
                  <LabeledNumberInput
                    label='W'
                    tooltip='Width'
                    value={parsedWidthValue}
                    displayValue={widthValue}
                    allowEmpty
                    min={1}
                    onDisplayChange={onWidthChange}
                    onChange={(value) => onWidthChange(String(value))}
                    onKeyDown={blockInvalidNumberKey}
                    className={classNames(
                      'h-9 min-w-0 bg-(--background-common-surface)',
                      dimensionError && 'border-(--border-danger-default)',
                    )}
                  />
                  <LabeledNumberInput
                    label='H'
                    tooltip='Height'
                    value={parsedHeightValue}
                    displayValue={heightValue}
                    allowEmpty
                    min={1}
                    onDisplayChange={onHeightChange}
                    onChange={(value) => onHeightChange(String(value))}
                    onKeyDown={blockInvalidNumberKey}
                    className={classNames(
                      'h-9 min-w-0 bg-(--background-common-surface)',
                      dimensionError && 'border-(--border-danger-default)',
                    )}
                  />
                  <IconButton
                    size='24'
                    icon={
                      <Link
                        size={16}
                        className={
                          isAspectRatioLocked
                            ? 'text-(--content-primary-default)'
                            : 'text-(--content-neutral-medium)'
                        }
                      />
                    }
                    aria-label='Constrain proportions'
                    onPress={() => onAspectRatioLockedChange(!isAspectRatioLocked)}
                    className='shrink-0'
                  />
                </div>
                {dimensionError ? (
                  <p className='m-0 t12-regular text-(--content-danger-default)'>
                    {dimensionError}
                  </p>
                ) : null}
              </div>

              <div className='mt-6 flex flex-col gap-2'>
                <Select
                  label='Unit'
                  className='w-full! min-w-0!'
                  triggerClassName='w-full! min-w-0! h-9!'
                  valueClassName='t12-regular text-(--content-neutral-strong)'
                  selectedKey={unit}
                  onSelectionChange={(key) => onUnitChange(key as ArtworkSetupUnit)}
                >
                  <SelectItem id='px'>px</SelectItem>
                  <SelectItem id='inch'>inch</SelectItem>
                  <SelectItem id='cm'>cm</SelectItem>
                  <SelectItem id='mm'>mm</SelectItem>
                </Select>
              </div>

              {/* Spec 3.3.1 §3.1: Resolution is shown for every unit — px = physical size × dpi. */}
              <div className='mt-6 flex flex-col gap-2'>
                <p className='m-0 t12-medium text-(--content-neutral-medium)'>Resolution (dpi)</p>
                <LabeledNumberInput
                  aria-label='Artwork resolution'
                  tooltip='Resolution (dpi)'
                  value={parsedResolutionValue}
                  displayValue={resolution}
                  min={MIN_SETUP_RESOLUTION}
                  max={MAX_SETUP_RESOLUTION}
                  allowEmpty
                  commitOnBlur
                  onDisplayChange={onResolutionChange}
                  onChange={(value) => onResolutionChange(String(value))}
                  onKeyDown={blockInvalidNumberKey}
                  className={classNames(
                    'h-9 w-full bg-(--background-common-surface)',
                    resolutionError && 'border-(--border-danger-default)',
                  )}
                />
                {resolutionError ? (
                  <p className='m-0 t12-regular text-(--content-danger-default)'>
                    {resolutionError}
                  </p>
                ) : null}
              </div>
            </div>

            <div className='mt-auto bg-(--background-common-surface) px-6 py-5'>
              <Button
                variant='fill'
                color='primary'
                size='medium'
                onPress={onSubmit}
                isDisabled={isSubmitDisabled || isSubmitting}
                wrapperClassName='flex'
                className='w-full'
              >
                {isSubmitting ? 'Creating…' : submitLabel}
              </Button>
            </div>
          </div>
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Root>
  );
}
