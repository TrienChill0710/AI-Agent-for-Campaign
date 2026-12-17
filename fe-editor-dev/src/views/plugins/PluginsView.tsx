'use client';

import { Plus, Upload } from 'lucide-react';
import { type Key, useState } from 'react';
import PluginList from '@/components/plugins/PluginList';
import PluginRequestDetail from '@/components/plugins/PluginRequestDetail';
import PluginRequestList from '@/components/plugins/PluginRequestList';
import PluginRequestModal from '@/components/plugins/PluginRequestModal';
import PluginVersionsDialog from '@/components/plugins/PluginVersionsDialog';
import UploadPluginVersionModal from '@/components/plugins/UploadPluginVersionModal';
import Button from '@/components/system/Button/Button';
import Tabs, { MITab, MITabList, MITabPanel } from '@/components/system/Tabs/Tabs';
import { usePlugins } from '@/hooks/plugins/usePlugins';
import type { ShopPluginVersion } from '@/lib/services/runtimePlugin.service';
import type { PluginRequest } from '@/types/plugin-request.types';

type PluginsTab = 'installed' | 'requests';

/**
 * The shop's plugins and its requests for new ones (the page title is in the top
 * navigation). Requesting and uploading open dialogs over either tab.
 */
export default function PluginsView() {
  const { data: plugins, isLoading, isError, refetch } = usePlugins();
  const [tab, setTab] = useState<PluginsTab>('installed');
  const [openedPlugin, setOpenedPlugin] = useState<ShopPluginVersion | null>(null);
  const [openedRequest, setOpenedRequest] = useState<PluginRequest | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isRequestOpen, setIsRequestOpen] = useState(false);
  // Bumped on open: each opening mounts a fresh dialog, so none needs to reset itself.
  const [uploadKey, setUploadKey] = useState(0);
  const [requestKey, setRequestKey] = useState(0);

  const openUpload = () => {
    setUploadKey((key) => key + 1);
    setIsUploadOpen(true);
  };
  const openRequest = () => {
    setRequestKey((key) => key + 1);
    setIsRequestOpen(true);
  };

  const requestButton = (
    <Button
      variant='fill'
      color='primary'
      size='medium'
      icon='left'
      iconElement={<Plus size={20} />}
      onPress={openRequest}
    >
      Request a plugin
    </Button>
  );
  const uploadButton = (
    <Button
      variant='outline'
      color='neutral'
      size='medium'
      icon='left'
      iconElement={<Upload size={20} />}
      onPress={openUpload}
    >
      Upload version
    </Button>
  );

  return (
    <div className='flex h-full flex-col bg-(--background-common-surface)'>
      <div className='flex flex-col gap-6 p-6 pt-4'>
        <div className='flex items-center justify-end gap-3'>
          {uploadButton}
          {requestButton}
        </div>
        <Tabs selectedKey={tab} onSelectionChange={(key: Key) => setTab(key as PluginsTab)}>
          <MITabList aria-label='Plugins'>
            <MITab id='installed'>Installed</MITab>
            <MITab id='requests'>My requests</MITab>
          </MITabList>
          <MITabPanel id='installed' className='pt-6'>
            <PluginList
              plugins={plugins}
              isLoading={isLoading}
              isError={isError}
              onRetry={() => refetch()}
              onSelect={setOpenedPlugin}
            />
          </MITabPanel>
          <MITabPanel id='requests' className='pt-6'>
            <PluginRequestList onSelect={setOpenedRequest} />
          </MITabPanel>
        </Tabs>
      </div>
      <PluginVersionsDialog plugin={openedPlugin} onClose={() => setOpenedPlugin(null)} />
      <PluginRequestDetail request={openedRequest} onClose={() => setOpenedRequest(null)} />
      <UploadPluginVersionModal
        key={`upload-${uploadKey}`}
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
      />
      <PluginRequestModal
        key={`request-${requestKey}`}
        isOpen={isRequestOpen}
        onClose={() => setIsRequestOpen(false)}
        onSubmitted={() => setTab('requests')}
      />
    </div>
  );
}
