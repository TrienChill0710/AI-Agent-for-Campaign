'use client';

import {
  ArrowUp,
  AtSign,
  ChevronDown,
  ImagePlus,
  MousePointer2,
  Plus,
  Square,
  Upload,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { Button, MenuTrigger } from 'react-aria-components';
import {
  type CanvasLayer,
  FIORA_MODELS,
  type FioraModel,
  IMAGE_INPUT_ACCEPT,
  layerChipLabel,
} from '../engine/attachments';
import type { SentAttachment } from '../engine/types';
import { fioraTween, useFioraMotion } from '../motion';
import styles from './Composer.module.css';
import { ContextChip } from './ContextChip';
import { FioraMenu, FioraMenuItem } from './FioraMenu';
import { HoverTip } from './HoverTip';
import { type ImageAttachment, useImageAttachments } from './useImageAttachments';
import { useElementHeight } from './useElementHeight';

const LINE_HEIGHT = 20;
const MIN_INPUT = 2 * LINE_HEIGHT;
const MAX_INPUT = 6 * LINE_HEIGHT;
/** Sidekick's composer resize: 300ms, quick start and a long soft finish. */
const RESIZE_MS = 300;
const RESIZE_EASE = 'cubic-bezier(0.2, 0.8, 0, 1)';

export interface ComposerProps {
  /** AI is answering: the send button becomes Stop. */
  running?: boolean;
  onSend?: (text: string, attachments: SentAttachment[]) => void;
  onStop?: () => void;
  /** Layers selected on the canvas, shown as one chip. */
  selectedLayers?: CanvasLayer[];
  onClearLayers?: () => void;
  /** All layers, for "Mention a layer" and @. */
  layers?: CanvasLayer[];
  onMentionLayer?: (layer: CanvasLayer) => void;
  onSelectFromCanvas?: () => void;
  model?: FioraModel;
  onModelChange?: (model: FioraModel) => void;
  /** Gallery helpers: start with text / images, or show the drop state. */
  initialText?: string;
  initialImages?: ImageAttachment[];
  forceDrop?: boolean;
  /** Controlled text, for hosts that fill the field themselves (suggestion chips). */
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  /** Read-only while the host waits on something else (e.g. a canvas pick). */
  disabled?: boolean;
  inputRef?: Ref<HTMLTextAreaElement>;
  /** Extra controls after the model picker, e.g. a context action chip. */
  tools?: ReactNode;
  /** Host handles "Upload image" itself instead of attaching in the composer. */
  onUpload?: () => void;
}

/**
 * Fiora/Composer. Grows with the text up to 6 lines (120px), then scrolls inside
 * with text fading out at an edge where more is hidden (as Sidekick does). Send is always there: disabled when empty, active with
 * content, Stop while the AI runs.
 */
export function Composer({
  running = false,
  onSend,
  onStop,
  selectedLayers = [],
  onClearLayers,
  layers = [],
  onMentionLayer,
  onSelectFromCanvas,
  model: modelProp,
  onModelChange,
  initialText = '',
  initialImages,
  forceDrop,
  value,
  onValueChange,
  placeholder = 'Work with Fiora',
  disabled = false,
  inputRef,
  tools,
  onUpload,
}: ComposerProps) {
  const { d, reduce } = useFioraMotion();
  const [localText, setLocalText] = useState(initialText);
  const text = value ?? localText;
  const setText = (next: string) => {
    if (value === undefined) setLocalText(next);
    onValueChange?.(next);
  };
  const [inputHeight, setInputHeight] = useState(MIN_INPUT);
  // Scrolling turns on only once the text is taller than the 6-line cap, so
  // no scrollbar flashes while the field eases to a new height.
  const [scrollable, setScrollable] = useState(false);
  const [edges, setEdges] = useState({ top: false, bottom: false });
  const [dragging, setDragging] = useState(false);
  const [mentionOpen, setMentionOpen] = useState(false);
  const [chipsAnimating, setChipsAnimating] = useState(false);
  const [localModel, setLocalModel] = useState<FioraModel>('Fiora Pro');
  const model = modelProp ?? localModel;

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const measureRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const inputAreaRef = useRef<HTMLDivElement>(null);
  const mentionAt = useRef<number | null>(null);
  const dragDepth = useRef(0);
  const [chipsRef, chipsHeight] = useElementHeight<HTMLDivElement>();

  const images = useImageAttachments(initialImages);
  const layerLabel = layerChipLabel(selectedLayers);
  const hasChips = Boolean(layerLabel) || images.images.length > 0;
  const hasContent = text.trim().length > 0 || images.ready.length > 0;
  const canSend = hasContent && !images.isUploading && !running && !disabled;

  // Auto-height: measure a hidden twin so the visible field can ease to its height.
  useEffect(() => {
    const twin = measureRef.current;
    if (!twin) return;
    twin.value = text;
    const next = Math.min(MAX_INPUT, Math.max(MIN_INPUT, twin.scrollHeight));
    setInputHeight(next);
    setScrollable(twin.scrollHeight > MAX_INPUT);
  }, [text]);

  // A soft edge shows only where text is really hidden past it, and only once
  // the field scrolls (past the 6-line cap). It is read a frame later, after
  // the browser has scrolled the caret into view, so typing at the end never
  // flashes the bottom edge.
  // Resize like Sidekick: the field takes its new height at once (text never
  // squeezes), while the area around it eases from the old height to the new
  // one and clips meanwhile, so it opens up to reveal the line. Everything
  // below follows that height, so the toolbar slides along.
  const shownHeight = useRef(inputHeight);
  useLayoutEffect(() => {
    const area = inputAreaRef.current;
    const from = shownHeight.current;
    shownHeight.current = inputHeight;
    if (!area || from === inputHeight || reduce) return;
    const running = area.getAnimations().find((anim) => anim.id === 'fiora-composer-height');
    const start = running ? area.getBoundingClientRect().height : from;
    running?.cancel();
    area.dataset.resizing = 'true';
    const anim = area.animate([{ height: `${start}px` }, { height: `${inputHeight}px` }], {
      id: 'fiora-composer-height',
      duration: RESIZE_MS,
      easing: RESIZE_EASE,
    });
    anim.onfinish = () => delete area.dataset.resizing;
  }, [inputHeight, reduce]);

  const updateEdges = () => {
    const el = textareaRef.current;
    if (!el) return;
    if (!scrollable) {
      setEdges({ top: false, bottom: false });
      return;
    }
    const overflow = el.scrollHeight - el.clientHeight;
    setEdges({ top: el.scrollTop > 1, bottom: overflow - el.scrollTop > 1 });
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-check edges when the text or height changes
  useEffect(() => {
    const frame = requestAnimationFrame(updateEdges);
    return () => cancelAnimationFrame(frame);
  }, [text, inputHeight, scrollable]);

  const send = () => {
    if (!canSend) return;
    const attachments: SentAttachment[] = [];
    if (layerLabel) {
      attachments.push({ id: `layers-${Date.now()}`, kind: 'layer', label: layerLabel });
    }
    for (const image of images.ready) {
      attachments.push({ id: image.id, kind: 'image', label: image.name, thumbUrl: image.url });
    }
    onSend?.(text.trim(), attachments);
    setText('');
    images.clear();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send();
    }
  };

  const onChange = (value: string, caret: number) => {
    const typedAt = value.length === text.length + 1 && value[caret - 1] === '@';
    const before = value[caret - 2];
    if (typedAt && layers.length > 0 && (caret === 1 || before === ' ' || before === '\n')) {
      mentionAt.current = caret - 1;
      setMentionOpen(true);
    }
    setText(value);
  };

  const pickMention = (layer: CanvasLayer) => {
    const at = mentionAt.current;
    if (at !== null && text[at] === '@') setText(text.slice(0, at) + text.slice(at + 1));
    mentionAt.current = null;
    setMentionOpen(false);
    onMentionLayer?.(layer);
    textareaRef.current?.focus();
  };

  const filesFrom = (list: FileList | null | undefined) => Array.from(list ?? []);

  const onPaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = filesFrom(event.clipboardData.files);
    if (files.length === 0) return;
    if (!event.clipboardData.getData('text')) event.preventDefault();
    images.add(files);
  };

  const hasFiles = (event: DragEvent) => Array.from(event.dataTransfer.types).includes('Files');

  const dragHandlers = {
    onDragEnter: (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepth.current += 1;
      setDragging(true);
    },
    onDragOver: (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
    },
    onDragLeave: (event: DragEvent) => {
      if (!hasFiles(event)) return;
      dragDepth.current = Math.max(0, dragDepth.current - 1);
      if (dragDepth.current === 0) setDragging(false);
    },
    onDrop: (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepth.current = 0;
      setDragging(false);
      images.add(filesFrom(event.dataTransfer.files));
    },
  };

  const showDrop = dragging || forceDrop;

  return (
    <div className={styles.root} {...dragHandlers}>
      <motion.div
        className={styles.chipsViewport}
        data-animating={chipsAnimating || !hasChips || undefined}
        onAnimationStart={() => setChipsAnimating(true)}
        onAnimationComplete={() => setChipsAnimating(false)}
        initial={false}
        animate={{ height: hasChips ? (chipsHeight ?? 'auto') : 0 }}
        transition={fioraTween(d('soft'))}
      >
        <div ref={chipsRef} className={styles.chips}>
          <AnimatePresence mode='popLayout' initial={false}>
            {layerLabel && (
              // Keyed by label: "Headline" → "2 layers selected" glides as a
              // swap instead of stretching one chip to a new width.
              <ChipMotion key={`layers-${layerLabel}`}>
                <ContextChip kind='layer' label={layerLabel} onRemove={onClearLayers} />
              </ChipMotion>
            )}
            {images.images.map((image) => (
              <ChipMotion key={image.id}>
                <ContextChip
                  kind='image'
                  label={image.name}
                  thumbUrl={image.url}
                  state={image.status === 'ready' ? 'default' : image.status}
                  errorReason={image.error}
                  onRemove={() => images.remove(image.id)}
                />
              </ChipMotion>
            ))}
          </AnimatePresence>
        </div>
      </motion.div>

      <div ref={inputAreaRef} className={styles.inputArea}>
        <textarea
          ref={(node) => {
            textareaRef.current = node;
            if (typeof inputRef === 'function') inputRef(node);
            else if (inputRef) inputRef.current = node;
          }}
          className={styles.input}
          data-scrollable={scrollable || undefined}
          data-no-scroll-thumb
          data-fade-top={edges.top || undefined}
          data-fade-bottom={edges.bottom || undefined}
          style={{ height: inputHeight }}
          value={text}
          placeholder={placeholder}
          readOnly={disabled}
          aria-label='Message Fiora'
          rows={1}
          onChange={(event) => onChange(event.target.value, event.target.selectionStart)}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          onScroll={updateEdges}
        />
        <textarea
          ref={measureRef}
          className={`${styles.input} ${styles.measure}`}
          aria-hidden='true'
          tabIndex={-1}
          rows={1}
          readOnly
        />
      </div>

      <div className={styles.toolbar}>
        <MenuTrigger>
          <Button className={styles.modelButton} aria-label={`Model: ${model}. Change`}>
            <span>{model}</span>
            <ChevronDown size={12} aria-hidden='true' />
          </Button>
          <FioraMenu
            aria-label='Choose model'
            selectionMode='single'
            selectedKeys={[model]}
            onAction={(key) => {
              const next = FIORA_MODELS.find((item) => item === key);
              if (!next) return;
              setLocalModel(next);
              onModelChange?.(next);
            }}
          >
            {FIORA_MODELS.map((item) => (
              <FioraMenuItem key={item} id={item}>
                {item}
              </FioraMenuItem>
            ))}
          </FioraMenu>
        </MenuTrigger>

        {tools}

        <span className={styles.spacer} />

        <HoverTip content='Up to 10 images' disabled={!images.isFull}>
          <MenuTrigger>
            <Button className={styles.iconButton} aria-label='Add' isDisabled={images.isFull}>
              <Plus size={20} aria-hidden='true' />
            </Button>
            <FioraMenu
              aria-label='Add to message'
              placement='top end'
              width={198}
              onAction={(key) => {
                if (key === 'upload') (onUpload ?? (() => fileRef.current?.click()))();
                if (key === 'canvas') onSelectFromCanvas?.();
                if (key === 'mention') {
                  mentionAt.current = null;
                  setMentionOpen(true);
                }
              }}
            >
              <FioraMenuItem id='upload' icon={<ImagePlus size={16} />}>
                Upload image
              </FioraMenuItem>
              <FioraMenuItem id='canvas' icon={<MousePointer2 size={16} />}>
                Select from canvas
              </FioraMenuItem>
              <FioraMenuItem
                id='mention'
                icon={<AtSign size={16} />}
                isDisabled={layers.length === 0}
              >
                Mention a layer
              </FioraMenuItem>
            </FioraMenu>
          </MenuTrigger>
        </HoverTip>

        <Button
          className={styles.send}
          data-state={running ? 'stop' : canSend ? 'active' : 'idle'}
          aria-label={running ? 'Stop' : 'Send'}
          isDisabled={!running && !canSend}
          onPress={running ? onStop : send}
        >
          <span className={styles.sendIcons}>
            <ArrowUp
              size={16}
              className={styles.sendIcon}
              data-visible={!running || undefined}
              aria-hidden='true'
            />
            <Square
              size={12}
              fill='currentColor'
              className={styles.sendIcon}
              data-visible={running || undefined}
              aria-hidden='true'
            />
          </span>
        </Button>
      </div>

      <FioraMenu
        aria-label='Mention a layer'
        triggerRef={inputAreaRef}
        isOpen={mentionOpen}
        onOpenChange={setMentionOpen}
        placement='top start'
        width={200}
        autoFocus='first'
        onAction={(key) => {
          const layer = layers.find((item) => item.id === key);
          if (layer) pickMention(layer);
        }}
      >
        {layers.map((layer) => (
          <FioraMenuItem key={layer.id} id={layer.id}>
            {layer.name}
          </FioraMenuItem>
        ))}
      </FioraMenu>

      <input
        ref={fileRef}
        type='file'
        accept={IMAGE_INPUT_ACCEPT}
        multiple
        hidden
        onChange={(event) => {
          images.add(filesFrom(event.target.files));
          event.target.value = '';
        }}
      />

      <div className={styles.dropZone} data-visible={showDrop || undefined} aria-hidden={!showDrop}>
        <Upload size={20} aria-hidden='true' />
        <span className={styles.dropTitle}>Drop images to attach</span>
        <span className={styles.dropHint}>PNG, JPG or WEBP · up to 10 MB</span>
      </div>
    </div>
  );
}

/** Chip in: fade + scale 0.96 → 1. Out: fade; the rest glide back into place. */
function ChipMotion({ children, ref }: { children: ReactNode; ref?: Ref<HTMLSpanElement> }) {
  const { d, reduce } = useFioraMotion();
  return (
    <motion.span
      ref={ref}
      // Position only: chips glide to new places without being scaled.
      layout='position'
      className={styles.chipSlot}
      initial={{ opacity: 0, scale: reduce ? 1 : 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{
        ...fioraTween(d('base')),
        layout: fioraTween(d('soft')),
      }}
    >
      {children}
    </motion.span>
  );
}
