/**
 * The editable Storefront Settings draft and its writers.
 *
 * Extracted from `StorefrontSettingsView` so the view stays a layout shell: it
 * owns *when* to seed and *how* to write a setting, while the view owns the
 * chrome, the guards and the render branches.
 *
 * Everything here is derived from, or a copy of, the server record — no wire
 * calls of its own. Save remains the only commit point.
 */

import { useCallback, useMemo, useRef, useState } from 'react';
import { ButtonStyleTarget, type PreviewDevice } from '@/enums/storefront-settings.enum';
import type { StorefrontSettingsPage } from '@/types/storefront-settings-api.types';
import type {
  ButtonColorOpacity,
  PersonalizedButtonStyle,
  StorefrontSettings,
} from '@/types/storefront-settings.types';

/**
 * The opacity record paired with each CTA's style record.
 *
 * `ButtonStyleTarget` names the *style* key, and the two are stored side by
 * side, so this map keeps the pairing in one place rather than deriving a key
 * by string surgery.
 */
const OPACITY_KEY_BY_TARGET = {
  [ButtonStyleTarget.SHARE]: 'shareButtonOpacity',
  [ButtonStyleTarget.PERSONALIZED]: 'personalizedButtonOpacity',
} as const satisfies Record<ButtonStyleTarget, keyof StorefrontSettings>;

export interface UseStorefrontSettingsDraftParams {
  /** The loaded server record, or `undefined` before the first response. */
  serverSettings: StorefrontSettings | undefined;
  /** Page the record belongs to; part of the seed identity. */
  page: StorefrontSettingsPage;
  /** Bumps on every save; the rest of the seed identity. */
  version: number;
}

export interface UseStorefrontSettingsDraftResult {
  /** `null` until the first server response seeds it. */
  draft: StorefrontSettings | null;
  /** The draft differs from the record it was seeded from. */
  isDirty: boolean;
  /** Writes one flat setting. */
  updateSetting: <K extends keyof StorefrontSettings>(key: K, value: StorefrontSettings[K]) => void;
  /** Writes one field of one CTA's style, for one device. */
  updateButtonStyle: <K extends keyof PersonalizedButtonStyle>(
    target: ButtonStyleTarget,
    device: PreviewDevice,
    key: K,
    value: PersonalizedButtonStyle[K],
  ) => void;
  /** Writes one colour alpha of one CTA, for one device. */
  updateButtonOpacity: (
    target: ButtonStyleTarget,
    device: PreviewDevice,
    field: keyof ButtonColorOpacity,
    value: number,
  ) => void;
}

export default function useStorefrontSettingsDraft({
  serverSettings,
  page,
  version,
}: UseStorefrontSettingsDraftParams): UseStorefrontSettingsDraftResult {
  const [draft, setDraft] = useState<StorefrontSettings | null>(null);
  /* Identifies the server record the draft was seeded from. `page` alone is not
     enough — a save bumps `version`, and the draft must re-seed from the saved
     record so `isDirty` settles back to false. */
  const seededFrom = useRef<string | null>(null);

  /* Seeded during render, not in an effect: an effect would paint one frame of
     the stale draft first, and — because it reruns on every `serverSettings`
     identity change — a background refetch would silently overwrite edits the
     merchant had not saved. Keying on `page:version` re-seeds only when the
     server record genuinely changes. */
  const seedKey = `${page}:${version}`;
  if (serverSettings && seededFrom.current !== seedKey) {
    seededFrom.current = seedKey;
    setDraft(serverSettings);
  }

  const updateSetting = useCallback(
    <K extends keyof StorefrontSettings>(key: K, value: StorefrontSettings[K]) => {
      setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
    },
    [],
  );

  /**
   * Writer for the two **per-device** CTA style records. Separate from
   * `updateSetting` because one generic cannot express both a flat write and a
   * two-level nested one without losing type safety at the call site.
   *
   * `device` is an explicit argument rather than read off the draft: the CTA
   * scope is per-section pointer state owned by the screen, not a saved
   * setting. Only the addressed device's record is rebuilt, so styling desktop
   * can never write mobile — which is the whole point of per-device storage.
   *
   * Generic over `PersonalizedButtonStyle` — a `ButtonStyle` plus `text` — so
   * one writer serves both CTAs: the Share record's fields are a subset, and
   * its section never offers `text`. Each key stays bound to its own value
   * type, so a string into `fontSize` still fails to compile.
   */
  const updateButtonStyle = useCallback(
    <K extends keyof PersonalizedButtonStyle>(
      target: ButtonStyleTarget,
      device: PreviewDevice,
      key: K,
      value: PersonalizedButtonStyle[K],
    ) => {
      setDraft((prev) =>
        prev
          ? {
              ...prev,
              [target]: {
                ...prev[target],
                [device]: { ...prev[target][device], [key]: value },
              },
            }
          : prev,
      );
    },
    [],
  );

  /**
   * The alpha counterpart to `updateButtonStyle`, addressed the same way (one
   * target, one device, one field) so styling desktop can never write mobile's
   * alpha.
   */
  const updateButtonOpacity = useCallback(
    (
      target: ButtonStyleTarget,
      device: PreviewDevice,
      field: keyof ButtonColorOpacity,
      value: number,
    ) => {
      const key = OPACITY_KEY_BY_TARGET[target];
      setDraft((prev) =>
        prev
          ? {
              ...prev,
              [key]: {
                ...prev[key],
                [device]: { ...prev[key][device], [field]: value },
              },
            }
          : prev,
      );
    },
    [],
  );

  /* Structural compare rather than a flag: a flag set by every writer would
     also fire when a control is toggled back to its original value. */
  const isDirty = useMemo(
    () =>
      draft !== null &&
      serverSettings !== undefined &&
      JSON.stringify(draft) !== JSON.stringify(serverSettings),
    [draft, serverSettings],
  );

  return { draft, isDirty, updateSetting, updateButtonStyle, updateButtonOpacity };
}
