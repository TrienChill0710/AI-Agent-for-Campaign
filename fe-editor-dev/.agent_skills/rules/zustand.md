# Zustand Rules

Last updated: 2026-07-03

Moi muc la mot lenh ngan: **DO** lam dung, **DON'T** lam sai. Khi co mau hai chieu, doc example DO/DON'T truoc rule prose.

## Apply when

- Tao file moi trong `src/stores/`.
- Tach store dang phinh to (vi du `artworkEditorStore.ts` ~800 dong).
- Them selector / `useShallow` cho component.
- Gan undo/redo vao store moi (xem them `docs/state-management.md`).
- Them layer kind moi cho artwork editor (xem "Artwork Layer Slices" trong `docs/state-management.md`).

## 1. Slices pattern

```ts
// DO — tach domain con thanh slice
// src/stores/artwork/slices/layoutSlice.ts
export const createLayoutSlice: StateCreator<
  ArtworkEditorStore, [], [], LayoutSlice
> = (set) => ({
  layouts: [],
  addLayout: (layout) => set((s) => ({ layouts: [...s.layouts, layout] })),
});

// src/stores/artwork/artworkEditorStore.ts
export type ArtworkEditorStore = LayoutSlice & SelectionSlice & BackgroundSlice;
export const useArtworkEditorStore = create<ArtworkEditorStore>()((...a) => ({
  ...createLayoutSlice(...a),
  ...createSelectionSlice(...a),
  ...createBackgroundSlice(...a),
}));
```

- **DO** tach slices khi store > ~300 dong hoac cover > 1 domain con.
- **DO** moi slice 1 file: `src/stores/<domain>/slices/<domain>Slice.ts`.
- **DO** export `createXxxSlice` + type `XxxSlice`.
- **DON'T** export tung slice ra ngoai cho component dung truc tiep — component luon consume qua hook tong (`useArtworkEditorStore`).

## 2. `StateCreator` generic

```ts
// DO — generic dau tien la store gop
const createLayoutSlice: StateCreator<
  ArtworkEditorStore, [], [], LayoutSlice
> = (set, get) => ({...});

// DON'T — generic la slice rieng → mat type cross-slice
const createLayoutSlice: StateCreator<LayoutSlice> = (set, get) => ({...});
```

- **DO** truyen type store gop (`ArtworkEditorStore`) lam generic dau tien cua `StateCreator`.
- **DON'T** dung type cua slice rieng — `set` / `get` se mat type cua cac slice khac.

## 3. Cross-slice access

```ts
// DO — dung get() trong action
const createSelectionSlice: StateCreator<
  ArtworkEditorStore, [], [], SelectionSlice
> = (set, get) => ({
  selectFirst: () => {
    const layouts = get().layouts; // doc tu slice khac
    set({ selectedId: layouts[0]?.id ?? null });
  },
});

// DON'T — import slice khac
import { createLayoutSlice } from './layoutSlice';
```

- **DO** dung `get()` khi action can state cua slice khac.
- **DON'T** import slice khac vao slice → vong phu thuoc.
- Neu 2 slice goi qua lai nhieu → xem lai ranh gioi domain.

## 4. Middleware order

- **DO** boc middleware (`withUndoRedo`, `subscribeWithSelector`, ...) NGOAI cung quanh store gop.
- **DON'T** boc middleware tung slice rieng → undo/redo / persist hoat dong sai phan.
- **DO** snapshot type cua `withUndoRedo` chi gom field thuoc snapshot, KHONG gom toan bo state.
- Chi tiet: `docs/state-management.md` muc "Editor Store".

## 5. Selector

```ts
// DO — field don
const x = useStore((s) => s.x);

// DO — multi-field voi useShallow
const { x, y } = useStore(useShallow((s) => ({ x: s.x, y: s.y })));

// DO — action-only group rieng
const { addLayout, removeLayout } = useStore(
  useShallow((s) => ({ addLayout: s.addLayout, removeLayout: s.removeLayout })),
);

// DON'T — subscribe toan store
const s = useStore();

// DON'T — tao function moi trong selector
const onClick = useStore((s) => () => s.addLayout(...));
// → reference khac moi render → re-render thua
```

- **DO** trich nho nhat: field don dung selector, multi-field wrap `useShallow`.
- **DO** group action-only trong `useShallow` rieng de component khong re-render khi state thay doi.
- **DON'T** `useStore()` khong selector — re-render moi khi bat ky field nao thay doi.
- **DON'T** tao reference moi (function, object) trong selector.

## 6. Khong tao "hook tien loi"

```ts
// DON'T — wrapper chi de rut gon
export function useEditorSelection() {
  return useStore(useShallow((s) => ({
    selected: s.selected,
    setSelected: s.setSelected,
    clear: s.clear,
  })));
}

// DO — component goi truc tiep tai site, phu thuoc ro
const { selected, setSelected } = useStore(
  useShallow((s) => ({ selected: s.selected, setSelected: s.setSelected })),
);
```

- **DON'T** tao hook chi de "rut gon" `useStore(useShallow(...))`.
- **DO** chi tao helper hook khi co logic them: memo, derive, side-effect, compose nhieu store.

## 7. Vi tri file

- **DO** store global don le → `src/stores/<name>Store.ts`.
- **DO** store theo domain co slices → `src/stores/<domain>/<domain>Store.ts` + `src/stores/<domain>/slices/*.ts`.
- **DO** middleware tu viet → `src/stores/middleware/`.
- **DO** re-export hook qua `src/stores/zustand.ts` neu dung rong rai.

## 8. Persist / temporal / undo-redo

- **DO** undo/redo session-scoped → `withUndoRedo` (xem `docs/state-management.md`).
- **DO** undo/redo global voi limit → `useTemporalAppStore` (zundo, limit 100).
- **DO** transform mode (Skew / Perspective / Warp) → session store rieng, commit vao `mockupEditorStore` khi `Done`.
- **DON'T** tu cai dat lai zundo cho store moi tru khi co ly do ro rang.
- **DON'T** xen ke session edits vao general undo/redo khi mode dang active (xem `rules/konva-react.md` muc 13).

## Quick checklist (tao / tach store)

1. Domain con cua store? > 1 domain hoac > ~300 dong → quyet dinh slices.
2. Tao type tong (`XxxStore = SliceA & SliceB & ...`).
3. Viet tung slice voi `StateCreator<XxxStore, [], [], SliceX>`.
4. Compose trong file root, boc middleware ngoai cung.
5. Map snapshot fields neu co undo/redo — verify khong dinh field khong nen track (xem `docs/do-not-touch.md`).
6. Update `src/stores/zustand.ts` re-export neu can dung tu nhieu noi.
7. Refactor consumer sang selector field-by-field + `useShallow` cho moi cap field > 1.

## References

- [Zustand slices pattern](https://zustand.docs.pmnd.rs/guides/slices-pattern)
- `docs/state-management.md` — chi tiet editor store va `withUndoRedo`
- `docs/state-management-guide.md` — guideline cap cao
- `docs/do-not-touch.md` — vung nhay cam undo/redo, transform, mask
- `rules/konva-react.md` — quy uoc Konva (session stores cho transform modes)
- `rules/custom-hooks.md` — quy uoc hook (khi nao KHONG wrap store)
- `src/stores/middleware/withUndoRedo.ts`
- `src/stores/artworkEditorStore.ts` — candidate de tach slices
