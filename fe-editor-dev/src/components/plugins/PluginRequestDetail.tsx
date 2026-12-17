'use client';

import type { ReactNode } from 'react';
import PluginRequestStatusBadge from '@/components/plugins/PluginRequestStatusBadge';
import Dialog from '@/components/system/Dialog/Dialog';
import Text from '@/components/system/Text/Text';
import { PLUGIN_REQUEST_USE_LABELS, type PluginRequest } from '@/types/plugin-request.types';
import { formatCalendarDate, formatDate } from '@/utils/assetDate.util';

interface PluginRequestDetailProps {
  /** The request shown; closed when null. */
  request: PluginRequest | null;
  onClose: () => void;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className='flex flex-col gap-1'>
      <Text as='dt' size='12' weight='medium' color='muted'>
        {label}
      </Text>
      <Text as='dd' size='14' className='whitespace-pre-line wrap-break-word'>
        {children}
      </Text>
    </div>
  );
}

/** A sent request, read-only: what was asked for and where it stands. */
export default function PluginRequestDetail({ request, onClose }: PluginRequestDetailProps) {
  return (
    <Dialog.Root isOpen={request !== null} onOpenChange={(open) => !open && onClose()} width={560}>
      <Dialog.Content>
        {request && (
          <>
            <Dialog.Header title={request.name} onClose={onClose} />
            <Dialog.Body className='p-6'>
              <dl className='flex flex-col gap-4'>
                <Row label='Status'>
                  <PluginRequestStatusBadge status={request.status} />
                </Row>
                {request.statusNote && <Row label='Note from the team'>{request.statusNote}</Row>}
                {request.pluginId && <Row label='Plugin'>{request.pluginId}</Row>}
                <Row label='What should it do?'>{request.description}</Row>
                <Row label='Used for'>{PLUGIN_REQUEST_USE_LABELS[request.usedFor]}</Row>
                {request.buyerControls && (
                  <Row label='What buyers can change'>{request.buyerControls}</Row>
                )}
                {request.neededBy && (
                  <Row label='Needed by'>{formatCalendarDate(request.neededBy)}</Row>
                )}
                {request.referenceImages.length > 0 && (
                  <Row label='Reference images'>
                    {request.referenceImages.map((image) => image.fileName).join('\n')}
                  </Row>
                )}
                <Row label='Sent'>{formatDate(request.createdAt)}</Row>
              </dl>
            </Dialog.Body>
          </>
        )}
      </Dialog.Content>
    </Dialog.Root>
  );
}
