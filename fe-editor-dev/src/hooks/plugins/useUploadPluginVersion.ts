'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  type PluginVersionUpload,
  uploadPluginVersion,
} from '@/lib/services/runtimePlugin.service';
import { PLUGINS_QUERY_KEY } from './usePlugins';

interface UploadVariables extends PluginVersionUpload {
  signal?: AbortSignal;
}

/** Uploads a version; the plugin list and its versions are read again once it is added. */
export function useUploadPluginVersion() {
  const queryClient = useQueryClient();
  return useMutation({
    // The modal shows the outcome itself, so the global mutation toasts stay quiet.
    mutationKey: ['upload-plugin-version', 'no-message'],
    mutationFn: ({ signal, ...upload }: UploadVariables) => uploadPluginVersion(upload, { signal }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PLUGINS_QUERY_KEY }),
  });
}
