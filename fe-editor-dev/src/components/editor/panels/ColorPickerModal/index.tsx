'use client';

import { ChevronLeft, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import SegmentedTab from '@/components/system/SegmentedTab/SegmentedTab';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useRecentColors } from '@/hooks/editor/useRecentColors';
import { hexToRgba, rgbaToHex } from '@/lib/editor/color';
import type { GradientStop } from '@makeit-pod/core/shared/color/gradientStop';
import { ColorField } from './ColorField';
import { ColorArea } from './ColorArea';
import { RecentColors } from './RecentColors';

export type GradientStopData = GradientStop;

interface ColorPickerModalProps {
  color: string;
  opacity: number;
  gradientStart?: GradientStopData;
  gradientEnd?: GradientStopData;
  initialMode?: 'solid' | 'gradient';
  onColorChange: (color: string) => void;
  onOpacityChange: (opacity: number) => void;
  onGradientChange?: (gradient: { start: GradientStopData; end: GradientStopData }) => void;
  onModeChange?: (mode: 'solid' | 'gradient') => void;
  onClose: () => void;
  anchorRef?: React.RefObject<HTMLElement | null>;
  showBackdrop?: boolean;
  closeOnBackdropClick?: boolean;
  positionMode?: 'default-right' | 'anchor-right' | 'anchor-left';

  embedded?: boolean;
  headerTitle?: React.ReactNode;
  topContent?: React.ReactNode;
  onBack?: () => void;
  solidOnly?: boolean;
  hideModeTabs?: boolean;
  embeddedClassName?: string;
  recentColors?: string[];
  hexInvalidMessage?: string;
  onHexValidityChange?: (field: 'solid' | 'start' | 'end', isValid: boolean) => void;
  strictHex?: boolean;
}

export const ColorPickerModal: React.FC<ColorPickerModalProps> = ({
  color,
  opacity,
  gradientStart: initGradientStart,
  gradientEnd: initGradientEnd,
  initialMode = 'solid',
  onColorChange,
  onOpacityChange,
  onGradientChange,
  onModeChange,
  onClose,
  anchorRef,
  showBackdrop = true,
  closeOnBackdropClick = true,
  positionMode = 'default-right',
  embedded = false,
  headerTitle,
  topContent,
  onBack,
  solidOnly = false,
  hideModeTabs = false,
  embeddedClassName,
  recentColors,
  hexInvalidMessage,
  onHexValidityChange,
  strictHex,
}) => {
  const [activeTab, setActiveTab] = useState<'solid' | 'gradient'>(initialMode);
  const [rgba, setRgba] = useState(() => hexToRgba(color, opacity));
  const modalRef = useRef<HTMLDivElement>(null);
  const { colors: storedRecentColors, addColor } = useRecentColors();
  const shownRecentColors = recentColors ?? storedRecentColors;
  const [gradientStart, setGradientStart] = useState<GradientStop>(
    initGradientStart ?? { color: '#FFFFFF', opacity: 100 },
  );
  const [gradientEnd, setGradientEnd] = useState<GradientStop>(
    initGradientEnd ?? { color: '#999999', opacity: 100 },
  );
  const [activeGradientStop, setActiveGradientStop] = useState<'start' | 'end' | null>(
    initialMode === 'gradient' ? 'start' : null,
  );
  const [gradientRgba, setGradientRgba] = useState(() =>
    initialMode === 'gradient'
      ? hexToRgba(
          (initGradientStart ?? { color: '#FFFFFF', opacity: 100 }).color,
          (initGradientStart ?? { color: '#FFFFFF', opacity: 100 }).opacity,
        )
      : hexToRgba('#FFFFFF', 100),
  );
  const [isDraggingColorArea, setIsDraggingColorArea] = useState(false);
  const throttleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSolidColorRef = useRef<{
    color: string;
    opacity: number;
  } | null>(null);
  const pendingGradientColorRef = useRef<{ color: string } | null>(null);
  const pendingGradientChangeRef = useRef<{
    start: GradientStopData;
    end: GradientStopData;
  } | null>(null);
  const gradientThrottleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [position, setPosition] = useState<{
    top: number;
    left: number;
  } | null>(null);

  useEffect(() => {
    if (
      (positionMode !== 'anchor-right' && positionMode !== 'anchor-left') ||
      !anchorRef?.current
    ) {
      setPosition(null);
      return;
    }

    const updatePosition = () => {
      if (!anchorRef.current) return;
      const rect = anchorRef.current.getBoundingClientRect();
      if (positionMode === 'anchor-right') {
        setPosition({ top: rect.top, left: rect.right + 4 });
      } else {
        const panel = anchorRef.current.closest('[data-panel]');
        const panelRect = panel ? panel.getBoundingClientRect() : rect;
        setPosition({ top: -1, left: panelRect.left - 240 - 8 });
      }
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [anchorRef, positionMode]);

  useEffect(() => {
    setRgba(hexToRgba(color, opacity));
  }, [color, opacity]);

  // Fix bug overflow viewport when switch Solid/Gradient tabs in embedded.
  useEffect(() => {
    if (!embedded || typeof ResizeObserver === 'undefined') return;
    const el = modalRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      window.dispatchEvent(new Event('resize'));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [embedded]);

  const flushPendingSolidColor = useCallback(() => {
    const pending = pendingSolidColorRef.current;
    if (pending) {
      if (pending.color !== color) onColorChange(pending.color);
      if (pending.opacity !== opacity) onOpacityChange(pending.opacity);
      pendingSolidColorRef.current = null;
    }
    if (throttleTimerRef.current) {
      clearTimeout(throttleTimerRef.current);
      throttleTimerRef.current = null;
    }
  }, [onColorChange, onOpacityChange, color, opacity]);

  const flushPendingGradientChange = useCallback(() => {
    if (pendingGradientChangeRef.current) {
      onGradientChange?.(pendingGradientChangeRef.current);
      pendingGradientChangeRef.current = null;
    }
    if (gradientThrottleTimerRef.current) {
      clearTimeout(gradientThrottleTimerRef.current);
      gradientThrottleTimerRef.current = null;
    }
  }, [onGradientChange]);

  const handleRgbaChange = useCallback(
    (newColor: { r: number; g: number; b: number; a: number }) => {
      setRgba(newColor);

      pendingSolidColorRef.current = {
        color: rgbaToHex(newColor.r, newColor.g, newColor.b),
        opacity: Math.round(newColor.a * 100),
      };

      if (throttleTimerRef.current) return;

      throttleTimerRef.current = setTimeout(() => {
        flushPendingSolidColor();
      }, 80);
    },
    [flushPendingSolidColor],
  );

  useEffect(() => {
    if (!isDraggingColorArea) return;

    const handlePointerUp = () => {
      // Ghi màu solid cuối cùng của cú kéo (chỉ khi nhấc tay, không nhiễu).
      if (pendingSolidColorRef.current) {
        addColor(pendingSolidColorRef.current.color);
      }
      // Ghi màu gradient cuối cùng của cú kéo (chỉ khi nhấc tay, không nhiễu).
      if (pendingGradientColorRef.current) {
        addColor(pendingGradientColorRef.current.color);
        pendingGradientColorRef.current = null;
      }
      // Đẩy nốt gradient change cuối cùng lên store (throttle còn pending).
      flushPendingGradientChange();
      flushPendingSolidColor();
      setIsDraggingColorArea(false);
    };

    window.addEventListener('mouseup', handlePointerUp);
    window.addEventListener('touchend', handlePointerUp);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('mouseup', handlePointerUp);
      window.removeEventListener('touchend', handlePointerUp);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isDraggingColorArea, flushPendingSolidColor, flushPendingGradientChange, addColor]);

  useEffect(() => {
    return () => {
      if (throttleTimerRef.current) clearTimeout(throttleTimerRef.current);
      if (gradientThrottleTimerRef.current) clearTimeout(gradientThrottleTimerRef.current);
    };
  }, []);

  const validityReporter = useCallback(
    (field: 'solid' | 'start' | 'end') =>
      onHexValidityChange ? (isValid: boolean) => onHexValidityChange(field, isValid) : undefined,
    [onHexValidityChange],
  );

  const handleHexChange = useCallback(
    (hex: string) => {
      onColorChange(hex);
      setRgba(hexToRgba(hex, opacity));
      // Ghi ngay vào lịch sử khi user commit hex — không phụ thuộc strip đã có màu.
      addColor(hex);
    },
    [onColorChange, opacity, addColor],
  );

  const handleGradientRgbaChange = useCallback(
    (newColor: { r: number; g: number; b: number; a: number }) => {
      setGradientRgba(newColor);
      const hex = rgbaToHex(newColor.r, newColor.g, newColor.b);
      const opa = Math.round(newColor.a * 100);
      // Cập nhật preview local realtime, nhưng emit ra ngoài throttle 80ms
      // (giống solid) để không re-render canvas 60-120 lần/giây khi kéo.
      pendingGradientColorRef.current = { color: hex };

      if (activeGradientStop === 'start') {
        const next = { color: hex, opacity: opa };
        setGradientStart(next);
        pendingGradientChangeRef.current = { start: next, end: gradientEnd };
      } else if (activeGradientStop === 'end') {
        const next = { color: hex, opacity: opa };
        setGradientEnd(next);
        pendingGradientChangeRef.current = { start: gradientStart, end: next };
      }

      if (gradientThrottleTimerRef.current) return;
      gradientThrottleTimerRef.current = setTimeout(flushPendingGradientChange, 80);
    },
    [activeGradientStop, gradientStart, gradientEnd, flushPendingGradientChange],
  );

  const handleGradientStopClick = (stop: 'start' | 'end') => {
    setActiveGradientStop(stop);
    const data = stop === 'start' ? gradientStart : gradientEnd;
    setGradientRgba(hexToRgba(data.color, data.opacity));
  };

  const handleRecentClick = (recentHex: string) => {
    if (activeTab === 'solid') {
      onColorChange(recentHex);
      setRgba(hexToRgba(recentHex, opacity));
    } else if (activeGradientStop) {
      if (activeGradientStop === 'start') {
        const next = { ...gradientStart, color: recentHex };
        setGradientStart(next);
        setGradientRgba(hexToRgba(recentHex, gradientStart.opacity));
        onGradientChange?.({ start: next, end: gradientEnd });
      } else {
        const next = { ...gradientEnd, color: recentHex };
        setGradientEnd(next);
        setGradientRgba(hexToRgba(recentHex, gradientEnd.opacity));
        onGradientChange?.({ start: gradientStart, end: next });
      }
    }
    addColor(recentHex);
  };

  const handleClose = () => {
    // Màu đã được ghi tại các điểm commit (hex/click/pointerup) — chỉ cần
    // ghi thêm màu solid hiện tại nếu user đóng mà chưa commit qua các điểm đó.
    if (activeTab === 'solid') {
      addColor(color);
    }
    onClose();
  };

  const handleTabChange = (key: string) => {
    const mode = key as 'solid' | 'gradient';
    setActiveTab(mode);
    if (mode === 'gradient') {
      setActiveGradientStop('start');
      setGradientRgba(hexToRgba(gradientStart.color, gradientStart.opacity));
      onGradientChange?.({ start: gradientStart, end: gradientEnd });
    }
    onModeChange?.(mode);
  };

  const renderSolidTab = () => (
    <>
      <ColorField
        hex={color}
        opacity={opacity}
        onHexChange={handleHexChange}
        onOpacityChange={onOpacityChange}
        invalidMessage={hexInvalidMessage}
        onValidityChange={validityReporter('solid')}
        strictHex={strictHex}
      />
      <ColorArea
        rgba={rgba}
        onChange={handleRgbaChange}
        onStartDrag={() => setIsDraggingColorArea(true)}
        onColorChange={(hex) => {
          onColorChange(hex);
          setRgba(hexToRgba(hex, opacity));
          addColor(hex);
        }}
      />
      <RecentColors colors={shownRecentColors} onSelect={handleRecentClick} />
    </>
  );

  const renderGradientTab = () => (
    <>
      <div
        className='w-full h-5 rounded-full'
        style={{
          background: `linear-gradient(to right, ${gradientStart.color}, ${gradientEnd.color})`,
        }}
      />

      <div className='flex flex-col gap-2'>
        <ColorField
          hex={gradientStart.color}
          opacity={gradientStart.opacity}
          onHexChange={(hex) => {
            const next = { ...gradientStart, color: hex };
            setGradientStart(next);
            onGradientChange?.({ start: next, end: gradientEnd });
            addColor(hex);
          }}
          onOpacityChange={(opa) => {
            const next = { ...gradientStart, opacity: opa };
            setGradientStart(next);
            onGradientChange?.({ start: next, end: gradientEnd });
          }}
          onClick={() => handleGradientStopClick('start')}
          isActive={activeGradientStop === 'start'}
          invalidMessage={hexInvalidMessage}
          onValidityChange={validityReporter('start')}
          strictHex={strictHex}
        />
        <ColorField
          hex={gradientEnd.color}
          opacity={gradientEnd.opacity}
          onHexChange={(hex) => {
            const next = { ...gradientEnd, color: hex };
            setGradientEnd(next);
            onGradientChange?.({ start: gradientStart, end: next });
            addColor(hex);
          }}
          onOpacityChange={(opa) => {
            const next = { ...gradientEnd, opacity: opa };
            setGradientEnd(next);
            onGradientChange?.({ start: gradientStart, end: next });
          }}
          onClick={() => handleGradientStopClick('end')}
          isActive={activeGradientStop === 'end'}
          invalidMessage={hexInvalidMessage}
          onValidityChange={validityReporter('end')}
          strictHex={strictHex}
        />
      </div>

      {activeGradientStop && (
        <>
          <ColorArea
            rgba={gradientRgba}
            onChange={handleGradientRgbaChange}
            onStartDrag={() => setIsDraggingColorArea(true)}
            onColorChange={(hex) => {
              const opa =
                activeGradientStop === 'start' ? gradientStart.opacity : gradientEnd.opacity;
              if (activeGradientStop === 'start') {
                const next = { color: hex, opacity: opa };
                setGradientStart(next);
                onGradientChange?.({ start: next, end: gradientEnd });
              } else {
                const next = { color: hex, opacity: opa };
                setGradientEnd(next);
                onGradientChange?.({ start: gradientStart, end: next });
              }
              setGradientRgba(hexToRgba(hex, opa));
              // Click chọn màu (không kéo) — ghi ngay.
              addColor(hex);
            }}
          />
          <RecentColors colors={shownRecentColors} onSelect={handleRecentClick} />
        </>
      )}
    </>
  );

  const header =
    headerTitle || onBack ? (
      <div className='flex items-center gap-1 mb-1'>
        {onBack ? (
          <button
            type='button'
            aria-label='Back'
            onClick={onBack}
            className='flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded text-(--content-neutral-medium) transition-colors hover:bg-(--background-neutral-light)'
          >
            <ChevronLeft size={12} />
          </button>
        ) : null}
        <div className='t12-semibold flex-1 truncate text-(--content-neutral-strong)'>
          {headerTitle}
        </div>
        <button
          type='button'
          aria-label='Close'
          onClick={handleClose}
          className='flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded text-(--content-neutral-medium) transition-colors hover:bg-(--background-neutral-light)'
        >
          <X size={12} />
        </button>
      </div>
    ) : null;

  const body = (
    <>
      {header}
      {!solidOnly && !hideModeTabs && (
        <SegmentedTab
          items={[
            { id: 'solid', label: 'Solid' },
            { id: 'gradient', label: 'Gradient' },
          ]}
          size='small'
          fullWidth
          selectedKey={activeTab}
          onSelectionChange={handleTabChange}
        />
      )}
      {topContent}
      {activeTab === 'solid' || solidOnly ? renderSolidTab() : renderGradientTab()}
    </>
  );

  if (embedded) {
    return (
      <div
        ref={modalRef}
        data-color-picker-modal
        className={embeddedClassName ?? 'flex w-60 flex-col gap-4 overflow-y-auto py-5 px-4'}
        style={{ maxHeight: 'calc(100vh - 32px)' }}
      >
        {body}
      </div>
    );
  }

  return (
    <>
      {createPortal(
        <>
          {showBackdrop ? (
            <div
              className='fixed inset-0 z-60'
              onClick={closeOnBackdropClick ? handleClose : undefined}
            />
          ) : null}
          <div
            ref={modalRef}
            data-color-picker-modal
            className='fixed z-61 w-60 bg-(--background-common-surface) border border-(--border-neutral-light) rounded-2xl shadow-lg p-3 flex flex-col gap-4 overflow-y-auto'
            style={{
              maxHeight: '90vh',
              top: position?.top === -1 ? undefined : (position?.top ?? 74),
              bottom: position?.top === -1 ? 16 : undefined,
              left: position?.left,
              right: position ? undefined : 288,
            }}
          >
            {body}
          </div>
        </>,
        document.body,
      )}
    </>
  );
};
