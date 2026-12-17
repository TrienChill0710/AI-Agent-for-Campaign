'use client';

import { type DateValue, getLocalTimeZone, today } from '@internationalized/date';
import { useState } from 'react';
import { type Control, type FieldValues, useForm } from 'react-hook-form';
import FormDateInput from '@/components/form/FormDateInput';
import FormSelectInput from '@/components/form/FormSelectInput';
import FormTextAreaInput from '@/components/form/FormTextAreaInput';
import FormTextInput from '@/components/form/FormTextInput';
import ReferenceImagesField from '@/components/plugins/ReferenceImagesField';
import Button from '@/components/system/Button/Button';
import Dialog from '@/components/system/Dialog/Dialog';
import Text from '@/components/system/Text/Text';
import toast from '@/components/system/Toast/Toast';
import { useCreatePluginRequest } from '@/hooks/plugins/useCreatePluginRequest';
import {
  PLUGIN_REQUEST_USE_LABELS,
  PLUGIN_REQUEST_USES,
  type PluginRequestUse,
} from '@/types/plugin-request.types';
import { apiErrorMessage } from '@/utils/apiError.util';

interface PluginRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Called once a request is saved (the page shows the request list). */
  onSubmitted?: () => void;
}

interface RequestForm {
  name: string;
  description: string;
  usedFor: PluginRequestUse;
  buyerControls: string;
  neededBy: DateValue | null;
}

const DEFAULTS: RequestForm = {
  name: '',
  description: '',
  usedFor: 'artwork_element',
  buyerControls: '',
  neededBy: null,
};

const USE_OPTIONS = PLUGIN_REQUEST_USES.map((value) => ({
  value,
  label: PLUGIN_REQUEST_USE_LABELS[value],
}));

const trimmedLength = (min: number, max: number, minMessage: string) => (value: string) => {
  const length = value.trim().length;
  if (length < min) return minMessage;
  if (length > max) return `Use at most ${max} characters`;
  return true;
};

/**
 * Asks the team for a plugin the shop does not have. Mount a fresh one each time it opens
 * (`key`): closing keeps the form as it is so it does not empty while fading out.
 */
export default function PluginRequestModal({
  isOpen,
  onClose,
  onSubmitted,
}: PluginRequestModalProps) {
  const { control, handleSubmit } = useForm<RequestForm>({ defaultValues: DEFAULTS });
  const [images, setImages] = useState<File[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const { mutateAsync: createRequest, isPending } = useCreatePluginRequest();
  // The form wrappers type `control` loosely.
  const formControl = control as unknown as Control<FieldValues>;

  const send = handleSubmit(async (values) => {
    setSubmitError(null);
    try {
      await createRequest({
        name: values.name,
        description: values.description,
        usedFor: values.usedFor,
        buyerControls: values.buyerControls,
        neededBy: values.neededBy?.toString() ?? '',
        referenceImages: images,
      });
      toast.success('Request sent', 'Follow its status under My requests.');
      onSubmitted?.();
      onClose();
    } catch (error) {
      setSubmitError(apiErrorMessage(error, 'The request could not be sent. Please try again.'));
    }
  });

  return (
    <Dialog.Root
      isOpen={isOpen}
      onOpenChange={(open) => !open && onClose()}
      isDismissable={!isPending}
      width={600}
    >
      <Dialog.Content>
        <Dialog.Header title='Request a plugin' onClose={onClose} />
        <form
          noValidate
          className='flex min-h-0 flex-1 flex-col'
          onSubmit={(event) => void send(event)}
        >
          <Dialog.Body className='flex flex-col gap-5 p-6'>
            <Text size='14' color='muted'>
              Tell us what you need. We review every request and update its status here.
            </Text>
            <FormTextInput
              name='name'
              control={formControl}
              label='Name'
              placeholder='e.g. Star map'
              disabled={isPending}
              rules={{
                validate: (value: string) =>
                  value.trim().length === 0
                    ? 'Name is required'
                    : trimmedLength(3, 80, 'Use at least 3 characters')(value),
              }}
            />
            <FormTextAreaInput
              name='description'
              control={formControl}
              label='What should it do?'
              placeholder='Describe what the element shows and how it behaves.'
              rows={4}
              disabled={isPending}
              rules={{
                validate: (value: string) =>
                  value.trim().length === 0
                    ? 'Describe what the plugin should do'
                    : trimmedLength(20, 2000, 'Use at least 20 characters')(value),
              }}
            />
            <FormSelectInput
              name='usedFor'
              control={formControl}
              label='Used for'
              options={USE_OPTIONS}
              disabled={isPending}
            />
            <FormTextAreaInput
              name='buyerControls'
              control={formControl}
              label='What should buyers be able to change?'
              placeholder='Optional, e.g. the date and the city.'
              rows={2}
              disabled={isPending}
              rules={{ validate: trimmedLength(0, 1000, '') }}
            />
            <FormDateInput
              name='neededBy'
              control={formControl}
              label='Needed by'
              disabled={isPending}
              rules={{
                validate: (value: DateValue | null) =>
                  !value ||
                  value.compare(today(getLocalTimeZone())) >= 0 ||
                  'Pick today or a later date',
              }}
            />
            <ReferenceImagesField files={images} isDisabled={isPending} onChange={setImages} />
            {submitError && (
              <div
                role='alert'
                className='rounded-(--radius-8) bg-(--background-danger-subtle) px-3 py-2'
              >
                <Text size='14' color='danger'>
                  {submitError}
                </Text>
              </div>
            )}
          </Dialog.Body>
          <Dialog.Footer>
            <Button variant='outline' color='neutral' size='medium' onPress={onClose}>
              Cancel
            </Button>
            <Button
              variant='fill'
              color='primary'
              size='medium'
              type='submit'
              isDisabled={isPending}
            >
              {isPending ? 'Sending…' : 'Send request'}
            </Button>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog.Root>
  );
}
