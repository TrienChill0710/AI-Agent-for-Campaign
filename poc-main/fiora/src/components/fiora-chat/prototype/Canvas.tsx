/* biome-ignore-all lint/performance/noImgElement: sample images on a mock canvas */
'use client';

import { WorkingLayer } from './WorkingLayer';
import { Sparkles } from 'lucide-react';
import { type CSSProperties, useLayoutEffect, useRef, useState } from 'react';
import { useFioraCanvas } from '../compose/canvasContext';
import styles from './Canvas.module.css';
import { ARTBOARD, type ProtoLayer, regionBox } from './doc';
import { useProto } from './store';

export type Trigger = 'extract' | 'setup' | 'rename';

const FONT_FAMILY: Record<string, string> = {
  Fraunces: 'Georgia, "Times New Roman", serif',
  Playfair: 'Georgia, "Times New Roman", serif',
};

function fontStyle(layer: ProtoLayer): CSSProperties {
  const font = layer.font ?? 'Inter';
  const family = Object.entries(FONT_FAMILY).find(([key]) => font.startsWith(key))?.[1];
  return {
    fontFamily: family ?? 'Inter, "Helvetica Neue", Arial, sans-serif',
    fontWeight: /Bold/.test(font)
      ? 700
      : /Semibold/.test(font)
        ? 600
        : /Medium/.test(font)
          ? 500
          : 400,
    // Fit one line to the box, unless it must match a reference.
    fontSize:
      layer.px ??
      Math.min(layer.h * 0.62, (layer.w / Math.max(4, (layer.text ?? '').length)) * 1.9),
    justifyContent: layer.align === 'center' ? 'center' : undefined,
  };
}

const box = (layer: Pick<ProtoLayer, 'x' | 'y' | 'w' | 'h'>): CSSProperties => ({
  left: layer.x,
  top: layer.y,
  width: layer.w,
  height: layer.h,
});

function LayerArt({ layer }: { layer: ProtoLayer }) {
  const { asset } = useFioraCanvas();
  switch (layer.kind) {
    case 'image':
      return (
        <img
          className={styles.image}
          src={layer.src && asset(layer.src)}
          alt=''
          draggable={false}
        />
      );
    case 'text':
      if (layer.draw)
        return (
          <svg
            key={layer.version ?? 0}
            className={styles.textSvg}
            width={layer.w}
            height={layer.h}
            overflow='visible'
            aria-label={layer.text}
          >
            <text
              x={layer.draw.x}
              y={layer.draw.baseline}
              textAnchor={layer.draw.anchor ?? 'start'}
              fontFamily={layer.draw.family}
              fontWeight={layer.draw.weight}
              fontSize={layer.draw.size}
              fill='#1f1b18'
            >
              {layer.text}
            </text>
          </svg>
        );
      return (
        <span key={layer.version ?? 0} className={styles.text} style={fontStyle(layer)}>
          {layer.text}
        </span>
      );
    case 'rect':
      return <span className={styles.rect} />;
    case 'frame':
      return <span className={styles.frame} />;
    case 'ellipse':
      return <span className={styles.ellipse} />;
    case 'group':
      return (
        <span className={styles.group}>
          <span>NEW</span>
          <span>HOT</span>
        </span>
      );
    case 'vector':
      return layer.id === 'vector-2' ? (
        <svg
          className={styles.svg}
          viewBox='0 0 620 50'
          preserveAspectRatio='none'
          aria-hidden='true'
        >
          <path
            d='M0 25 Q 38 0 77 25 T 155 25 T 232 25 T 310 25 T 387 25 T 465 25 T 542 25 T 620 25'
            fill='none'
            stroke='#c9605a'
            strokeWidth='8'
          />
        </svg>
      ) : (
        <svg className={styles.svg} viewBox='0 0 200 200' aria-hidden='true'>
          <path d='M70 20 L82 58 L120 70 L82 82 L70 120 L58 82 L20 70 L58 58 Z' fill='#f2b134' />
          <path
            d='M150 100 L158 124 L182 132 L158 140 L150 164 L142 140 L118 132 L142 124 Z'
            fill='#e86f5a'
          />
          <path
            d='M60 150 L65 165 L80 170 L65 175 L60 190 L55 175 L40 170 L55 165 Z'
            fill='#6a8fd8'
          />
        </svg>
      );
  }
}

/** Mock canvas: the sample layout, selection, and the agent's signals on it. */
export function Canvas({ onTrigger }: { onTrigger: (trigger: Trigger) => void }) {
  const layers = useProto((state) => state.layers);
  const selection = useProto((state) => state.selection);
  const fx = useProto((state) => state.fx);
  const setSelection = useProto((state) => state.setSelection);
  const setFx = useProto((state) => state.setFx);
  const stage = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.4);

  useLayoutEffect(() => {
    const element = stage.current;
    if (!element) return;
    const measure = () => {
      const { width, height } = element.getBoundingClientRect();
      setScale(Math.min((width - 96) / ARTBOARD.width, (height - 140) / ARTBOARD.height));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const byId = (id: string) => layers.find((item) => item.id === id);
  const selected = selection.map(byId).filter((item): item is ProtoLayer => !!item);
  // Fresh layers show their shimmer instead of the selection frame.
  const framed = selected.filter((item) => !fx.fresh[item.id]);
  const busy = fx.working.length > 0;
  const trigger: { kind: Trigger; label: string } | undefined = busy
    ? undefined
    : selected.length === 1 && selected[0].kind === 'image'
      ? { kind: 'extract', label: 'Extract text from this image' }
      : selected.length === 1 && selected[0].kind === 'text'
        ? { kind: 'setup', label: 'Setup text with AI' }
        : selected.length >= 2
          ? { kind: 'rename', label: `Rename with AI (${selected.length})` }
          : undefined;
  const bounds = selected.length
    ? {
        x: Math.min(...selected.map((item) => item.x)),
        y: Math.min(...selected.map((item) => item.y)),
      }
    : undefined;

  const regionImage = fx.regions && byId(fx.regions.layer);
  const unreadImage = fx.unread && byId(fx.unread.layer);

  return (
    <div
      ref={stage}
      className={styles.stage}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) setSelection([]);
      }}
    >
      <div
        className={styles.artboard}
        style={
          {
            width: ARTBOARD.width,
            height: ARTBOARD.height,
            transform: `scale(${scale})`,
            '--scale': scale,
          } as CSSProperties
        }
      >
        <p className={styles.title}>{ARTBOARD.name}</p>
        {layers.map((layer) => (
          <div
            key={layer.id}
            className={styles.layer}
            data-kind={layer.kind}
            data-locked={layer.locked || undefined}
            data-fresh={fx.fresh[layer.id] ? '' : undefined}
            style={box(layer)}
            onPointerDown={(event) => {
              if (layer.locked) return;
              event.stopPropagation();
              if (event.shiftKey || event.metaKey)
                setSelection(
                  selection.includes(layer.id)
                    ? selection.filter((id) => id !== layer.id)
                    : [...selection, layer.id],
                );
              else setSelection([layer.id]);
            }}
            onPointerEnter={() => setFx({ linked: layer.id })}
            onPointerLeave={() =>
              setFx((current) => (current.linked === layer.id ? { linked: null } : {}))
            }
          >
            <LayerArt layer={layer} />
          </div>
        ))}

        {/* Signals, drawn over the layers. */}
        {fx.linked && byId(fx.linked) && (
          <div className={styles.linked} style={box(byId(fx.linked) as ProtoLayer)} />
        )}
        {fx.dashed && byId(fx.dashed) && (
          <div className={styles.dashed} style={box(byId(fx.dashed) as ProtoLayer)} />
        )}
        {framed.map((layer) => (
          <div key={layer.id} className={styles.selected} style={box(layer)}>
            {framed.length === 1 &&
              ['nw', 'ne', 'sw', 'se'].map((corner) => (
                <i key={corner} className={styles.handle} data-corner={corner} />
              ))}
          </div>
        ))}
        {fx.working.map((id) => {
          const layer = byId(id);
          return layer ? <WorkingLayer key={id} style={box(layer)} /> : null;
        })}
        {regionImage &&
          fx.regions?.regions.map((region, index) => {
            const strong = fx.regions?.active === 'all' || fx.regions?.active === index;
            return (
              <div
                key={index}
                className={styles.region}
                data-strong={strong || undefined}
                style={box(regionBox(regionImage, region))}
              >
                <b>{index + 1}</b>
              </div>
            );
          })}
        {unreadImage && fx.unread && (
          <div className={styles.unread} style={box(regionBox(unreadImage, fx.unread.region))} />
        )}
        {Object.entries(fx.fresh).map(([id, ms]) => {
          const layer = byId(id);
          return layer ? (
            <div
              key={`${id}-${ms}`}
              className={styles.fresh}
              style={{ ...box(layer), '--fresh-ms': `${ms}ms` } as CSSProperties}
            />
          ) : null;
        })}
      </div>

      {trigger && bounds && (
        <div
          className={styles.toolbar}
          style={{
            left: `calc(50% + ${(bounds.x - ARTBOARD.width / 2) * scale}px)`,
            top: `calc(50% + ${(bounds.y - ARTBOARD.height / 2) * scale - 46}px)`,
          }}
        >
          <button type='button' className={styles.ai} onClick={() => onTrigger(trigger.kind)}>
            <Sparkles size={14} aria-hidden='true' />
            {trigger.label}
          </button>
        </div>
      )}
    </div>
  );
}
