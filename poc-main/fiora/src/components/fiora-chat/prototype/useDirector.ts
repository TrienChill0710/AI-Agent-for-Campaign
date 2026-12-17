'use client';

import { useCallback, useEffect, useRef } from 'react';
import type { CanvasPreview } from '../compose/canvasContext';
import { presetName } from '../compose/naming';
import type { Scenario } from '../compose/scenarios';
import { POSTER_TEXT, type TextSpec } from '../compose/scenariosTools';
import type { ComposedTurn } from '../compose/useScenarioPlayer';
import { REFERENCE_WIDTH, type TextDraw } from '../compose/scenariosTools';
import { findByName, type ProtoLayer, panelRows, regionBox } from './doc';
import { FRESH_LONG_MS, FRESH_MS, useProto } from './store';

const WORKING = new Set(['thinking', 'lead', 'reasoning']);
const ENTER_STAGGER = 120;
const FLASH_STAGGER = 80;

/** What a turn works on, taken when the user sent it (later selection changes don't move it). */
interface Snapshot {
  scenario: Scenario;
  targets: string[];
  source?: string;
  textbox?: string;
  /** Flow B (Lead + statuses): only then does the canvas show work in progress. */
  working: boolean;
}

/** Last thing each kind of form showed, kept after the form closes for the result. */
interface LastPreviews {
  source?: string;
  picked?: number | 'all';
  blocks?: TextSpec[];
  scope?: 'selection' | 'layout';
  names?: { oldName: string; newName: string }[];
}

/** Retry on locked layers: unlocked since → rename them; still locked → say so again. */
export function resolveNext(_scenario: Scenario, actionId: string) {
  if (actionId !== 'retry-locked') return undefined;
  const { layers } = useProto.getState();
  const locked = ['vector-2', 'group-7'].some(
    (id) => layers.find((item) => item.id === id)?.locked,
  );
  return locked ? 'rename-still-locked' : 'rename-unlocked';
}

const panelOrder = (layers: ProtoLayer[], ids: string[]) =>
  panelRows(layers).filter((item) => ids.includes(item.id));

/**
 * Keeps the canvas and Layer panel in step with the chat: each status gets
 * its signal, results land with the answer, Stop and errors change nothing.
 */
/** The reference's text line, moved from image units into the new layer's box. */
function drawIn(image: ProtoLayer, box: { x: number; y: number }, draw: TextDraw) {
  const scale = image.w / REFERENCE_WIDTH;
  return {
    ...draw,
    size: draw.size * scale,
    x: image.x + draw.x * scale - box.x,
    baseline: image.y + draw.baseline * scale - box.y,
  };
}

export function useDirector(turns: ComposedTurn[]) {
  const snapshots = useRef(new Map<string, Snapshot>());
  const applied = useRef(new Set<string>());
  const last = useRef<LastPreviews>({});
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);
  const later = (ms: number, run: () => void) => timers.current.push(window.setTimeout(run, ms));

  const turn = turns.findLast((item) => item.role === 'assistant');
  const key = turn?.role === 'assistant' ? `${turn.id}-${turn.run}` : undefined;
  const phase = turn?.role === 'assistant' ? turn.view.phase : undefined;
  const status = turn?.role === 'assistant' ? turn.view.status : undefined;

  // The selection snapshot: taken the first time a turn shows up.
  if (turn?.role === 'assistant' && key && !snapshots.current.has(key)) {
    const { selection, layers } = useProto.getState();
    const canvas = turn.scenario.canvas;
    const all = panelRows(layers).map((item) => item.id);
    const targets =
      turn.scenario.id === 'rename-scoped' && last.current.scope === 'layout' ? all : selection;
    const picked = last.current.source && findByName(layers, last.current.source)?.id;
    snapshots.current.set(key, {
      scenario: turn.scenario,
      targets,
      source: canvas?.source ? (picked ?? canvas.source) : undefined,
      textbox: targets.find((id) => layers.find((item) => item.id === id)?.kind === 'text'),
      working: turn.scenario.events.some(({ event }) => event.type === 'lead'),
    });
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs on the turn's clock only.
  useEffect(() => {
    const snap = key ? snapshots.current.get(key) : undefined;
    const canvas = snap?.scenario.canvas;
    if (!key || !snap || !canvas) return;
    const store = useProto.getState();
    const rename = canvas.tool === 'rename';
    const renamable = snap.targets.filter(
      (id) => !store.layers.find((item) => item.id === id)?.locked,
    );

    if (phase && WORKING.has(phase) && snap.working) {
      if (rename && !store.panelOpen && phase === 'thinking') store.setPanel(true, 'layers');
      if (rename && phase === 'thinking' && snap.targets[0]) store.scroll(snap.targets[0]);
      const steps = rename
        ? ['Reading layer content…', 'Applying your naming style…', 'Renaming layers…']
        : [];
      const reached = status ? steps.indexOf(status) : -1;
      store.setFx({
        working: rename
          ? snap.targets
          : [snap.source, snap.textbox].filter((id): id is string => !!id),
        scanning: status === 'Reading text content…' ? (snap.source ?? null) : null,
        skeletonRows:
          status === 'Placing text from reference…' && canvas.result?.type === 'addText'
            ? resultBlocks(canvas.result.blocks).length
            : 0,
        rowShimmer: rename && reached >= 0 ? snap.targets : [],
        nameSkeleton: rename && reached >= 2 ? renamable : [],
      });
      // Closed the panel mid-rename: the Layers tab keeps a dot until it's done.
      if (rename && !useProto.getState().panelOpen) useProto.setState({ panelDot: true });
      return;
    }
    if (phase === 'stopped' || phase === 'error') {
      store.clearWork();
      useProto.setState({ panelDot: false });
      return;
    }
    if (phase !== 'done' || applied.current.has(key)) return;
    applied.current.add(key);
    store.clearWork();
    useProto.setState({ panelDot: false });
    const result = canvas.result;
    if (!result || result.type === 'none') return;

    if (result.type === 'addText') {
      const image = store.layers.find((item) => item.id === snap.source);
      if (!image) return;
      const blocks = resultBlocks(result.blocks);
      const ids = blocks.map((_, index) => `text-${Date.now().toString(36)}-${index}`);
      blocks.forEach((block, index) => {
        later(index * ENTER_STAGGER, () => {
          const box = regionBox(image, block.region);
          const ms = index === result.longer ? FRESH_LONG_MS : FRESH_MS;
          useProto.getState().addLayer({
            id: ids[index],
            name: block.text,
            original: block.text,
            kind: 'text',
            ...box,
            text: block.text,
            font: block.font,
            size: block.size,
            // Drawn at the reference's size, so it sits on the text it recreates.
            px: box.h / 1.15,
            align: block.align,
            draw: block.draw && drawIn(image, box, block.draw),
          });
          useProto.getState().setFx((fx) => ({
            fresh: { ...fx.fresh, [ids[index]]: ms },
            pulse: [...fx.pulse, ids[index]],
          }));
          later(ms, () =>
            useProto.getState().setFx((fx) => {
              const { [ids[index]]: _, ...fresh } = fx.fresh;
              return { fresh, pulse: fx.pulse.filter((id) => id !== ids[index]) };
            }),
          );
        });
      });
      // After the shimmer the new layers are the selection.
      later((blocks.length - 1) * ENTER_STAGGER + FRESH_MS, () =>
        useProto.getState().setSelection(ids),
      );
      if (result.unread) {
        const unread = { layer: image.id, region: result.unread };
        store.setFx({ unread });
        later(2000, () => useProto.getState().setFx({ unread: null }));
      }
      return;
    }

    if (result.type === 'updateText') {
      const id = snap.textbox ?? 'headline';
      const picked = last.current.picked;
      const spec =
        result.text === 'picked'
          ? POSTER_TEXT[typeof picked === 'number' ? picked : 0]
          : result.text;
      const layer = store.layers.find((item) => item.id === id);
      store.update(id, {
        text: spec.text,
        font: spec.font,
        size: spec.size,
        version: (layer?.version ?? 0) + 1,
      });
      store.setFx((fx) => ({ fresh: { ...fx.fresh, [id]: FRESH_MS } }));
      later(FRESH_MS, () =>
        useProto.getState().setFx((fx) => {
          const { [id]: _, ...fresh } = fx.fresh;
          return { fresh };
        }),
      );
      return;
    }

    // Rename: new names land row by row; locked rows shake.
    const names = new Map<string, string>();
    if (result.names === 'ghost') {
      for (const { oldName, newName } of last.current.names ?? []) {
        const layer = findByName(store.layers, oldName);
        if (layer && newName.trim() && !layer.locked) names.set(layer.id, newName.trim());
      }
    } else {
      for (const layer of panelOrder(store.layers, renamable))
        names.set(layer.id, presetName(layer.original, result.names));
    }
    store.setFx({ ghosts: {}, glow: [] });
    panelOrder(store.layers, [...names.keys()]).forEach((layer, index) => {
      later(index * FLASH_STAGGER, () => {
        const name = names.get(layer.id);
        if (!name) return;
        useProto.getState().update(layer.id, { name });
        useProto.getState().setFx((fx) => ({ pulse: [...fx.pulse, layer.id] }));
        later(600, () =>
          useProto.getState().setFx((fx) => ({ pulse: fx.pulse.filter((id) => id !== layer.id) })),
        );
      });
    });
    const blocked = snap.targets.filter((id) => !renamable.includes(id));
    if (blocked.length) {
      store.setFx({ blocked });
      later(700, () => useProto.getState().setFx({ blocked: [] }));
    }
  }, [key, phase, status]);

  /** A form in the chat shows something: mirror it on the canvas. */
  const preview = useCallback((value: CanvasPreview | null) => {
    const store = useProto.getState();
    if (!value) {
      store.setFx({ regions: null, dashed: null, ghosts: {}, glow: [], selectionMode: false });
      return;
    }
    switch (value.kind) {
      case 'source':
        last.current.source = value.picked;
        store.setFx({
          dashed: value.hovered ? (findByName(store.layers, value.hovered)?.id ?? null) : null,
        });
        return;
      case 'regions':
        last.current.picked = value.picked;
        store.setFx({ regions: { layer: 'poster', regions: value.regions, active: value.active } });
        return;
      case 'textBlocks':
        last.current.blocks = value.blocks
          .filter((block) => block.selected)
          .map(({ text, font, size, region }) => ({ text, font, size, region }));
        store.setFx({
          regions: {
            layer: 'poster',
            regions: value.blocks.map((block) => block.region),
            active: value.active ?? 'all',
          },
        });
        return;
      case 'scope':
        last.current.scope = value.scope;
        store.setFx({
          selectionMode: true,
          glow: value.hoverAll ? store.layers.map((item) => item.id) : [],
        });
        return;
      case 'names': {
        last.current.names = value.names;
        const ghosts: Record<string, { name: string; duplicate?: boolean; loading?: boolean }> = {};
        const glow: string[] = [];
        for (const item of value.names) {
          const layer = findByName(store.layers, item.oldName);
          if (!layer) continue;
          glow.push(layer.id);
          if (item.newName || value.loading)
            ghosts[layer.id] = {
              name: item.newName,
              duplicate: item.duplicate,
              loading: value.loading,
            };
        }
        store.setFx({ ghosts, glow: value.glow ? glow : [] });
        return;
      }
    }
  }, []);

  function resultBlocks(blocks: TextSpec[] | 'review') {
    if (blocks !== 'review') return blocks;
    return last.current.blocks ?? POSTER_TEXT.slice(0, 2);
  }

  return { preview };
}
