'use client';

import Image from 'next/image';
import type { ReactNode } from 'react';
import DefaultLayerImg from '@/assets/images/artwork/default-layer.svg';
import NoResultIllustration from '@/assets/images/common/no-result.svg';
import Button from '@/components/system/Button/Button';
import Checkbox from '@/components/system/Checkbox/Checkbox';
import SearchField from '@/components/system/SearchField/SearchField';
import Select, { SelectItem } from '@/components/system/Select/Select';
import {
  getImportLayerTargetLabel,
  type ImportLayerItem,
  type ImportLayerTargetId,
  UNRESOLVED_IMPORT_TARGET,
} from '@/utils/artworkImport.util';

interface ImportLayerPickerProps {
  layers: ReadonlyArray<ImportLayerItem>;
  searchText: string;
  searchAriaLabel: string;
  emptyMessage: string;
  selectedLayerIds: Set<number>;
  layerTargetTypes: Record<number, ImportLayerTargetId>;
  areAllVisibleLayersSelected: boolean;
  isSomeVisibleLayerSelected: boolean;
  isImporting: boolean;
  onSearchTextChange: (value: string) => void;
  onLayerSelectionChange: (layerId: number, isSelected: boolean) => void;
  onSelectAllVisibleLayers: (isSelected: boolean) => void;
  onLayerTargetTypeChange: (layerId: number, value: ImportLayerTargetId) => void;
}

export default function ImportLayerPicker({
  layers,
  searchText,
  searchAriaLabel,
  emptyMessage,
  selectedLayerIds,
  layerTargetTypes,
  areAllVisibleLayersSelected,
  isSomeVisibleLayerSelected,
  isImporting,
  onSearchTextChange,
  onLayerSelectionChange,
  onSelectAllVisibleLayers,
  onLayerTargetTypeChange,
}: ImportLayerPickerProps) {
  const hasSearchQuery = searchText.trim().length > 0;

  return (
    <div className='overflow-hidden rounded-xl border border-(--border-neutral-light)'>
      <div className='flex flex-col gap-3 border-b border-(--border-neutral-light) px-4 py-3 sm:flex-row sm:items-center sm:justify-between'>
        <Checkbox
          isSelected={areAllVisibleLayersSelected}
          isIndeterminate={isSomeVisibleLayerSelected}
          onChange={onSelectAllVisibleLayers}
          isDisabled={layers.length === 0}
          isReadOnly={isImporting}
          className='t12-medium text-(--content-neutral-medium)'
        >
          Select all layers
        </Checkbox>
        <SearchField
          aria-label={searchAriaLabel}
          placeholder='Search layer...'
          value={searchText}
          onChange={onSearchTextChange}
          isDisabled={isImporting}
          className='w-full sm:max-w-62.5'
        />
      </div>

      <div className='max-height-313 overflow-y-auto py-2 flex flex-col gap-1'>
        {layers.length === 0 ? (
          hasSearchQuery ? (
            <div className='flex min-height-316 flex-col items-center px-4 py-20'>
              <div className='flex w-full flex-col items-center gap-2'>
                <div className='flex height-88 width-88 items-center justify-center'>
                  <NoResultIllustration
                    className='height-88 width-88 shrink-0'
                    viewBox='0 0 148 170'
                    preserveAspectRatio='xMidYMid meet'
                  />
                </div>
                <p className='m-0 text-center t14-medium text-(--content-neutral-strong)'>
                  No result found
                </p>
              </div>
            </div>
          ) : (
            <div className='px-4 py-10 text-center t14-regular text-(--content-neutral-medium)'>
              {emptyMessage}
            </div>
          )
        ) : (
          layers.map((layer) => {
            const isSelected = selectedLayerIds.has(layer.id);
            const selectedTargetType = layerTargetTypes[layer.id] ?? layer.targetType;
            const isUnresolved = selectedTargetType === UNRESOLVED_IMPORT_TARGET;

            return (
              <div key={layer.id} className='flex items-center gap-2 px-4 pt-1 pb-2 min-height-48'>
                <Checkbox
                  aria-label={`Select ${layer.name}`}
                  isSelected={isSelected}
                  isReadOnly={isImporting}
                  onChange={(nextSelected) => onLayerSelectionChange(layer.id, nextSelected)}
                />
                {layer.previewUrl ? (
                  <Image
                    src={layer.previewUrl}
                    alt=''
                    unoptimized
                    width={32}
                    height={32}
                    className='h-8 w-8 shrink-0 rounded-md object-cover'
                  />
                ) : (
                  <div className='flex h-8 w-8 shrink-0 items-center justify-center rounded-md'>
                    <DefaultLayerImg />
                  </div>
                )}
                <p
                  className={`m-0 min-w-0 flex-1 truncate t12-medium ${
                    isSelected
                      ? 'text-(--content-primary-default)'
                      : 'text-(--content-neutral-medium)'
                  }`}
                >
                  {layer.name}
                </p>
                {isSelected ? (
                  <Select
                    aria-label={`Target type for ${layer.name}`}
                    selectedKey={isUnresolved ? null : selectedTargetType}
                    placeholder='Select element type'
                    onSelectionChange={(key) =>
                      onLayerTargetTypeChange(layer.id, key as ImportLayerTargetId)
                    }
                    isDisabled={isImporting}
                    className='min-w-0 w-38.75'
                    triggerClassName='h-9!'
                    valueClassName='t12-medium! text-(--content-neutral-medium)!'
                    placeholderClassName='t12-medium! text-(--content-neutral-medium)!'
                    renderValue={() => (
                      <span className='truncate'>
                        {getImportLayerTargetLabel(layer.targetOptions, selectedTargetType)}
                      </span>
                    )}
                  >
                    {layer.targetOptions.map((option) => (
                      <SelectItem key={option.id} id={option.id}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </Select>
                ) : (
                  <div className='width-180 shrink-0' aria-hidden='true' />
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

interface ImportSourceSummaryProps {
  icon: ReactNode;
  title: string;
  subtitle?: string | null;
  actionLabel: string;
  isActionDisabled: boolean;
  onAction: () => void;
}

export function ImportSourceSummary({
  icon,
  title,
  subtitle,
  actionLabel,
  isActionDisabled,
  onAction,
}: ImportSourceSummaryProps) {
  return (
    <div className='flex items-center gap-3 rounded-xl bg-(--background-neutral-light) p-4'>
      {icon}
      <div className='min-w-0 flex-1'>
        <p className='m-0 truncate t14-medium text-(--content-neutral-strong)'>{title}</p>
        {subtitle ? (
          <p className='m-0 t14-medium text-(--content-neutral-medium)'>{subtitle}</p>
        ) : null}
      </div>
      <button
        type='button'
        className='cursor-pointer border-none bg-transparent p-0 t14-medium text-(--content-primary-default) transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--border-primary-default)'
        onClick={onAction}
        disabled={isActionDisabled}
      >
        {actionLabel}
      </button>
    </div>
  );
}

interface ImportLayersButtonProps {
  selectedLayerCount: number;
  isImporting: boolean;
  isDisabled: boolean;
  onPress: () => void;
}

export function ImportLayersButton({
  selectedLayerCount,
  isImporting,
  isDisabled,
  onPress,
}: ImportLayersButtonProps) {
  const label =
    selectedLayerCount > 0
      ? `Import ${selectedLayerCount} ${selectedLayerCount === 1 ? 'layer' : 'layers'}`
      : 'Import';

  return (
    <Button
      variant='fill'
      color='primary'
      size='medium'
      onPress={onPress}
      isDisabled={isDisabled}
      wrapperClassName='flex'
      className='w-full'
    >
      {isImporting ? (
        <span className='flex items-center justify-center gap-2'>
          <span
            className='h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent'
            aria-hidden='true'
          />
          Importing...
        </span>
      ) : (
        label
      )}
    </Button>
  );
}
