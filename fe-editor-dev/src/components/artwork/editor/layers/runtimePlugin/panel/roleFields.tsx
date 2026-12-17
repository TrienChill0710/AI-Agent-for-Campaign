'use client';

import { useQuery } from '@tanstack/react-query';
import { Upload } from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import UploadPatternModal from '@/components/artwork/editor/modals/UploadPatternModal';
import SolidColorPickerField from '@/components/artwork/editor/panels/shared/SolidColorPickerField';
import FontFamilyPicker from '@/components/artwork/editor/panels/text/FontFamilyPicker';
import Button from '@/components/system/Button/Button';
import Select, { SelectItem } from '@/components/system/Select/Select';
import toast from '@/components/system/Toast/Toast';
import { toUploadedArtworkAsset } from '@/hooks/artwork/editor/useArtworkAssetMutations';
import { useArtworkPatternAssets } from '@/hooks/artwork/editor/useArtworkPatternAssets';
import { useArtworkRouteId } from '@/hooks/artwork/editor/useArtworkRouteId';
import { listArtworkAssets } from '@/lib/artwork/assets/listArtworkAssets';
import { rememberArtworkAssetUrl } from '@/lib/artwork/runtimePlugins/assetUrls';

/**
 * The widgets of `x-makeit` fields: the editor's own pickers, so a plugin field behaves as
 * the same control does on built-in layers. Each returns whether its commit was accepted.
 */
interface RoleFieldProps<T> {
  label: string;
  value: T;
  onChange: (value: T) => boolean;
}

function FieldLabel({ children }: { children: React.ReactNode }): React.ReactElement {
  return <span className='t12-medium text-(--content-neutral-medium)'>{children}</span>;
}

const HEX = /^#[0-9a-f]{6}$/i;

/** `x-makeit: color`: a `#rrggbb` string through the editor's solid colour picker. */
export function ColorRoleField({ label, value, onChange }: RoleFieldProps<string>) {
  return (
    <div className='flex flex-col gap-1'>
      <FieldLabel>{label}</FieldLabel>
      <SolidColorPickerField
        color={HEX.test(value) ? value : '#000000'}
        opacity={100}
        onChange={({ color }) => {
          if (color) onChange(color);
        }}
      />
    </div>
  );
}

/** `x-makeit: fontFamily`: a family from the editor's font library. */
export function FontRoleField({ label, value, onChange }: RoleFieldProps<string>) {
  return (
    <div className='flex flex-col gap-1'>
      <FieldLabel>{label}</FieldLabel>
      <FontFamilyPicker value={value} weight={400} onChange={(family) => onChange(family)} />
    </div>
  );
}

const NO_PATTERN = '__none__';

/**
 * `x-makeit: patternImage`: an image of the artwork's pattern library (by URL), or none.
 * Deleting a pattern from the library clears the field (core's `clearPatternImage`).
 */
export function PatternRoleField({ label, value, onChange }: RoleFieldProps<string>) {
  const { canUpload, patterns, uploadPattern } = useArtworkPatternAssets();
  const [isUploadOpen, setUploadOpen] = useState(false);
  const selected = patterns.find((pattern) => pattern.url === value);
  return (
    <div className='flex flex-col gap-1'>
      <div className='flex items-end gap-1'>
        <Select
          label={label}
          className='min-w-0! flex-1'
          selectedKey={value === '' ? NO_PATTERN : (selected?.url ?? null)}
          placeholder={value === '' ? 'None' : 'Pattern'}
          onSelectionChange={(key) => {
            if (key === null) return;
            onChange(key === NO_PATTERN ? '' : String(key));
          }}
        >
          <SelectItem id={NO_PATTERN} textValue='None'>
            None
          </SelectItem>
          {patterns.map((pattern) => (
            <SelectItem key={pattern.id} id={pattern.url} textValue={pattern.name}>
              {pattern.name}
            </SelectItem>
          ))}
        </Select>
        <Button
          variant='outline'
          color='neutral'
          aria-label={`Upload ${label}`}
          className='w-9! h-9! p-0! rounded-xl!'
          onPress={() => {
            if (!canUpload) {
              toast.danger('Save the artwork before uploading a pattern.');
              return;
            }
            setUploadOpen(true);
          }}
        >
          <Upload size={16} />
        </Button>
      </div>
      <UploadPatternModal
        isOpen={isUploadOpen}
        onClose={() => setUploadOpen(false)}
        onUpload={async (file) => {
          const pattern = await uploadPattern(file);
          onChange(pattern.url);
        }}
      />
    </div>
  );
}

const IMAGE_ASSET_TYPES = ['pattern', 'vector', 'shape'] as const;
const ASSET_LIST_STALE_MS = 5 * 60 * 1000;
const NO_ASSET = '0';

/**
 * `x-makeit: artworkAsset`: one of the artwork's uploaded images, by id (0 = none). The URL
 * of every listed upload is remembered, so the plugin's bake can draw the one it names.
 */
export function ArtworkAssetRoleField({ label, value, onChange }: RoleFieldProps<number>) {
  const artworkId = useArtworkRouteId();
  const { data: assets = [] } = useQuery({
    queryKey: ['runtime-plugin-artwork-assets', artworkId],
    queryFn: async () => {
      if (artworkId === null) return [];
      const lists = await Promise.all(
        IMAGE_ASSET_TYPES.map((type) => listArtworkAssets(artworkId, type)),
      );
      return lists.flat().map(toUploadedArtworkAsset);
    },
    enabled: artworkId !== null,
    staleTime: ASSET_LIST_STALE_MS,
  });
  useEffect(() => {
    for (const asset of assets) rememberArtworkAssetUrl(asset.id, asset.url);
  }, [assets]);
  return (
    <Select
      label={label}
      selectedKey={String(value)}
      placeholder={artworkId === null ? 'Save the artwork first' : 'None'}
      onSelectionChange={(key) => {
        if (key === null) return;
        onChange(Number(key));
      }}
    >
      <SelectItem id={NO_ASSET} textValue='None'>
        None
      </SelectItem>
      {assets.map((asset) => (
        <SelectItem key={asset.id} id={String(asset.id)} textValue={asset.name}>
          {asset.name}
        </SelectItem>
      ))}
    </Select>
  );
}
