'use client';

import { RotateCcw } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useSmoothFollow } from '../chat/useSmoothFollow';
import { FioraCanvasContext } from '../compose/canvasContext';
import { ComposedAssistantTurn } from '../compose/ComposedAssistantTurn';
import { SCENARIOS, type Scenario, TEST_HELP } from '../compose/scenarios';
import { scenarioForCommand, useScenarioPlayer } from '../compose/useScenarioPlayer';
import type { SentAttachment } from '../engine/types';
import { Composer } from '../parts/Composer';
import { UserMessage } from '../parts/UserMessage';
import { Canvas, type Trigger } from './Canvas';
import { findByName, type ProtoLayer } from './doc';
import styles from './FioraPrototype.module.css';
import { LayerPanel } from './LayerPanel';
import { useProto } from './store';
import { resolveNext, useDirector } from './useDirector';

/** Reply to free text the script doesn't cover. */
const FREE_TEXT: Scenario = {
  id: 'free-text',
  title: 'Free text',
  user: '',
  events: [
    {
      at: 900,
      event: {
        type: 'answer',
        blocks: [
          {
            type: 'text',
            text: 'In this prototype I can set up text from an artwork or rename layers. Select something on the canvas, or type /test to see the scenarios.',
          },
        ],
      },
    },
  ],
};

const byId = (id: string) => SCENARIOS.find((item) => item.id === id) as Scenario;

/** Chips for what is selected when the user sends (the selection snapshot). */
function chipsFor(layers: ProtoLayer[], asset: (src: string) => string): SentAttachment[] {
  if (layers.length === 0) return [];
  if (layers.length > 1)
    return [
      {
        id: layers.map((item) => item.id).join(','),
        kind: 'layer',
        label: `${layers.length} layers selected`,
      },
    ];
  const [layer] = layers;
  return [
    layer.kind === 'image'
      ? { id: layer.id, kind: 'image', label: layer.name, thumbUrl: layer.src && asset(layer.src) }
      : { id: layer.id, kind: 'layer', label: layer.name },
  ];
}

/** "Rename these layers" for another count than the script's 5. */
function withCount(scenario: Scenario, count: number): Scenario {
  if (count === 5) return scenario;
  const json = JSON.stringify(scenario)
    .replaceAll('5 layers', `${count} layers`)
    .replaceAll('these 5', `these ${count}`);
  return JSON.parse(json);
}

export interface FioraPrototypeProps {
  /** Where the host serves the sample images (defaults to /public paths). */
  asset?: (src: string) => string;
}

/**
 * Prototype: chat and a mock canvas together, for the Setup text and Rename
 * layers scenarios. Triggers on the canvas and in the panel send straight
 * away; `/test <id>` jumps into a scenario.
 */
export function FioraPrototype({ asset = (src) => src }: FioraPrototypeProps) {
  const player = useScenarioPlayer({ resolveNext });
  const { preview } = useDirector(player.turns);
  const layers = useProto((state) => state.layers);
  const selection = useProto((state) => state.selection);
  const linked = useProto((state) => state.fx.linked);
  const [draft, setDraft] = useState('');
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useSmoothFollow(scroller, content, player.turns.length > 0);

  const lastAssistant = player.turns.findLast((turn) => turn.role === 'assistant')?.id;
  const selected = selection
    .map((id) => layers.find((item) => item.id === id))
    .filter((item): item is ProtoLayer => !!item);

  const canvas = useMemo(
    () => ({
      selectedLayers: selection.length,
      asset,
      preview,
      isLinked: (name: string) => {
        const layer = linked ? layers.find((item) => item.id === linked) : undefined;
        return !!layer && (layer.name === name || layer.original === name);
      },
      point: (name: string | null) =>
        useProto.getState().setFx({
          linked: name ? (findByName(useProto.getState().layers, name)?.id ?? null) : null,
        }),
    }),
    [selection.length, asset, preview, linked, layers],
  );

  /** Sends `text` as the user, with the current selection as chips. */
  function send(scenario: Scenario, text: string) {
    if (player.running) player.stop();
    player.send(scenario, text, chipsFor(selected, asset));
  }

  function trigger(kind: Trigger) {
    if (kind === 'extract') {
      const image = selected[0]?.id;
      const id =
        image === 'flyer' ? 'text-blurry' : image === 'poster' ? 'text-direct' : 'text-none';
      send(byId(id), 'Extract text from this image');
    } else if (kind === 'setup') send(byId('text-no-ref'), 'Set up this textbox');
    else send(renameScenario(), 'Rename these layers');
  }

  function renameScenario() {
    const locked = selected.some((item) => item.locked);
    return locked ? byId('rename-partial') : withCount(byId('rename-direct'), selected.length);
  }

  /** Free text: the closest scripted reply, else a short note. */
  function route(text: string): Scenario | undefined {
    const said = text.trim().toLowerCase();
    const image =
      selected.length === 1 && selected[0].kind === 'image' ? selected[0].id : undefined;
    if (said.includes('check it first') || said.includes('let me check'))
      return byId('text-review');
    if (said.startsWith('extract text'))
      return byId(
        image === 'flyer' ? 'text-blurry' : image === 'poster' ? 'text-direct' : 'text-none',
      );
    if (said.includes('textbox from')) return byId('text-pick-block');
    if (said.startsWith('set up this textbox')) return byId('text-no-ref');
    if (said.startsWith('create text')) return byId('text-create');
    if (said.includes('snake')) return byId('rename-rule');
    if (said.includes('suggest names')) return byId('rename-preview');
    if (said.startsWith('rename these')) return renameScenario();
    if (said.startsWith('rename layers')) return byId('rename-scope');
    return undefined;
  }

  function submit() {
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    if (text.startsWith('/test')) {
      const scenario = scenarioForCommand(text);
      if (!scenario || scenario === TEST_HELP) {
        player.run(text);
        return;
      }
      const store = useProto.getState();
      // A scenario sets up its own canvas: earlier renames, then the selection it starts from.
      for (const [id, name] of Object.entries(scenario.canvas?.setup ?? {}))
        store.update(id, { name });
      if (scenario.canvas?.select) store.setSelection(scenario.canvas.select);
      if (scenario.id === 'rename-inline') {
        const layer = store.layers.find((item) => item.id === 'image-1');
        store.setPanel(true, 'layers');
        store.scroll('image-1');
        store.setInline({
          id: 'image-1',
          draft: layer?.name ?? 'Image 1',
          open: false,
          loading: false,
          round: 0,
        });
        return;
      }
      const chosen = (scenario.canvas?.select ?? selection)
        .map((id) => store.layers.find((item) => item.id === id))
        .filter((item): item is ProtoLayer => !!item);
      if (player.running) player.stop();
      player.send(scenario, scenario.user, chipsFor(chosen, asset));
      return;
    }
    const scenario = route(text);
    if (scenario) send(scenario, text);
    else player.send(FREE_TEXT, text, chipsFor(selected, asset));
  }

  const suggestion =
    selected.length === 1 && selected[0].kind === 'image'
      ? { label: 'Extract text from this image', run: () => trigger('extract') }
      : selected.length >= 2
        ? { label: 'Rename these layers', run: () => trigger('rename') }
        : undefined;

  return (
    <FioraCanvasContext.Provider value={canvas}>
      <div className={styles.root}>
        <header className={styles.bar}>
          <span className={styles.brand}>Weekend Club</span>
          <span className={styles.hint}>
            Prototype · Setup text &amp; Rename layers · type <code>/test</code> for scenarios
          </span>
          <button
            type='button'
            className={styles.reset}
            onClick={() => {
              player.reset();
              useProto.getState().reset();
            }}
          >
            <RotateCcw size={14} aria-hidden='true' />
            Reset
          </button>
        </header>
        <div className={styles.body}>
          <LayerPanel
            onBatchRename={() => send(byId('rename-scope'), 'Rename layers')}
            onCreateText={() => send(byId('text-create'), 'Create text from an artwork')}
          />
          <Canvas onTrigger={trigger} />
          <section className={styles.chat} aria-label='Fiora'>
            <div ref={scroller} className={styles.scroll}>
              <div ref={content} className={styles.thread} role='log' aria-label='Conversation'>
                {player.turns.length === 0 && (
                  <p className={styles.empty}>
                    Select an image or layers on the canvas, use a ✦ button, or type{' '}
                    <code>/test</code>.
                  </p>
                )}
                {player.turns.map((turn) =>
                  turn.role === 'user' ? (
                    <UserMessage
                      key={turn.id}
                      text={turn.text}
                      sentAt={turn.at}
                      divider={turn.divider}
                      attachments={turn.attachments}
                      onChipPress={(item) => {
                        const ids = item.id.split(',');
                        const store = useProto.getState();
                        store.setSelection(ids);
                        store.setPanel(true, 'layers');
                        store.scroll(ids[0]);
                        store.setFx({ pulse: ids });
                        window.setTimeout(() => useProto.getState().setFx({ pulse: [] }), 600);
                      }}
                      onChipHover={(item) =>
                        useProto
                          .getState()
                          .setFx({ linked: item && !item.id.includes(',') ? item.id : null })
                      }
                    />
                  ) : (
                    <ComposedAssistantTurn
                      key={`${turn.id}-${turn.run}`}
                      turn={turn}
                      disabled={turn.id !== lastAssistant}
                      onAction={(blockId, actionId, label) =>
                        player.press(turn.id, blockId, actionId, label)
                      }
                      onAnswer={(blockId, answers) => player.answer(turn.id, blockId, answers)}
                    />
                  ),
                )}
              </div>
            </div>
            <div className={styles.composer}>
              {suggestion && !player.running && (
                <button type='button' className={styles.suggestion} onClick={suggestion.run}>
                  {suggestion.label}
                </button>
              )}
              <Composer
                value={draft}
                onValueChange={setDraft}
                placeholder='Ask Fiora to edit, generate or review…'
                running={player.running}
                onStop={player.stop}
                onSend={submit}
                selectedLayers={
                  selected.length > 1
                    ? [{ id: 'selection', name: `${selected.length} layers selected` }]
                    : selected.map((item) => ({ id: item.id, name: item.name }))
                }
                onClearLayers={() => useProto.getState().setSelection([])}
              />
            </div>
          </section>
        </div>
      </div>
    </FioraCanvasContext.Provider>
  );
}
