# Custom Hooks Rules

Last updated: 2026-05-28

Moi muc la mot lenh ngan: **DO** lam dung, **DON'T** lam sai. Khi co mau hai chieu, doc example DO/DON'T truoc rule prose.

## Apply when

- Tao file moi trong `src/hooks/` hoac thu muc con (`editor/`, `artwork/`, `mockup/`).
- Tach logic component lon thanh hook.
- Them effect / subscription / event listener / animation can cleanup.
- Hook moi cham vao Zustand store, Konva refs, hoac react-query.

## 1. Vi tri file theo domain

- **DO** dat hook theo domain:
  - Generic, dung nhieu noi → `src/hooks/useXxx.ts`
  - Canvas / Konva / editor store → `src/hooks/editor/useXxx.ts`
  - Artwork editor → `src/hooks/artwork/useXxx.ts`
  - Mockup workspace → `src/hooks/mockup/useXxx.ts`
  - Warp text → `src/hooks/artwork/warpText/useXxx.ts`
- **DO** giu hook chi mot component dung canh component (`Component.hooks.ts` hoac inline trong file).
- **DON'T** nhet hook khong reusable vao `src/hooks/`.

## 2. Naming

```
// DO
useCanvasSelection.ts
useArtworkLayout.ts

// DON'T (legacy — khong tao moi)
useCookies.hook.ts
useFileUpload.hook.tsx
```

- **DO** dat ten `useXxx.ts`, camelCase, bat dau bang `use`.
- **DO** ten phai mo ta viec hook lam (`useCanvasExport`), khong phai ten du lieu (`useExportedImage` xau).
- **DON'T** tao moi voi hau to `.hook.ts` / `.hook.tsx`. Khi sua legacy trong scope task → refactor sang `useXxx.ts` neu khong rui ro.

## 3. Return shape

```ts
// DO — object cho > 1 thu
return { selected, select, clear };

// DO — tuple-2 mo phong useState
return [open, setOpen] as const;

// DON'T — tuple > 2, call site phai nho thu tu
return [selected, select, clear, isLoading];

// DON'T — return raw setState noi bo
return { state, setState };
```

- **DO** tra ve object voi named field khi expose > 1 thu.
- **DO** tuple chi dung khi mo phong `useState` (2 phan tu).
- **DO** wrap callback bang `useCallback`, derive nang bang `useMemo` → reference on dinh cho consumer deps.
- **DON'T** tra ve raw `setState` neu hook co the cap action wrapper ro nghia hon.

## 4. Deps array

```ts
// DO — store object on dinh, KHONG vao deps
const onClick = useCallback(() => {
  const x = useStore.getState().x;
  doSomething(x);
}, []);

// DO — gia tri lay tu selector → vao deps
const x = useStore((s) => s.x);
const onClick = useCallback(() => doSomething(x), [x]);

// DON'T — disable im lang
const onClick = useCallback(() => doSomething(x), []);
// eslint-disable-next-line react-hooks/exhaustive-deps
```

- **DO** liet ke day du dep cho `useEffect` / `useCallback` / `useMemo`.
- **DO** doc store qua `useStore.getState()` trong callback khi khong muon callback re-create.
- **DON'T** `// eslint-disable-next-line react-hooks/exhaustive-deps` im lang. Neu thuc su can → kem comment giai thich.
- **DON'T** `JSON.stringify(obj)` lam dep → refactor source de tach primitive.

## 5. Doc Zustand store

```ts
// DO — field-by-field
const x = useStore((s) => s.x);
const y = useStore((s) => s.y);

// DO — multi-field voi useShallow
const { x, y } = useStore(useShallow((s) => ({ x: s.x, y: s.y })));

// DO — trong callback / action, doc qua getState
const onClick = useCallback(() => {
  useStore.setState({ x: useStore.getState().x + 1 });
}, []);

// DON'T — subscribe toan store
const s = useStore();
```

- **DO** doc field-by-field qua selector trong body hook.
- **DO** `useShallow` khi tra ve object nhieu field.
- **DO** `useStore.getState()` / `useStore.setState({...})` trong callback de tranh re-render thua.
- **DON'T** goi `useStore()` khong selector trong hook.
- Chi tiet: `rules/zustand.md`.

## 6. Side-effect cleanup

```ts
// DO
useEffect(() => {
  const onResize = () => {...};
  window.addEventListener('resize', onResize);
  return () => window.removeEventListener('resize', onResize);
}, []);

// DO — AbortController cho fetch
useEffect(() => {
  const ctrl = new AbortController();
  fetch(url, { signal: ctrl.signal });
  return () => ctrl.abort();
}, [url]);

// DON'T — quen cleanup
useEffect(() => {
  window.addEventListener('resize', onResize);
}, []);
```

- **DO** cleanup moi `addEventListener` / `subscribe` / `setInterval` / `requestAnimationFrame` / `Konva.Animation` / `ResizeObserver`.
- **DO** `node.off(event, handler)` cho Konva listeners thu cong (xem `rules/konva-react.md`).
- **DO** `AbortController.abort()` cho fetch.
- **DON'T** mount listener / animation ma khong cleanup → memory leak, listener kep khi remount.

## 7. Single-instance canvas hooks

- **DO** mount cac hook sau DUY NHAT o `KonvaCanvas`:
  - `useLiveToolbarSync`
  - `useMockupCanvasReady`
  - `useTransformModeOverlays`
  - `useCanvasStoreBridge`
- **DON'T** duplicate xuong child component. Child can data → doc lai tu store.
- Chi tiet: `docs/canvas-architecture.md` muc "KonvaCanvas component split".

## 8. Konva coupling

- **DO** dat hook cham Konva refs / Stage / Layer trong `src/hooks/editor/` (hoac `src/hooks/artwork/` neu thuoc artwork editor).
- **DO** mutate qua ref + `batchDraw()`, khong setState moi frame (xem `rules/konva-react.md` muc 4).
- **DON'T** render `<Stage>` / `<Layer>` ben trong hook — hook tra ve handler / state, component render JSX.

## 9. Conditional hook calls — cam tuyet doi

```ts
// DO
function useFoo({ enabled }: { enabled: boolean }) {
  useEffect(() => {
    if (!enabled) return;
    // ...
  }, [enabled]);
}

// DON'T
function Component() {
  if (someCondition) {
    const x = useFoo(); // ← vi pham Rules of Hooks
  }
}

// DON'T — early return roi goi hook
function useBar() {
  if (!ready) return null;
  const x = useState(0); // ← cung vi pham
}
```

- **DO** truyen `enabled` flag va branch BEN TRONG hook neu can tat dieu kien.
- **DON'T** goi hook trong if / loop / sau early return.
- **DON'T** `return useFoo()` o nhanh som cua hook khac.

## 10. Khi nao KHONG tao hook

- **DON'T** tao hook chi de gop 5 `useState` cho mot component duy nhat → giu inline trong component.
- **DON'T** tao hook chi de rut gon `useStore(useShallow(...))` → consumer goi truc tiep cho ro phu thuoc.
- **DO** tao hook khi co: logic tach (parsing, derive), side-effect, share giua nhieu component, compose nhieu store.

## 11. React-query hooks

- **DO** dat hook fetching dung `useQuery` / `useMutation` / `useInfiniteQuery` (vi du `useMaskOperations`, `useDeleteMockup`) trong `src/hooks/<domain>/`.
- **DO** follow quy uoc query key + invalidate trong `docs/api-pattern.md`.
- **DON'T** mix fetch logic vao hook canvas / UI khong lien quan.

## Quick checklist (tao hook moi)

1. Hook nay thuc su reusable? Neu khong → state inline trong component.
2. Domain → thu muc nao? (`hooks/`, `editor/`, `artwork/`, `mockup/`)
3. Ten `useXxx.ts`, khong `.hook.ts`.
4. Return shape: 1 thu → primitive / tuple-2; nhieu thu → object.
5. Selector field-by-field. Callback `useCallback`. Derive nang `useMemo`.
6. Cleanup moi listener / animation / fetch.
7. Konva ref → `src/hooks/editor/` + imperative sync (xem `rules/konva-react.md`).
8. Hook single-instance da co o `KonvaCanvas` → KHONG duplicate.
9. ESLint `react-hooks/exhaustive-deps` pass, khong disable im lang.

## References

- `rules/zustand.md` — quy uoc store, selector, `useShallow`
- `rules/konva-react.md` — quy uoc Konva ref / imperative sync
- `docs/canvas-architecture.md` — Konva hooks danh sach + single-instance rules ("KonvaCanvas component split")
- `docs/coding-conventions.md` — quy uoc chung
- `docs/component-structure.md` — mapping component / hook
- `docs/api-pattern.md` — react-query hook pattern
- [React docs — Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks)
- [React docs — Reusing Logic with Custom Hooks](https://react.dev/learn/reusing-logic-with-custom-hooks)
