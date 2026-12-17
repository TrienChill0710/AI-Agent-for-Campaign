'use client';

import Badge from '@/components/system/Badge/Badge';
import Button from '@/components/system/Button/Button';
import Dialog from '@/components/system/Dialog/Dialog';
import Text from '@/components/system/Text/Text';
import { usePluginVersions } from '@/hooks/plugins/usePluginVersions';
import type { ShopPluginVersion } from '@/lib/services/runtimePlugin.service';
import { formatDate } from '@/utils/assetDate.util';
import { formatBundleSize, pluginName } from '@/utils/plugin.util';

interface PluginVersionsDialogProps {
  /** The plugin whose versions are shown; closed when null. */
  plugin: ShopPluginVersion | null;
  onClose: () => void;
}

function VersionList({ pluginId }: { pluginId: string }) {
  const { data: versions, isLoading, isError, refetch } = usePluginVersions(pluginId);

  if (isLoading) {
    return (
      <Text color='muted' className='py-6 text-center'>
        Loading versions…
      </Text>
    );
  }
  if (isError) {
    return (
      <div className='flex flex-col items-center gap-3 py-6' role='alert'>
        <Text>Could not load the versions.</Text>
        <Button variant='outline' color='neutral' size='small' onPress={() => refetch()}>
          Retry
        </Button>
      </div>
    );
  }
  return (
    <ul className='flex flex-col divide-y divide-(--border-neutral-light)'>
      {(versions ?? []).map((entry, index) => (
        <li key={entry.version} className='flex items-center justify-between gap-4 py-3'>
          <span className='flex items-center gap-2'>
            <Text as='span' size='14' weight='medium'>
              {`v${entry.version}`}
            </Text>
            {index === 0 && <Badge state='active' label='Latest' />}
          </span>
          <Text as='span' size='12' color='muted'>
            {`${formatBundleSize(entry.bundleSize)} · ${formatDate(entry.createdAt)}`}
          </Text>
        </li>
      ))}
    </ul>
  );
}

/** Every version of a plugin, newest first. Versions are immutable, so this only reads. */
export default function PluginVersionsDialog({ plugin, onClose }: PluginVersionsDialogProps) {
  return (
    <Dialog.Root isOpen={plugin !== null} onOpenChange={(open) => !open && onClose()} width={480}>
      <Dialog.Content>
        {plugin && (
          <>
            <Dialog.Header title={pluginName(plugin)} onClose={onClose} />
            <Dialog.Body className='flex flex-col gap-2 px-6 py-4'>
              <Text size='12' color='muted' mono>
                {plugin.pluginId}
              </Text>
              <VersionList pluginId={plugin.pluginId} />
            </Dialog.Body>
          </>
        )}
      </Dialog.Content>
    </Dialog.Root>
  );
}
