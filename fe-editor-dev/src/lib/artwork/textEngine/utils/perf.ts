// Lightweight profiler for the text effect render path.
//
// Zero-cost when disabled. Enable from the browser console:
//   __textPerf.on()        // start collecting + auto-report every 1s
//   __textPerf.off()       // stop and clear
//   __textPerf.report()    // print the table right now
//   __textPerf.reset()     // clear counters
//
// Each entry tracks: call count, total ms, average ms, and max ms.
// `count(label)` is for things we only want to count (e.g. how many times
// the effect re-ran), `time(label, fn)` wraps a sync block and measures it.

type Stat = { calls: number; totalMs: number; maxMs: number };

let enabled = false;
let reportTimer: ReturnType<typeof setInterval> | null = null;
const stats = new Map<string, Stat>();

function bump(label: string, ms: number): void {
  let s = stats.get(label);
  if (!s) {
    s = { calls: 0, totalMs: 0, maxMs: 0 };
    stats.set(label, s);
  }
  s.calls += 1;
  s.totalMs += ms;
  if (ms > s.maxMs) s.maxMs = ms;
}

export function perfEnabled(): boolean {
  return enabled;
}

export function time<T>(label: string, fn: () => T): T {
  if (!enabled) return fn();
  const start = performance.now();
  try {
    return fn();
  } finally {
    bump(label, performance.now() - start);
  }
}

export async function timeAsync<T>(label: string, fn: () => Promise<T>): Promise<T> {
  if (!enabled) return fn();
  const start = performance.now();
  try {
    return await fn();
  } finally {
    bump(label, performance.now() - start);
  }
}

export function count(label: string): void {
  if (!enabled) return;
  bump(label, 0);
}

/**
 * Stamp the current time under `label`. Pair with {@link stampEnd} to measure
 * latency across async boundaries (e.g. pointer event → React effect → Konva paint)
 * where a single `time()` wrapper can't span the gap.
 */
const stamps = new Map<string, number>();

export function stamp(label: string): void {
  if (!enabled) return;
  stamps.set(label, performance.now());
}

export function stampEnd(label: string): void {
  if (!enabled) return;
  const start = stamps.get(label);
  if (start == null) return;
  stamps.delete(label);
  bump(label, performance.now() - start);
}

function report(): void {
  if (stats.size === 0) {
    // eslint-disable-next-line no-console
    console.log('[textPerf] no data yet — interact with shadow/stroke first');
    return;
  }
  const rows = [...stats.entries()]
    .map(([label, s]) => ({
      label,
      calls: s.calls,
      'total ms': Math.round(s.totalMs * 10) / 10,
      'avg ms': Math.round((s.totalMs / s.calls) * 100) / 100,
      'max ms': Math.round(s.maxMs * 100) / 100,
    }))
    .sort((a, b) => b['total ms'] - a['total ms']);
  // eslint-disable-next-line no-console
  console.table(rows);
}

function install(): void {
  if (typeof window === 'undefined') return;
  (window as unknown as { __textPerf: unknown }).__textPerf = {
    on() {
      enabled = true;
      stats.clear();
      if (!reportTimer) reportTimer = setInterval(report, 1000);
      // eslint-disable-next-line no-console
      console.log(
        '[textPerf] ON — collecting. Auto-report every 1s. Call __textPerf.off() to stop.',
      );
    },
    off() {
      enabled = false;
      if (reportTimer) {
        clearInterval(reportTimer);
        reportTimer = null;
      }
      report();
      stats.clear();
      // eslint-disable-next-line no-console
      console.log('[textPerf] OFF');
    },
    report,
    reset() {
      stats.clear();
    },
  };
}

install();
