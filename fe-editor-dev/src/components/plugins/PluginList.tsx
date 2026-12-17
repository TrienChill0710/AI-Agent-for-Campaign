import FolderEmpty from '@/assets/images/common/folder-empty.svg';
import EmptyState from '@/components/common/EmptyState';
import PluginCard from '@/components/plugins/PluginCard';
import Button from '@/components/system/Button/Button';
import Text from '@/components/system/Text/Text';
import type { ShopPluginVersion } from '@/lib/services/runtimePlugin.service';

interface PluginListProps {
  plugins: ShopPluginVersion[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onSelect: (plugin: ShopPluginVersion) => void;
}

const GRID = 'grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3';

function PluginListSkeleton() {
  return (
    <div className={GRID} role='status' aria-label='Loading plugins'>
      {Array.from({ length: 6 }, (_, index) => (
        <div
          key={index}
          aria-hidden='true'
          className='flex animate-pulse items-center gap-4 rounded-(--radius-16) border border-(--border-neutral-light) p-4'
        >
          <div className='size-12 rounded-(--radius-12) bg-(--background-neutral-medium)' />
          <div className='flex flex-1 flex-col gap-2'>
            <div className='h-3.5 w-2/5 rounded-md bg-(--background-neutral-medium)' />
            <div className='h-3 w-1/4 rounded-md bg-(--background-neutral-medium)' />
          </div>
        </div>
      ))}
    </div>
  );
}

/** The shop's plugins: loading, error, empty or the grid. */
export default function PluginList({
  plugins,
  isLoading,
  isError,
  onRetry,
  onSelect,
}: PluginListProps) {
  if (isLoading) return <PluginListSkeleton />;

  if (isError) {
    return (
      <div className='flex flex-col items-center gap-4 py-12' role='alert'>
        <Text size='16' weight='medium'>
          Could not load your plugins.
        </Text>
        <Button variant='outline' color='neutral' size='medium' onPress={onRetry}>
          Retry
        </Button>
      </div>
    );
  }

  if (!plugins || plugins.length === 0) {
    return <EmptyState icon={FolderEmpty} label='No plugins yet' />;
  }

  return (
    <ul className={GRID}>
      {plugins.map((plugin) => (
        <li key={plugin.pluginId}>
          <PluginCard plugin={plugin} onSelect={onSelect} />
        </li>
      ))}
    </ul>
  );
}
