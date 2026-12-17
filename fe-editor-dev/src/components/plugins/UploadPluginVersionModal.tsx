'use client';

import { useRef, useState } from 'react';
import PluginFileField from '@/components/plugins/PluginFileField';
import Button from '@/components/system/Button/Button';
import Dialog from '@/components/system/Dialog/Dialog';
import Text from '@/components/system/Text/Text';
import toast from '@/components/system/Toast/Toast';
import { useUploadPluginVersion } from '@/hooks/plugins/useUploadPluginVersion';
import {
  checkPluginUpload,
  type PluginUploadField,
  type PluginUploadFiles,
} from '@/lib/plugins/checkPluginUpload';
import { uploadErrorMessage } from '@/lib/services/runtimePlugin.service';
import type { UploadKind } from '@/types/upload.types';
import {
  acceptFor,
  uploadRejectionMessage,
  validateUploadFile,
} from '@/utils/uploadValidation.util';

interface UploadPluginVersionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type Files = Record<PluginUploadField, File | null>;
type Errors = Partial<Record<PluginUploadField, string>>;

const NO_FILES: Files = { manifest: null, bundle: null, icon: null };

/** The upload kind each staged file goes up as; the manifest is sent as text. */
const KIND: Partial<Record<PluginUploadField, UploadKind>> = {
  bundle: 'plugin_bundle',
  icon: 'plugin_icon',
};

async function pickError(field: PluginUploadField, file: File): Promise<string | undefined> {
  const kind = KIND[field];
  if (!kind) {
    return file.name.toLowerCase().endsWith('.json') ? undefined : 'Only JSON files are supported';
  }
  try {
    const rejection = await validateUploadFile(kind, file);
    return rejection ? uploadRejectionMessage(kind, rejection) : undefined;
  } catch {
    return 'File could not be read. Please choose it again.';
  }
}

/**
 * Adds a version of one of the shop's plugins: its manifest, bundle and (when the manifest
 * names one) icon. What the browser can check is checked before anything is uploaded.
 */
export default function UploadPluginVersionModal({
  isOpen,
  onClose,
}: UploadPluginVersionModalProps) {
  const [files, setFiles] = useState<Files>(NO_FILES);
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const { mutateAsync: upload, isPending } = useUploadPluginVersion();

  const isBusy = isChecking || isPending;

  // The page mounts a fresh modal each time it opens, so closing leaves the fields as they
  // are (no flash of an empty form while the dialog fades out).
  const close = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    onClose();
  };

  const pick = async (field: PluginUploadField, file: File) => {
    setServerError(null);
    const error = await pickError(field, file);
    setErrors((previous) => ({ ...previous, [field]: error }));
    setFiles((previous) => ({ ...previous, [field]: error ? null : file }));
  };

  const clear = (field: PluginUploadField) => {
    setFiles((previous) => ({ ...previous, [field]: null }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  /** The check of the picked files; null when they could not be read at all. */
  const check = async (picked: PluginUploadFiles) => {
    setIsChecking(true);
    try {
      return await checkPluginUpload(picked);
    } catch {
      // No WebCrypto (an http origin) or a file that changed on disk since it was picked.
      return null;
    } finally {
      setIsChecking(false);
    }
  };

  const submit = async () => {
    const { manifest, bundle, icon } = files;
    if (!manifest || !bundle) return;
    setServerError(null);
    // Made before the check, so closing while a large bundle is hashed cancels the upload too.
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const checked = await check({ manifest, bundle, icon });
      if (controller.signal.aborted) return;
      if (!checked) {
        setServerError('The files could not be checked. Pick them again and retry.');
        return;
      }
      if (!checked.ok) {
        setErrors(Object.fromEntries(checked.issues.map((issue) => [issue.field, issue.message])));
        return;
      }
      setErrors({});
      const created = await upload({
        manifestText: checked.manifestText,
        bundle,
        icon,
        signal: controller.signal,
      });
      toast.success(
        `${created.pluginId}@${created.version} uploaded`,
        'Reload the editor to use this version in new artworks.',
      );
      close();
    } catch (error) {
      if (!controller.signal.aborted) setServerError(uploadErrorMessage(error));
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  };

  const field = (name: PluginUploadField, label: string, hint: string, accept: string) => (
    <PluginFileField
      label={label}
      hint={hint}
      accept={accept}
      file={files[name]}
      error={errors[name]}
      isDisabled={isBusy}
      onPick={(file) => void pick(name, file)}
      onClear={() => clear(name)}
    />
  );

  return (
    <Dialog.Root
      isOpen={isOpen}
      onOpenChange={(open) => !open && close()}
      isDismissable={!isBusy}
      width={560}
    >
      <Dialog.Content>
        <Dialog.Header title='Upload plugin version' onClose={close} />
        <Dialog.Body className='flex flex-col gap-5 p-6'>
          <Text size='14' color='muted'>
            Versions cannot be changed once uploaded. To fix one, raise its version and upload
            again.
          </Text>
          {field('manifest', 'Manifest', 'manifest.json, up to 64 KB', '.json,application/json')}
          {field('bundle', 'Bundle', 'The built .js file, up to 5 MB', acceptFor('plugin_bundle'))}
          {field(
            'icon',
            'Icon',
            'PNG, WebP or SVG, up to 256 KB. Only when the manifest names an icon.',
            acceptFor('plugin_icon'),
          )}
          {serverError && (
            <div
              role='alert'
              className='rounded-(--radius-8) bg-(--background-danger-subtle) px-3 py-2'
            >
              <Text size='14' color='danger'>
                {serverError}
              </Text>
            </div>
          )}
        </Dialog.Body>
        <Dialog.Footer>
          <Button variant='outline' color='neutral' size='medium' onPress={close}>
            Cancel
          </Button>
          <Button
            variant='fill'
            color='primary'
            size='medium'
            isDisabled={!files.manifest || !files.bundle || isBusy}
            onPress={() => void submit()}
          >
            {isPending ? 'Uploading…' : 'Upload'}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
}
