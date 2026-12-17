# Onboarding

Last updated: 2026-06-30

Doc dau tien de doc khi moi vao project. Cho agent hoac dev moi hieu app lam gi, chay nhu the nao, dung gi, va bat dau tu dau.

## App lam gi

Next.js mockup editor: user upload anh mockup san pham (ao, coc, tat...), them print area len mockup, upload artwork vao print area, dieu chinh transform/skew/perspective/warp, xong thi save hoac export preview.

2 editor chinh:
- **Mockup editor** (`/mockup/editor`) — edit 1 mockup: canvas Konva, print area, mockup image, background, mask, warp mesh, skew/perspective.
- **Artwork editor** (`/artwork/editor`) — canvas-based multi-layout editor (Figma-like board grid): tao layout, warp text (circle/distort/wave/wrap), text engine, star map, crossword.

## User flow chinh (mockup editor)

```
Home → chon mockup templates → CreateMockupModal → /mockup/editor
  → CenterCanvas: mockup image + print areas (drag/resize/rotate)
  → RightPanel: PropertiesPanel (transform, appearance, artwork placement, mask)
  → LeftPanel: LayersPanel (selection, ordering, lock/visibility, context menu)
  → Save: mockupControllerCreate hoac mockupControllerUpdate
```

## Tech stack

| Layer | Tool |
|---|---|
| Framework | Next.js 15 (App Router, Turbopack, RSC + client) |
| UI | React 19, Tailwind v4, react-aria-components, lucide-react |
| Canvas | Konva 10 + react-konva 19, Pixi.js 8 (perspective live renderer) |
| State | Zustand 5 + zundo (undo/redo), react-hook-form |
| Data | TanStack Query 5, openapi-ts generated client (`src/lib/api/`) |
| DnD | @dnd-kit (layer panel nested sort) |
| Testing | Vitest (unit), Playwright (e2e) |
| Lint | Biome |
| Package manager | pnpm 11 (Node >= 22.13; `nvm use 24.15.0`) |

## Cau truc thu muc chinh (`src/`)

| Thu muc | Chua |
|---|---|
| `app/` | Next.js App Router pages. `(auth)/` = login/callback, `(layout)/` = protected routes (mockup, artwork, library, campaign, order) |
| _(package)_ | Logic nghiệp vụ design nằm ở package `@makeit-pod/core` (repo riêng [MakeIT-POD/core](https://github.com/MakeIT-POD/core), cài từ GitHub Packages; import `@makeit-pod/core/<path>`, không barrel). TS thuần, không React/Konva/Next/store/DOM. Domain: `shared/`, `artwork/`, `mockup/`, `personalization/`, `placement/`, `renderSpec/`, painters. Kiến trúc và code mới đặt ở đâu: `docs/ARCHITECTURE.md` của repo core |
| `components/mockup/editor/` | Mockup editor UI: `canvas/`, `nodes/`, `overlays/`, `panels/`, `toolbar/`, `layout/` |
| `components/artwork/editor/` | Artwork editor UI |
| `components/artwork/editor/layers/specialText/` | Warp text handles and overlays (circle/distort/wave/wrap) |
| `components/system/` | Design system (30+ shared components, react-aria wrappers) |
| `hooks/editor/` | Mockup editor hooks (canvas, selection, warp, mask, transform) |
| `hooks/artwork/editor/` | Artwork editor hooks (warpText, textFrame, layout, drag, font) |
| `hooks/mockup/` | Mockup workspace hooks (mockupSelect, revealAnimation) |
| `stores/mockup/` | Mockup editor stores: `mockupEditorStore.ts` (chinh), `mockupWorkspaceStore.ts`, session stores (skew/perspective/warp), `types.ts` |
| `stores/artwork/` | Artwork editor stores (textLayer, starMap, crossword, colorStyle, textStyle, fontRegistry) |
| `stores/middleware/` | `withUndoRedo.ts` — Zustand middleware session-scoped undo/redo |
| `lib/editor/` | Mockup editor logic còn gắn canvas/Konva/store (warp mesh, print area render, perspective Konva space). Phần thuần nằm ở `core/mockup/` |
| `lib/artwork/` | Hạ tầng của artwork editor: gọi API, vẽ canvas/effects, Konva, font loading, DOM/perf, điều phối store, state gắn UI (drag/gesture/viewport). Logic thuần nằm ở `core/artwork/` |
| `lib/api/` | openapi-ts generated client + SDK |
| `types/` | Shared app/UI types theo feature. `editor.types.ts` chỉ còn factory `createDefaultPrintArea` + `ZONE_NAMES`; domain types ở `core/mockup/model/` |
| `views/` | Page-level views (mockup, artwork, library, campaign, order, auth) |

## Store chinh

- **`useMockupEditorStore`** (`src/stores/mockup/mockupEditorStore.ts`) — store chinh cua mockup editor. Dung `withUndoRedo` middleware. Auto-commit debounce 100ms khi snapshot fields thay doi → **khong can goi `commitCanvas()` thu cong**. Undo/redo qua `useMockupEditorStore.getState().undo()/.redo()`.
- **`useMockupWorkspaceStore`** (`src/stores/mockup/mockupWorkspaceStore.ts`) — workspace state (selectedMockups, activeMockupId, mockupCounter).
- **Session stores** (transform modes): `useSkewSessionStore`, `usePerspectiveSessionStore`, `useWarpSessionStore` — undo/redo rieng, commit ve `mockupEditorStore` khi Done.
- **`useTemporalAppStore`** (`src/stores/useTemporalAppStore.ts`) — global undo/redo (zundo, limit 100).
- **`useArtworkEditorStore`** (`src/stores/artworkEditorStore.ts`) — artwork editor store (slices pattern).

## Lenh thuong dung

```bash
nvm use 24.15.0          # bat buoc truoc moi lenh
pnpm dev                 # dev server (Turbopack)
pnpm build:fast          # build khong lint (verify First Load JS)
pnpm test                # vitest run
pnpm test <pattern>      # vitest 1 file
pnpm test:coverage       # vitest + coverage
pnpm lint                # biome check
pnpm typecheck           # tsc --noEmit
pnpm generate-api        # regenerate API client tu openapi schema
```

## 3 task dau tien nen lam de lam quen

1. **Doc `docs/state-management.md` + `docs/component-structure.md`** — hieu store + component tree truoc khi sua gi.
2. **Mo `src/views/mockup/EditorView.tsx`** — day la entry point cua mockup editor, doc de hieu canvas + panels + tabs wired nhu the nao.
3. **Mo `src/stores/mockup/mockupEditorStore.ts`** — doc interface + snapshot fields de hieu state shape. Chu y auto-commit subscribe o cuoi file (dòng ~430-476).

## Doc tiep theo

- `rules/zustand.md` — quy uoc store truoc khi tao/sua store.
- `rules/konva-react.md` — quy uoc Konva truoc khi sua canvas.
- `rules/custom-hooks.md` — quy uoc hook truoc khi tao hook moi.
- `docs/canvas-architecture.md` — chi tiet canvas layers, export flow, gotchas.