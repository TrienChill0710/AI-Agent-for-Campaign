# Agent Skills Index

Last updated: 2026-11-27

Day la **entrypoint duy nhat** cho agent khi can doc tai lieu trong `.agent_skills/`.

## Muc do uu tien doc

- `must-read`: bat buoc doc truoc khi code trong scope lien quan.
- `contextual`: chi doc khi task dung den domain do.
- `legacy`: tai lieu cu, chi dung de doi chieu hanh vi lich su.

## Core Docs (`.agent_skills/docs/`)

| Priority | File | Muc dich | Khi nao doc |
| --- | --- | --- | --- |
| `must-read` | `docs/onboarding.md` | Tong quan app, user flow, tech stack, cau truc thu muc, store chinh, 3 task dau tien | Moi vao project, bat dau session dau tien |
| `must-read` | [MakeIT-POD/core `docs/ARCHITECTURE.md`](https://github.com/MakeIT-POD/core/blob/main/docs/ARCHITECTURE.md) (clone repo core canh fe-editor: `../core/docs/ARCHITECTURE.md`) | Package `@makeit-pod/core` (repo rieng, cai tu GitHub Packages): quy tac thuan TS, chieu phu thuoc giua domain va ben trong `artwork/`, khi nao code nam trong `engines/`, dinh nghia tung folder, code moi dat o dau, cac diem inject dependency | Truoc khi them/sua logic nghiep vu design (layer, command, tinh toan, serialization, mockup, personalization) |
| `must-read` | `docs/protected-areas.md` | Vung cam khong duoc pha vo + checklist khi bat buoc sua | Truoc khi sua transform, undo/redo, mask, warp, canvas layers, export |
| `must-read` | `docs/state-management.md` | Chi tiet store, shared types, undo/redo, artwork layer slices (common + per-type), checklist them layer kind moi | Sua `src/stores/`, selector, history, them layer kind |
| `must-read` | `docs/canvas-architecture.md` | Konva hooks, layers, export flow | Sua canvas/editor render/export |
| `must-read` | `docs/component-structure.md` | Mapping component editor + Artwork Editor View + Assets Library + trang Plugins | Sua ContextMenu, panels, layers, `ArtworkEditorView` / `src/components/artwork/editor/`, hooks `src/hooks/artwork/`; man Assets (`src/components/assets/`, `src/views/assets/`, card/selection/delete dung chung); trang `/plugins` (`src/components/plugins/`, `src/views/plugins/`) |
| `contextual` | `docs/runtime-layer-plugins.md` | Layer plugin runtime (QuickJS): nguon plugin, layer set song, nap version truoc khi load artwork, bake trong Web Worker, canvas/panel/menu chung, layer khong doc duoc | Sua `src/lib/artwork/runtimePlugins/`, `layers/runtimePlugin/`, `layerSet.ts`, luong load artwork; them layer kind moi |
| `contextual` | `docs/artwork-layer-checklist.md` | Checklist buoc thuc hien khi them layer kind moi | Them layer kind moi (QRCode, Barcode, Shape...) |
| `contextual` | `docs/artwork-selection-transform.md` | Tang tuong tac artwork editor: selection, property panel routing, chrome, rotate (effective vs local), resize, toolbar, group/object drill-in, text nested | Sua selection/chrome/rotate/resize/group/object/toolbar; them layer kind moi (phan render/tuong tac) |
| `contextual` | `docs/artwork-floating-toolbar.md` | Floating toolbar chung cho artwork layer: shell, anchor rotation-aware, live drag follow, camera scaling, them toolbar moi | Sua/vi tri toolbar; them toolbar cho layer kind moi; drag-follow behavior |
| `contextual` | `docs/print-area-node.md` | Print area rendering/transform | Sua `PrintAreaNode.tsx` |
| `contextual` | `docs/print-area-effect-pipeline.md` | Lop render effect dung chung editor + campaign: sizing, texture key, renderer lifecycle; rule khong import store va khong hop nhat execution model | Sua `lib/editor/printAreaEffect/`, `hooks/editor/printAreaEffect/`, `useCampaignArtworkEffect`; them effect kind moi |
| `contextual` | `docs/warp-architecture.md` | Warp state/render/persistence | Sua warp mode/save-load |
| `contextual` | `docs/tailwind-content-scan.md` | Tailwind v4 content scan pitfall | Build vo voi loi `font: var(...)` / `property: value` |

## Rules (`.agent_skills/rules/`)

| Priority | File | Muc dich | Khi nao doc |
| --- | --- | --- | --- |
| `must-read` | `rules/zustand.md` | Quy uoc Zustand: slices pattern, selector, `useShallow`, vi tri file | Tao/tach store, sua selector, gan undo/redo cho store moi |
| `must-read` | `rules/konva-react.md` | Quy uoc `react-konva`/`konva`: layer, ref, imperative sync, export | Them/sua node/overlay/transform mode tren Stage |
| `must-read` | `rules/custom-hooks.md` | Quy uoc custom hook: vi tri, naming, return shape, side-effect, single-instance | Tao hook moi, tach logic component, sua effect/subscription |
| `must-read` | `rules/unit-testing.md` | Quy uoc unit test (Vitest) dang DO/DON'T + WHY: moi truong, vi tri `__tests__/`, test hanh vi, undo-redo, co lap, coverage scope | Them/sua/fix unit tests, tang coverage |
| `must-read` | `rules/perf-profiling.md` | Quy uoc do hieu nang: dung `textEngine/utils/perf.ts` (`__textPerf`), do bang so truoc khi sua, instrumentation tam thoi go truoc merge | User bao lag/giat/cham; truoc khi toi uu render/canvas/store |
| `must-read` | `rules/lazy-load-heavy-routes.md` | Quy uoc lazy-load route nang: `dynamic` + `ssr:false` o ranh gioi page -> client loader -> view, tach o diem vao, dung `FullscreenLoader`, verify bang First Load JS | Tao/sua route mount editor/canvas nang (Konva/Pixi/Mapbox); route lan dau lau |
| `must-read` | `rules/validation.md` | Quy uoc validate data nhap lieu (file, form, input): dung `createFileValidator` + `src/utils/fileValidation.util.ts`, khong duplicate logic o moi modal | Tao/sua modal upload, file picker, drag-drop zone, hook xu ly upload, form validation |

## Workflows (`.agent_skills/workflows/`)

| Priority | File | Muc dich | Khi nao doc |
| --- | --- | --- | --- |
| `must-read` | `workflows/konva-property-sync.md` | Sync PropertiesPanel <-> Canvas | Sua transform/flip/rotation sync |
| `must-read` | `workflows/masked-artwork-fidelity.md` | Fidelity editor/preview/export | Sua masked artwork |
| `must-read` | `workflows/print-area-toolbar-positioning.md` | Quy uoc vi tri toolbar print area | Sua toolbar positioning |
| `contextual` | `workflows/artwork-placement-fill.md` | Fill/Fit va artwork placement | Sua positioning artwork |

## Luu y quan trong

- Store chinh cua mockup editor la `useMockupEditorStore` tai `src/stores/mockup/mockupEditorStore.ts` (khong con `useEditorStore` / `src/stores/editor/`).
- Warp text da tich hop vao artwork editor. Code nam o `@makeit-pod/core/artwork/layers/text/warp/` (definition/registry/applyWarp; geometry/math/presets/payload types thuan o `warp/engine/`), `src/lib/artwork/warpText/` (drag state, do text bang Konva), `src/hooks/artwork/editor/warpText/`, `src/components/artwork/editor/layers/specialText/`. Khong con demo route `/warp-text-demo`.