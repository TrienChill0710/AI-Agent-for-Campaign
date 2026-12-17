'use client';

import { useMutation } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import toast from '@/components/system/Toast/Toast';
import type {
  PersonalizePhotoEffectId,
  PersonalizePhotoToolId,
} from '@/constants/artworkPersonalize.constants';
import { CONTENT_TYPE_BY_EXTENSION } from '@/constants/upload.constant';
import { artworkControllerProcessPhotoMutation } from '@/lib/api/@tanstack/react-query.gen';
import { apiErrorMessage } from '@/utils/apiError.util';
import { extensionOf, extensionOfContentType } from '@/utils/uploadValidation.util';
import { measurePreviewSource } from '@/lib/artwork/previewSource';

type SourceSize = { width: number; height: number };

export type PhotoEffectsSource = { url: string; file: File | null } | null;

export type ProcessedPhoto = { url: string; size: SourceSize | null };

const PROCESS_FAILED_MESSAGE = 'Could not apply the photo effects. Please try again.';
const PROCESS_SUCCESS_MESSAGE = 'Preview updated with the selected effects.';
const PROCESS_CANCELLED_MESSAGE =
  'Preview refresh cancelled because the options changed. Refresh preview again to apply.';
const MUTATION_KEY = 'photo-effects-preview';

const requestKey = (
  source: PhotoEffectsSource,
  effectId: PersonalizePhotoEffectId | null,
  toolId: PersonalizePhotoToolId | null,
) => `${source?.url ?? ''}|${effectId ?? ''}|${toolId ?? ''}`;

function storedFileName(url: string, contentType: string): string {
  let base = 'photo';
  try {
    base = decodeURIComponent(new URL(url, window.location.href).pathname.split('/').pop() || base);
  } catch {}
  const extension = extensionOf(base) || extensionOfContentType(contentType) || 'png';
  return extensionOf(base) ? base : `${base}.${extension}`;
}

async function sourceFile(
  source: NonNullable<PhotoEffectsSource>,
  signal: AbortSignal,
): Promise<File> {
  if (source.file) return source.file;
  const response = await fetch(source.url, { signal });
  if (!response.ok) throw new Error(PROCESS_FAILED_MESSAGE);
  const blob = await response.blob();
  const name = storedFileName(source.url, blob.type);
  return new File([blob], name, {
    type: CONTENT_TYPE_BY_EXTENSION[extensionOf(name)] ?? blob.type,
  });
}

export function usePhotoEffectsPreview(
  source: PhotoEffectsSource,
  effectId: PersonalizePhotoEffectId | null,
  toolId: PersonalizePhotoToolId | null,
) {
  const key = requestKey(source, effectId, toolId);
  const [result, setResult] = useState<(ProcessedPhoto & { key: string }) | null>(null);
  const resultUrlRef = useRef<string | null>(null);
  const requestRef = useRef(0);
  const abortRef = useRef<{ controller: AbortController; key: string } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const replaceResult = useCallback((next: (ProcessedPhoto & { key: string }) | null) => {
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    resultUrlRef.current = next?.url ?? null;
    setResult(next);
  }, []);

  useEffect(() => () => replaceResult(null), [replaceResult]);

  useEffect(() => {
    const inFlight = abortRef.current;
    if (!inFlight || inFlight.key === key) return;
    inFlight.controller.abort();
    abortRef.current = null;
    toast.warn(PROCESS_CANCELLED_MESSAGE);
  }, [key]);

  useEffect(() => () => abortRef.current?.controller.abort(), []);

  const { mutateAsync } = useMutation({
    ...artworkControllerProcessPhotoMutation(),
    mutationKey: [MUTATION_KEY],
  });

  const refresh = useCallback(async () => {
    if (!source || (!effectId && !toolId)) return;
    abortRef.current?.controller.abort();
    const controller = new AbortController();
    abortRef.current = { controller, key };
    const request = ++requestRef.current;
    const isCurrent = () => request === requestRef.current;
    setIsProcessing(true);
    try {
      const file = await sourceFile(source, controller.signal);
      const blob = await mutateAsync({
        body: {
          file,
          ...(effectId ? { photoEffects: [effectId] } : {}),
          ...(toolId ? { photoTool: toolId } : {}),
        },
        signal: controller.signal,
      });
      const url = URL.createObjectURL(blob);
      const size = await measurePreviewSource(false, url);
      if (controller.signal.aborted) {
        URL.revokeObjectURL(url);
        return;
      }
      replaceResult({ key, url, size });
      toast.success(PROCESS_SUCCESS_MESSAGE);
    } catch (error) {
      if (!controller.signal.aborted) {
        toast.danger(apiErrorMessage(error, PROCESS_FAILED_MESSAGE));
      }
    } finally {
      if (abortRef.current?.controller === controller) abortRef.current = null;
      if (isCurrent()) setIsProcessing(false);
    }
  }, [source, effectId, toolId, key, mutateAsync, replaceResult]);

  return {
    processed: result?.key === key ? result : null,
    canRefresh: source !== null && (effectId !== null || toolId !== null),
    isProcessing,
    refresh,
  };
}
