'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Command, Sparkles, Move, Trash2, Layers, Settings, KeyRound } from 'lucide-react';
import { scenegraphTools } from '@/lib/artwork/scenegraph/tools';
import type { SceneNode } from '@makeit-pod/core/artwork/model/scenegraph';

const LLM_STORAGE_KEY = 'artwork:llmKey';
const LLM_PROVIDER_KEY = 'artwork:llmProvider';
const LLM_BE_ENDPOINT = '/api/chat';

type CommandItem = {
  id: string;
  label: string;
  desc: string;
  icon: React.ReactNode;
  run: () => Promise<string>;
};

function useIsMac(): boolean {
  const [isMac, setIsMac] = useState(false);
  useEffect(() => {
    setIsMac(navigator.platform.toLowerCase().includes('mac'));
  }, []);
  return isMac;
}

export default function CommandPalette(): React.ReactElement | null {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const [result, setResult] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [apiKeySaved, setApiKeySaved] = useState(false);
  const [provider, setProvider] = useState<'openai' | 'gemini'>('gemini');
  const inputRef = useRef<HTMLInputElement>(null);
  const isMac = useIsMac();

  // Load API key từ localStorage khi mount — đồng bộ, không gọi network
  useEffect(() => {
    const local =
      typeof window !== 'undefined' ? (localStorage.getItem(LLM_STORAGE_KEY) ?? '') : '';
    if (local) setApiKey(local);
    const prov = (typeof window !== 'undefined' ? localStorage.getItem(LLM_PROVIDER_KEY) : null) as
      | 'openai'
      | 'gemini'
      | null;
    if (prov) setProvider(prov);
  }, []);

  // Chỉ gọi BE llm-config khi mở palette (Ctrl+K), không gọi lúc page load
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch('/api/llm-config')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data?.hasKey) return;
        // BE đã có key, không cần hiện settings
        setApiKeySaved(true);
        if (data.provider) setProvider(data.provider);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open]);

  const saveApiKey = () => {
    localStorage.setItem(LLM_STORAGE_KEY, apiKey.trim());
    localStorage.setItem(LLM_PROVIDER_KEY, provider);
    setApiKeySaved(true);
    setTimeout(() => setApiKeySaved(false), 2000);
  };

  const getEffectiveKey = (): string | null => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(LLM_STORAGE_KEY)?.trim() || null;
  };

  const getEffectiveProvider = (): 'openai' | 'gemini' => {
    if (typeof window === 'undefined') return provider;
    return (localStorage.getItem(LLM_PROVIDER_KEY) as 'openai' | 'gemini' | null) ?? provider;
  };

  // Ctrl+K / Cmd+K
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === 'Escape' && open) setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelected(0);
      setResult(null);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: getEffectiveKey reads localStorage, not reactive
  const commands: CommandItem[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    // Parse natural-like commands locally (không cần LLM)
    const moveMatch = q.match(/move.*text.*?(?:(\d+)\s*px)?/);
    const items: CommandItem[] = [
      {
        id: 'find-text',
        label: 'Find all TEXT nodes',
        desc: 'findAll({type: TEXT})',
        icon: <Layers className='size-4' />,
        run: async () => {
          const nodes = (await scenegraphTools.findAll.execute({
            filter: { type: 'TEXT' },
          })) as SceneNode[];
          return nodes.length
            ? nodes
                .map((n) => `${n.id} — ${n.name ?? 'Text'} @ ${n.xCoordinate},${n.yCoordinate}`)
                .join('\n')
            : 'No TEXT nodes';
        },
      },
      {
        id: 'list-roots',
        label: 'List FRAME layouts',
        desc: 'getRootNodes()',
        icon: <Command className='size-4' />,
        run: async () => {
          const roots = (await (
            scenegraphTools.getRootNodes.execute as () => Promise<SceneNode[]>
          )()) as SceneNode[];
          return roots.map((r) => `${r.id} — ${r.name} ${r.width}x${r.height}`).join('\n');
        },
      },
      {
        id: 'move-first-text',
        label: moveMatch ? `Move first TEXT +${moveMatch[1] ?? 100}px` : 'Move first TEXT +100px →',
        desc: 'updateNodeBounds',
        icon: <Move className='size-4' />,
        run: async () => {
          const nodes = (await scenegraphTools.findAll.execute({
            filter: { type: 'TEXT' },
          })) as SceneNode[];
          if (!nodes.length) return 'No TEXT node to move';
          const first = nodes[0];
          const dx = moveMatch?.[1] ? Number(moveMatch[1]) : 100;
          await scenegraphTools.updateNodeBounds.execute({
            id: first.id,
            x: first.xCoordinate + dx,
          });
          return `Moved ${first.id} +${dx}px → x=${first.xCoordinate + dx}`;
        },
      },
      {
        id: 'delete-first-text',
        label: 'Delete first TEXT node',
        desc: 'deleteNode',
        icon: <Trash2 className='size-4' />,
        run: async () => {
          const nodes = (await scenegraphTools.findAll.execute({
            filter: { type: 'TEXT' },
          })) as SceneNode[];
          if (!nodes.length) return 'No TEXT node';
          await scenegraphTools.deleteNode.execute({ id: nodes[0].id });
          return `Deleted ${nodes[0].id}`;
        },
      },
      {
        id: 'snapshot',
        label: 'Show scenegraph snapshot',
        desc: 'getScenegraphSnapshot()',
        icon: <Sparkles className='size-4' />,
        run: async () => {
          const snap = await (
            scenegraphTools.getScenegraphSnapshot.execute as () => Promise<{
              rootIds: string[];
              nodes: Record<string, SceneNode>;
            }>
          )();
          return `roots: ${snap.rootIds.join(', ')}\nnodes: ${Object.keys(snap.nodes).length} — ${Object.values(
            snap.nodes,
          )
            .map((n) => `${n.id}:${n.type}`)
            .join(', ')}`;
        },
      },
    ];

    // AI freeform — ưu tiên BE, fallback localStorage (Gemini/OpenAI)
    if (q) {
      const hasKey = !!getEffectiveKey();
      const prov = getEffectiveProvider();
      items.unshift({
        id: 'ask-ai',
        label: `Ask AI: "${query}"`,
        desc: hasKey ? `BE → ${prov} localStorage` : 'Cần API key (⚙️)',
        icon: <Sparkles className='size-4' />,
        run: async () => {
          // Thử BE trước
          try {
            const beRes = await fetch(LLM_BE_ENDPOINT, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ prompt: query, provider: prov }),
            });
            if (beRes.ok) {
              const data = await beRes.json();
              return data.result ?? JSON.stringify(data, null, 2);
            }
          } catch {}
          const key = getEffectiveKey();
          if (!key)
            return 'Chưa có API key. Bấm ⚙️ để nhập key lưu localStorage tạm (ưu tiên BE nếu có).';
          if (prov === 'gemini') {
            try {
              const strip = (o: unknown): unknown => {
                if (Array.isArray(o)) return o.map(strip);
                if (o && typeof o === 'object') {
                  const out: Record<string, unknown> = {};
                  for (const [k, v] of Object.entries(o as Record<string, unknown>)) {
                    if (k === 'additionalProperties') continue;
                    out[k] = strip(v);
                  }
                  return out;
                }
                return o;
              };
              const geminiTools = Object.entries(scenegraphTools).map(([name, t]) => ({
                name,
                description: t.description,
                parameters: strip(t.parameters),
              }));
              const candidates = [
                'gemini-3.6-flash',
                'gemini-3.5-flash',
                'gemini-3.1-flash-preview',
                'gemini-flash-latest',
                'gemini-pro-latest',
              ];
              const geminiFetchWithHistory = async (
                model: string,
                version: string,
                contents: unknown,
              ) =>
                fetch(
                  `https://generativelanguage.googleapis.com/${version}/models/${model}:generateContent?key=${key}`,
                  {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      contents,
                      tools: [{ functionDeclarations: geminiTools }],
                    }),
                  },
                );
              // Tìm model khả dụng
              let okModel = candidates[0];
              let okVersion = 'v1beta';
              let gRes: Response | null = null;
              let gData: unknown = null;
              outer: for (const m of candidates) {
                for (const v of ['v1beta', 'v1']) {
                  const r = await geminiFetchWithHistory(m, v, [
                    { role: 'user', parts: [{ text: query }] },
                  ]);
                  const d = await r.json();
                  if (r.ok) {
                    okModel = m;
                    okVersion = v;
                    gRes = r;
                    gData = d;
                    break outer;
                  }
                  if ((d as { error?: { code: number } })?.error?.code !== 404) {
                    gRes = r;
                    gData = d;
                    break outer;
                  }
                }
              }
              if (!gRes?.ok) {
                try {
                  const listRes = await fetch(
                    `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`,
                  );
                  const listData = await listRes.json();
                  const names = (listData.models ?? [])
                    .map((x: { name: string }) => x.name)
                    .join(', ');
                  return `Gemini lỗi 404. Models khả dụng: ${names || JSON.stringify(listData)}`;
                } catch {}
                return `Gemini lỗi: ${JSON.stringify(gData)}`;
              }
              // Loop multi-step
              type GeminiPart = {
                functionCall?: { name: string; args: unknown };
                thoughtSignature?: string;
                text?: string;
                functionResponse?: { name: string; response: unknown };
              };
              type GeminiCandidate = { content?: { parts?: GeminiPart[]; role?: string } };
              let contents: Array<{ role: string; parts: Array<Record<string, unknown>> }> = [
                { role: 'USER', parts: [{ text: query }] },
              ];
              let lastGData: unknown = gData;
              for (let step = 0; step < 5; step++) {
                const cands = (lastGData as { candidates?: GeminiCandidate[] })?.candidates;
                const candidate = cands?.[0];
                const parts = candidate?.content?.parts;
                if (!parts?.length) {
                  return candidate?.content?.parts?.[0]?.text ?? JSON.stringify(lastGData, null, 2);
                }
                // Use model's original functionCall parts with thoughtSignature (sibling field)
                const functionCallParts = parts.filter(
                  (
                    p,
                  ): p is {
                    functionCall: { name: string; args: unknown };
                    thoughtSignature?: string;
                  } => !!p.functionCall,
                );
                if (!functionCallParts.length) {
                  return parts[0]?.text ?? JSON.stringify(lastGData, null, 2);
                }
                // Execute all function calls from this response
                const toolResults: Array<{ name: string; result: unknown }> = [];
                for (const part of functionCallParts) {
                  const { name, args } = part.functionCall;
                  const tool = (
                    scenegraphTools as unknown as Record<
                      string,
                      { execute: (a: unknown) => Promise<unknown> }
                    >
                  )[name];
                  let toolResult: unknown;
                  if (tool) {
                    toolResult = await tool.execute(args as never);
                  } else {
                    toolResult = { error: `tool ${name} không tồn tại` };
                  }
                  toolResults.push({ name, result: toolResult });
                  const toolLog = `${name}(${JSON.stringify(args)}) →\n${JSON.stringify(toolResult, null, 2)}`;
                  const isMutate = [
                    'createTextNode',
                    'createNode',
                    'updateNode',
                    'updateNodeBounds',
                    'updateTextContent',
                    'deleteNode',
                  ].includes(name);
                  if (isMutate) return toolLog;
                }
                // Replay model's EXACT parts including thoughtSignature (sibling of functionCall)
                const assistantParts = functionCallParts.map((part) => ({
                  functionCall: part.functionCall,
                  ...(part.thoughtSignature ? { thoughtSignature: part.thoughtSignature } : {}),
                }));
                // Add functionResponses
                const userParts = toolResults.map(({ name, result }) => ({
                  functionResponse: { name, response: { result } },
                }));
                contents = [
                  ...contents,
                  { role: 'ASSISTANT', parts: assistantParts },
                  { role: 'USER', parts: userParts },
                ];
                const nextRes = await geminiFetchWithHistory(okModel, okVersion, contents);
                lastGData = await nextRes.json();
                if (!nextRes.ok) return `Gemini lỗi step ${step + 2}: ${JSON.stringify(lastGData)}`;
              }
              return JSON.stringify(lastGData, null, 2);
            } catch (e) {
              return `Gemini fetch lỗi: ${String(e)}`;
            }
          }
          return `Đã có key ${prov} localStorage (${key.slice(0, 8)}…). Sẽ gọi LLM cho: "${query}" — ở production nên để BE proxy.`;
        },
      });
    }

    if (!q) return items;
    // Filter by label/desc/id
    const filtered = items.filter((it) =>
      `${it.label} ${it.desc} ${it.id}`.toLowerCase().includes(q),
    );
    // If query looks like freeform, keep all but promote move command
    if (filtered.length === 0) return items;
    return filtered;
  }, [query]);

  const runSelected = async () => {
    const item = commands[selected];
    if (!item) return;
    setBusy(true);
    try {
      const r = await item.run();
      setResult(r);
    } catch (e) {
      setResult(String(e));
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className='fixed inset-0 z-[2000] flex items-start justify-center pt-[20vh] bg-black/40 backdrop-blur-[2px]'
      onClick={() => setOpen(false)}
      aria-modal='true'
      role='dialog'
    >
      <div
        className='w-[min(640px,92vw)] overflow-hidden rounded-[16px] border border-(--border-neutral-light) bg-white shadow-[0_16px_48px_rgba(0,0,0,0.24)]'
        onClick={(e) => e.stopPropagation()}
      >
        {/* Input */}
        <div className='flex items-center gap-3 border-b border-(--border-neutral-light) px-4 py-3'>
          <Search className='size-5 shrink-0 text-(--content-neutral-light)' />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelected(0);
              setResult(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelected((s) => Math.min(s + 1, commands.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelected((s) => Math.max(s - 1, 0));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                runSelected();
              }
            }}
            placeholder='Gõ lệnh… ví dụ: move first text 100px, find text, list layouts'
            className='w-full bg-transparent text-[14px] leading-5 text-(--content-neutral-strong) placeholder:text-(--content-neutral-light) focus:outline-none'
          />
          <button
            type='button'
            onClick={() => setShowSettings((v) => !v)}
            className='shrink-0 rounded-[8px] border border-(--border-neutral-light) bg-white p-1.5 hover:bg-(--background-common-canvas)'
            aria-label='Settings'
          >
            <Settings className='size-4 text-(--content-neutral-medium)' />
          </button>
          <span className='hidden sm:inline-flex items-center gap-1 rounded-full border border-(--border-neutral-light) bg-(--background-common-canvas) px-2 py-1 text-[11px] font-medium text-(--content-neutral-medium)'>
            {isMac ? '⌘' : 'Ctrl'} K
          </span>
        </div>

        {/* Settings — localStorage fallback nếu BE chưa có */}
        {showSettings && (
          <div className='border-b border-(--border-neutral-light) bg-(--background-common-canvas) px-4 py-3'>
            <div className='flex items-center gap-2 text-[12px] font-medium text-(--content-neutral-strong)'>
              <KeyRound className='size-4' /> API key (tạm localStorage, ưu tiên BE)
            </div>
            <p className='mt-1 text-[11px] leading-3 text-(--content-neutral-light)'>
              Nếu BE chưa config, key lưu ở{' '}
              <code className='rounded bg-white px-1 py-0.5'>localStorage:{LLM_STORAGE_KEY}</code>{' '}
              và chỉ dùng ở máy bạn. Production nên để BE proxy.
            </p>
            <div className='mt-2 flex gap-2'>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as 'openai' | 'gemini')}
                className='rounded-[8px] border border-(--border-neutral-light) bg-white px-2 py-1.5 text-[12px] focus:outline-none'
              >
                <option value='gemini'>Gemini (Google AI Studio)</option>
                <option value='openai'>OpenAI</option>
              </select>
              <input
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={provider === 'gemini' ? 'AIza...' : 'sk-...'}
                type='password'
                className='flex-1 rounded-[8px] border border-(--border-neutral-light) bg-white px-3 py-1.5 text-[12px] focus:outline-none focus:border-(--border-primary-light)'
              />
              <button
                type='button'
                onClick={saveApiKey}
                className='rounded-[8px] bg-(--background-primary-default) px-3 py-1.5 text-[12px] font-medium text-white hover:bg-(--background-primary-hover)'
              >
                Lưu
              </button>
              <button
                type='button'
                onClick={() => {
                  localStorage.removeItem(LLM_STORAGE_KEY);
                  setApiKey('');
                }}
                className='rounded-[8px] border border-(--border-neutral-light) bg-white px-3 py-1.5 text-[12px] text-(--content-neutral-medium) hover:bg-white'
              >
                Xoá
              </button>
            </div>
            {apiKeySaved && (
              <p className='mt-1 text-[11px] text-(--content-success-default)'>
                Đã lưu localStorage. BE sẽ được ưu tiên nếu có.
              </p>
            )}
          </div>
        )}

        {/* List */}
        <div className='max-h-[320px] overflow-auto p-2'>
          {commands.map((it, idx) => (
            <button
              type='button'
              key={it.id}
              onClick={() => {
                setSelected(idx);
                runSelected();
              }}
              onMouseEnter={() => setSelected(idx)}
              className={`flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left transition ${
                idx === selected
                  ? 'bg-(--background-primary-subtle) text-(--content-primary-default)'
                  : 'hover:bg-(--background-common-canvas) text-(--content-neutral-strong)'
              }`}
            >
              <span
                className={`flex size-8 items-center justify-center rounded-[8px] border ${idx === selected ? 'border-(--border-primary-light) bg-white' : 'border-(--border-neutral-light) bg-white'}`}
              >
                {it.icon}
              </span>
              <span className='flex-1'>
                <span className='block text-[13px] font-medium leading-4'>{it.label}</span>
                <span className='block text-[11px] leading-3 text-(--content-neutral-light)'>
                  {it.desc}
                </span>
              </span>
              {idx === selected && (
                <span className='text-[11px] text-(--content-neutral-light)'>↵</span>
              )}
            </button>
          ))}
        </div>

        {/* Result */}
        {(busy || result) && (
          <div className='border-t border-(--border-neutral-light) bg-(--background-common-canvas) px-4 py-3'>
            {busy ? (
              <span className='text-[12px] text-(--content-neutral-medium)'>Running…</span>
            ) : (
              <pre className='max-h-[160px] overflow-auto whitespace-pre-wrap break-words text-[12px] leading-4 text-(--content-neutral-strong)'>
                {result}
              </pre>
            )}
          </div>
        )}

        <div className='flex items-center justify-between border-t border-(--border-neutral-light) bg-white px-3 py-2 text-[11px] text-(--content-neutral-light)'>
          <span>↑↓ chọn • Enter chạy • Esc đóng</span>
          <span className='hidden sm:inline'>
            BE ưu tiên → fallback localStorage • ⚙️ để nhập key
          </span>
        </div>
      </div>
    </div>
  );
}
