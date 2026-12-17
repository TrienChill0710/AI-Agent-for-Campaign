# Adding a text warp type (Special Text)

A warp type is how a text layer bends (`warp.type` in saved artworks: `circle`, `distort`,
`wave`, `wrap`, or a plugin's `<vendor>.<name>`). There are two ways to add one:

- **A warp plugin in this repo (the usual way).** No core change: a definition written on
  `@makeit-pod/core/artwork/plugin/api` plus its editor UI, composed with one line in each of
  two files. See "Warp plugin" below.
- **A built-in warp in core.** Only for a warp every app must have: steps 1–4 below happen in
  the core repository ([MakeIT-POD/core](https://github.com/MakeIT-POD/core)), then a core
  release, a version bump here, and its UI in `BUILTIN_TEXT_WARP_UI`.

## Warp plugin

`src/textWarpPlugins/<vendor>.<name>/`, like the test fixture `acme.bulge`:

- `data/schema.ts`: the payload type, and `declare module '@makeit-pod/core/artwork/plugin/kinds'`
  adding it to `TextWarpPayloadMap`.
- `data/definition.ts`: a `TextWarpPluginDefinition` (`apiVersion: PLUGIN_API_VERSION`,
  `insertion`, `normalize`, `apply`, `planResize`, and exactly one frame model, see step 2).
  Imports core only through `plugin/api`.
- `ui/index.ts`: an `ArtworkTextWarpUI` (`components/artwork/editor/textWarps/textWarpUI.ts`):
  `label` and `Icon` (the Special Text button), optional `EffectSection` (its controls in
  the Design tab; edit through `updateTextWarp`, commit on slider end), optional `panel`
  (`style`: `font-only` by default; `withPattern`: on by default), optional `editModel`.
- `__tests__/plugin.test.ts`: `checkTextWarpPlugin(definition, { fontEngine })` and
  `checkPluginImports` (see the fixture).

Compose it with one line in each file:

- `src/lib/artwork/layerSet.ts`: `textWarps: { ...BUILTIN_TEXT_WARPS, '<type>': definition }`.
- `src/components/artwork/editor/textWarpKinds.ts`: `'<type>': ui`. The app throws at startup
  (and `textWarps/__tests__/textWarpKinds.test.ts` fails) when a composed warp has no UI.

What the editor then does with no code naming the warp:

| Area | From |
| --- | --- |
| Special Text button | `textWarpUI` order (built-ins first), `addSpecialText(type)` → `definition.insertion` |
| Drawing | `warpStrategyFor(type)` → `definition.apply` (no drag fast path) |
| Frame, hit area | envelope frame: measured ink, origin at (x, y + font / 2) as core bakes it; payload frame: `definition.frameSize` |
| Typing | `editModelOf(type)`: envelope → `box` (visible textarea), payload → `live` (hidden textarea, writes on each key) |
| Resize | corner handles, W/H inputs and multi-select W/H → `definition.planResize` |
| Design tab | `EffectSection`, `panel` |

Not available to a plugin (built-in only): knot handles and transform modes, the mesh
toolbar, live mesh-resize previews, uploaded shapes, circle's arc caret.

Tests that need a plugin composed mock both sets:
`@/lib/artwork/layerSet` with `textWarpPlugins/__tests__/pluginWarpsLayerSet` and
`@/components/artwork/editor/textWarpKinds` with `pluginWarpsUI` (see
`acme.bulge/__tests__/lifecycle.test.tsx`).

**Render server.** be-editor does not render artworks yet. When it does, its layer set must
compose the same `textWarps` as `src/lib/artwork/layerSet.ts`: a text layer whose warp type
the set lacks is kept on save but omitted from a bake (core `docs/layer-plugin-spec.md` §8).

## 1. Scaffold (in the core repo)

```bash
pnpm gen:warp --type=bulge                   # envelope frame (default)
pnpm gen:warp --type=badge --frame=payload   # payload frame
```

`scripts/generate-text-warp.mjs` adds the payload to `TextWarpPayloadMap`
(`src/artwork/layers/text/warp/engine/types.ts`), creates `layers/text/warp/engine/<type>/` (defaults, geometry
stub) and `layers/text/warp/<type>/` (normalize, definition), and registers it in
`layers/text/warp/registry.ts`. The result typechecks in core and passes the contract test
with the text unbent. Saved artworks need no backend change: the text config is free-form.

## 2. Pick the frame model

`TextWarpDefinition` (`layers/text/warp/types.ts`) has two frame models; a definition uses
exactly one (the contract test checks it):

| Model | Like | Hooks | Meaning |
| --- | --- | --- | --- |
| Envelope | distort, wave, wrap | `envelopeBounds`, `scalePayload` | The frame follows the warped ink; the ink starts `font/2` below the payload origin. Resizing scales the payload. |
| Payload | circle | `frameSize`, `fitToBox`, `framePadding` | The frame is a box the payload defines. Resizing re-fits text and font into the new box. |

Every definition also has `insertion` (Special Text box aspect, `buildWarp`, font ratio),
`normalize` (saved data → payload, defaults for anything missing), `apply` (bend the glyphs),
`planResize` (direct resize of the box) and optionally `persist` (drop editor-only state
such as `mode: 'transform'`), `defaultFontSize` and `shape` (text flowed into an outline,
as wrap's uploaded shape).

## 3. Write the geometry

`layers/text/warp/engine/<type>/` is pure geometry: it takes `TextGeometry` (positioned glyph
paths from `engines/text`) and returns it bent, with `bounds` recomputed. It imports only
`engines/`, `shared` and the warp engine itself: not the text layer (`schema`, `warp/registry`,
definitions), the store, the DOM or Konva (Biome enforces the last three for core). Reuse
`warp/engine/envelopeGeometryWarp` (warp paths through top/bottom curves),
`envelopeMath`, `curveMath` and `knotEditMath` where they fit.

Because baking (`layers/text/bake.ts`) and the editor both call the definition, the
render server draws the new warp as soon as `apply` is right.

## 4. Check the core

```bash
pnpm vitest run src/artwork/layers/text/warp   # in the core repo
```

`__tests__/registry.test.ts` runs every registered type: insertion builds its own type,
save → reload keeps the payload, one frame model, every glyph is warped, resize keeps the
type. Add golden RenderSpec cases for the new warp in `layers/text/__tests__` when the
geometry is done.

Release core (bump `version`, tag `v<version>`, see its README) and update `@makeit-pod/core`
here. While working on both, `pnpm link ../core` in fe-editor uses the local checkout.

## 5. Editor (a built-in warp)

Add its UI to `BUILTIN_TEXT_WARP_UI` (`components/artwork/editor/textWarps/builtinTextWarpUI.ts`,
key order = button order; TypeScript requires it). Everything in "Warp plugin" then applies.
A built-in warp may also have what plugins do not: its own strategy in
`layers/textRender/warpStrategies.ts` (drag fast paths), handles and transform modes
(`layers/specialText/*HandlesOverlay.tsx`, `hooks/.../warpText/use*TransformMode.ts`,
`toolbars/text/ArtworkMeshWarpToolbar.tsx`), a live resize preview
(`hooks/.../warpText/useMeshResize.ts`) and type-specific panel/resize code
(`panels/text/TransformSection.tsx`, `panels/multi/warpResizeEdit.ts`).

Paths without a prefix are under `src/components/artwork/editor/`.
