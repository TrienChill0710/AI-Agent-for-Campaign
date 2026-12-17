import PluginIcon from '@/components/plugins/PluginIcon';
import Text from '@/components/system/Text/Text';
import type { ShopPluginVersion } from '@/lib/services/runtimePlugin.service';
import { formatDate } from '@/utils/assetDate.util';
import { formatBundleSize, pluginName } from '@/utils/plugin.util';

interface PluginCardProps {
  plugin: ShopPluginVersion;
  onSelect: (plugin: ShopPluginVersion) => void;
}

/** One of the shop's plugins at its newest version; opens its versions. */
export default function PluginCard({ plugin, onSelect }: PluginCardProps) {
  return (
    <button
      type='button'
      onClick={() => onSelect(plugin)}
      className='flex w-full cursor-pointer items-center gap-4 rounded-(--radius-16) border border-(--border-neutral-light) bg-(--background-common-surface) p-4 text-left transition-colors hover:bg-(--background-neutral-light) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--border-primary-default)'
    >
      <PluginIcon url={plugin.iconUrl} />
      <span className='flex min-w-0 flex-1 flex-col gap-1'>
        <Text as='span' size='16' weight='semibold' className='truncate'>
          {pluginName(plugin)}
        </Text>
        <Text as='span' size='12' color='muted' mono className='truncate'>
          {plugin.pluginId}
        </Text>
      </span>
      <span className='flex shrink-0 flex-col items-end gap-1'>
        <Text as='span' size='14' weight='medium'>
          {`v${plugin.version}`}
        </Text>
        <Text as='span' size='12' color='muted'>
          {`${formatBundleSize(plugin.bundleSize)} · ${formatDate(plugin.createdAt)}`}
        </Text>
      </span>
    </button>
  );
}
