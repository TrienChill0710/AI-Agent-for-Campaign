'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type ArtworkSetupUnit,
  convertFromPixels,
  convertToPixels,
} from '@makeit-pod/core/shared/geometry/units';
import {
  findMatchingSetupOption,
  formatArtworkDisplayValue,
  getDefaultSetupResolution,
  MAX_SETUP_DIMENSION_PX,
  MAX_SETUP_RESOLUTION,
  MIN_SETUP_RESOLUTION,
  parseArtworkNumericInput,
  sanitizeArtworkNumericInput,
} from '@/lib/artwork/setupArtwork';
import type { SetupOption } from '@/types/artwork.types';

interface UseArtworkSetupFormParams {
  setupOptions: SetupOption[];
  initialOptionId?: string | null;
  initialWidthPx?: number;
  initialHeightPx?: number;
  initialResolution?: number;
  initialUnit?: ArtworkSetupUnit;
  initialLocked?: boolean;
}

interface ExactPixelSize {
  width: number;
  height: number;
}

interface ResetArtworkSetupFormParams {
  optionId?: string | null;
  widthPx?: number;
  heightPx?: number;
  resolution?: number;
  unit?: ArtworkSetupUnit;
  locked?: boolean;
}

function resolveDefaultSetupOptionId(setupOptions: SetupOption[], optionId?: string | null) {
  if (optionId && setupOptions.some((option) => option.id === optionId)) return optionId;
  return setupOptions[0]?.id ?? null;
}

export function useArtworkSetupForm({
  setupOptions,
  initialOptionId,
  initialWidthPx,
  initialHeightPx,
  initialResolution = getDefaultSetupResolution(),
  initialUnit = 'px',
  initialLocked = false,
}: UseArtworkSetupFormParams) {
  const defaultOptionId = useMemo(
    () => resolveDefaultSetupOptionId(setupOptions, initialOptionId),
    [initialOptionId, setupOptions],
  );
  const defaultOption = useMemo(
    () => setupOptions.find((option) => option.id === defaultOptionId) ?? setupOptions[0] ?? null,
    [defaultOptionId, setupOptions],
  );

  const initialWidth = initialWidthPx ?? defaultOption?.widthPx ?? 1000;
  const initialHeight = initialHeightPx ?? defaultOption?.heightPx ?? 1000;
  const initialMatchedOption = useMemo(
    () =>
      findMatchingSetupOption(
        setupOptions,
        Math.round(initialWidth),
        Math.round(initialHeight),
        initialResolution,
      ),
    [initialHeight, initialResolution, initialWidth, setupOptions],
  );

  const [widthInput, setWidthInput] = useState(
    formatArtworkDisplayValue(initialWidth, initialUnit),
  );
  const [heightInput, setHeightInput] = useState(
    formatArtworkDisplayValue(initialHeight, initialUnit),
  );
  const [resolutionInput, setResolutionInput] = useState(String(initialResolution));
  const [unit, setUnit] = useState<ArtworkSetupUnit>(initialUnit);
  const [isAspectRatioLocked, setIsAspectRatioLocked] = useState(initialLocked);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(
    initialMatchedOption?.id ?? defaultOptionId,
  );
  const [exactPx, setExactPx] = useState<ExactPixelSize | null>(
    initialUnit === 'px'
      ? { width: Math.round(initialWidth), height: Math.round(initialHeight) }
      : null,
  );

  const lockedAspectRatioRef = useRef(
    initialHeight > 0
      ? initialWidth / initialHeight
      : defaultOption
        ? defaultOption.widthPx / defaultOption.heightPx
        : 1,
  );

  const widthValue = useMemo(() => parseArtworkNumericInput(widthInput), [widthInput]);
  const heightValue = useMemo(() => parseArtworkNumericInput(heightInput), [heightInput]);
  const resolutionValue = useMemo(
    () => parseArtworkNumericInput(resolutionInput),
    [resolutionInput],
  );

  const widthPx = useMemo(
    () =>
      exactPx !== null
        ? exactPx.width
        : widthValue === null || resolutionValue === null
          ? null
          : convertToPixels(widthValue, unit, resolutionValue),
    [exactPx, resolutionValue, unit, widthValue],
  );
  const heightPx = useMemo(
    () =>
      exactPx !== null
        ? exactPx.height
        : heightValue === null || resolutionValue === null
          ? null
          : convertToPixels(heightValue, unit, resolutionValue),
    [exactPx, heightValue, resolutionValue, unit],
  );

  const isDimensionOverLimit =
    (widthPx ?? 0) > MAX_SETUP_DIMENSION_PX || (heightPx ?? 0) > MAX_SETUP_DIMENSION_PX;
  const convertedLimit =
    resolutionValue === null
      ? null
      : convertFromPixels(MAX_SETUP_DIMENSION_PX, unit, resolutionValue);
  const dimensionLimitLabel =
    convertedLimit === null
      ? `${MAX_SETUP_DIMENSION_PX} px`
      : `${Math.floor(convertedLimit)} ${unit}`;
  const dimensionError =
    widthValue === null || heightValue === null || widthValue <= 0 || heightValue <= 0
      ? 'Width and height must be greater than 0'
      : isDimensionOverLimit
        ? `Width and height must not exceed ${dimensionLimitLabel}`
        : null;
  const isResolutionInRange =
    resolutionValue !== null &&
    resolutionValue >= MIN_SETUP_RESOLUTION &&
    resolutionValue <= MAX_SETUP_RESOLUTION;
  // Empty DPI keeps Apply locked, so it must also explain why inline.
  const resolutionError =
    resolutionValue === null || resolutionValue <= 0
      ? 'Resolution must be greater than 0'
      : isResolutionInRange
        ? null
        : `DPI must be between ${MIN_SETUP_RESOLUTION} and ${MAX_SETUP_RESOLUTION}`;
  const isWidthEmpty = widthInput.trim() === '';
  const isHeightEmpty = heightInput.trim() === '';

  const matchingOption = useMemo(
    () => findMatchingSetupOption(setupOptions, widthPx, heightPx, resolutionValue),
    [heightPx, resolutionValue, setupOptions, widthPx],
  );

  useEffect(() => {
    setSelectedOptionId(matchingOption?.id ?? null);
  }, [matchingOption]);

  const updateLockedRatio = useCallback((nextWidth: number | null, nextHeight: number | null) => {
    if (nextWidth === null || nextHeight === null || nextWidth <= 0 || nextHeight <= 0) return;
    lockedAspectRatioRef.current = nextWidth / nextHeight;
  }, []);

  const setWidthValue = useCallback(
    (nextValue: string) => {
      const sanitized = sanitizeArtworkNumericInput(nextValue);
      const nextWidth = parseArtworkNumericInput(sanitized);
      const prevWidth = parseArtworkNumericInput(widthInput);
      const prevHeight = parseArtworkNumericInput(heightInput);

      setWidthInput(sanitized);
      if (sanitized !== widthInput) setExactPx(null);

      if (!isAspectRatioLocked || nextWidth === null || nextWidth <= 0) return;

      const ratio =
        lockedAspectRatioRef.current ||
        (prevWidth && prevHeight && prevHeight > 0 ? prevWidth / prevHeight : null);
      if (!ratio || !Number.isFinite(ratio) || ratio <= 0) return;

      const nextHeight = nextWidth / ratio;
      setHeightInput(formatArtworkDisplayValue(nextHeight, unit));
    },
    [heightInput, isAspectRatioLocked, unit, widthInput],
  );

  const setHeightValue = useCallback(
    (nextValue: string) => {
      const sanitized = sanitizeArtworkNumericInput(nextValue);
      const nextHeight = parseArtworkNumericInput(sanitized);
      const prevWidth = parseArtworkNumericInput(widthInput);
      const prevHeight = parseArtworkNumericInput(heightInput);

      setHeightInput(sanitized);
      if (sanitized !== heightInput) setExactPx(null);

      if (!isAspectRatioLocked || nextHeight === null || nextHeight <= 0) return;

      const ratio =
        lockedAspectRatioRef.current ||
        (prevWidth && prevHeight && prevHeight > 0 ? prevWidth / prevHeight : null);
      if (!ratio || !Number.isFinite(ratio) || ratio <= 0) return;

      const nextWidth = nextHeight * ratio;
      setWidthInput(formatArtworkDisplayValue(nextWidth, unit));
    },
    [heightInput, isAspectRatioLocked, unit, widthInput],
  );

  const setResolutionValue = useCallback(
    (nextValue: string) => {
      const sanitized = sanitizeArtworkNumericInput(nextValue);
      setResolutionInput(sanitized);
      if (sanitized !== resolutionInput) setExactPx(null);
    },
    [resolutionInput],
  );

  const setUnitValue = useCallback(
    (nextUnit: ArtworkSetupUnit) => {
      if (unit === nextUnit) return;
      if (widthPx !== null && heightPx !== null && resolutionValue !== null) {
        const nextWidth = convertFromPixels(widthPx, nextUnit, resolutionValue);
        const nextHeight = convertFromPixels(heightPx, nextUnit, resolutionValue);
        if (nextWidth !== null) setWidthInput(formatArtworkDisplayValue(nextWidth, nextUnit));
        if (nextHeight !== null) setHeightInput(formatArtworkDisplayValue(nextHeight, nextUnit));
        setExactPx({ width: widthPx, height: heightPx });
      }
      setUnit(nextUnit);
    },
    [heightPx, resolutionValue, unit, widthPx],
  );

  const setAspectRatioLockedValue = useCallback(
    (nextLocked: boolean) => {
      setIsAspectRatioLocked(nextLocked);
      if (nextLocked) updateLockedRatio(widthValue, heightValue);
    },
    [heightValue, updateLockedRatio, widthValue],
  );

  const selectOption = useCallback(
    (optionId: string) => {
      const option = setupOptions.find((item) => item.id === optionId);
      if (!option) return;

      setSelectedOptionId(option.id);
      setUnit('px');
      setResolutionInput(String(option.resolution));
      setWidthInput(String(option.widthPx));
      setHeightInput(String(option.heightPx));
      setIsAspectRatioLocked(true);
      setExactPx({ width: option.widthPx, height: option.heightPx });
      lockedAspectRatioRef.current = option.widthPx / option.heightPx;
    },
    [setupOptions],
  );

  const reset = useCallback(
    (nextState: ResetArtworkSetupFormParams = {}) => {
      const nextOption =
        (nextState.optionId
          ? setupOptions.find((option) => option.id === nextState.optionId)
          : undefined) ??
        findMatchingSetupOption(
          setupOptions,
          nextState.widthPx ?? initialWidth,
          nextState.heightPx ?? initialHeight,
          nextState.resolution ?? initialResolution,
        ) ??
        defaultOption;

      const nextUnit = nextState.unit ?? 'px';
      const nextResolution = nextState.resolution ?? nextOption?.resolution ?? initialResolution;
      const nextWidthPx = nextState.widthPx ?? nextOption?.widthPx ?? initialWidth;
      const nextHeightPx = nextState.heightPx ?? nextOption?.heightPx ?? initialHeight;

      const nextWidthDisplay = convertFromPixels(nextWidthPx, nextUnit, nextResolution);
      const nextHeightDisplay = convertFromPixels(nextHeightPx, nextUnit, nextResolution);

      setSelectedOptionId(nextOption?.id ?? null);
      setUnit(nextUnit);
      setResolutionInput(String(nextResolution));
      setWidthInput(
        nextWidthDisplay === null ? '' : formatArtworkDisplayValue(nextWidthDisplay, nextUnit),
      );
      setHeightInput(
        nextHeightDisplay === null ? '' : formatArtworkDisplayValue(nextHeightDisplay, nextUnit),
      );
      setExactPx({ width: Math.round(nextWidthPx), height: Math.round(nextHeightPx) });
      const nextLocked = nextState.locked ?? false;
      setIsAspectRatioLocked(nextLocked);
      if (nextLocked && nextWidthPx > 0 && nextHeightPx > 0) {
        lockedAspectRatioRef.current = nextWidthPx / nextHeightPx;
      }
    },
    [defaultOption, initialHeight, initialResolution, initialWidth, setupOptions],
  );

  const canSubmit =
    !isWidthEmpty &&
    !isHeightEmpty &&
    widthPx !== null &&
    heightPx !== null &&
    widthPx > 0 &&
    heightPx > 0 &&
    !isDimensionOverLimit &&
    isResolutionInRange;

  return {
    selectedOptionId,
    widthInput,
    heightInput,
    resolutionInput,
    unit,
    isAspectRatioLocked,
    widthPx,
    heightPx,
    resolutionValue,
    dimensionError,
    resolutionError,
    canSubmit,
    selectOption,
    setWidthValue,
    setHeightValue,
    setResolutionValue,
    setUnitValue,
    setAspectRatioLockedValue,
    reset,
  };
}
