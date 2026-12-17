# Artwork Layer — Thêm Layer Kind Mới

Last updated: 2026-12-14 — v8 (core 3.7.3: kind tu khai bao `shareable`, `input`, `validate`; FE bo cac danh sach theo ten kind)

> **Tu 2026-11-23: moi layer kind MOI la plugin runtime (QuickJS)**, xem `runtime-layer-plugins.md`.
> Checklist duoi day chi con dung cho kind build-time Calendar (ngoai le 2026-12-11, xem `runtime-layer-plugins.md`).
> **Tu core 3.7.2 (2026-12-14), QR, Word Search, Word Cloud la kind built-in cua core**: phan data (schema, engine, bake, paint) nam o core `src/artwork/layers/<kind>/`, FE import `@makeit-pod/core/artwork/layers/<kind>/...`. FE chi con phan UI o `src/layerPlugins/<kind>/ui/`, dang ky trong `BUILTIN_LAYER_UI` (`components/artwork/editor/layers/builtinLayerUI.ts`). Sua engine/bake cua 3 kind nay thi sua o core. Cac vi du ben duoi nhac `data/...` cua 3 kind nay la duong dan trong core.

Checklist bat buoc khi them loai layer moi (vd. QRCode, Barcode, Badge...). Kind moi KHONG sua core:
no la mot layer plugin viet tren `@makeit-pod/core/artwork/plugin/api` (spec: `docs/layer-plugin-spec.md`
cua repo MakeIT-POD/core).

> **Generator (bat buoc dung)**: `pnpm gen:layer --kind=acme.badge` (tuy chon `--type=ACME_BADGE`,
> `--label="Badge"`). Sinh `src/layerPlugins/<kind>/` va them 1 dong vao moi file ghep. Xem
> `scripts/generate-layer.mjs` va `scripts/layerPlugin/scaffold.mjs`.

## Nguyen tac

- **Hai file ghep, moi kind 1 dong moi file**:
  - Du lieu: `src/lib/artwork/layerSet.ts` — `createLayerSet({ ...BUILTIN_LAYERS, '<kind>': definition })`,
    va `artworkLayerServices` neu kind khai bao bake service (`LayerServicesMap`).
  - UI: `src/components/artwork/editor/layerKinds.ts` — `createLayerUISet(artworkLayerSet, { ...BUILTIN_LAYER_UI, '<kind>': ui })`.
  - `satisfies` bao loi compile khi mot kind trong `ArtworkLayerKindMap` thieu UI hoac service.
- **Khong code rieng theo kind ngoai plugin**: canvas (`layerUIOf` → `CanvasItem`), panel (`PropertyPanel`),
  menu Element (`insert`), cay layer (`icon`, `label`) deu doc tu `layerUI`. KHONG them `case`/`if` theo kind.
- **Khong slice rieng trong store**: sua layer bang command thuan (layer vao, layer ra) qua
  `updateLayer(layoutId, layerId, command)`; them layer bang `addLayer(layoutId, layer)`. Ca hai di qua
  undo/redo nhu cac action khac.
- **Ten kind**: kind cua team ben ngoai co namespace `<vendor>.<name>` (vd `acme.badge`); `type` va
  `idPrefix` mang theo namespace do. KHONG doi kind da luu (layer cu thanh kind la).
- **Kind la** (`ArtworkUnknownKindLayer`, app khong co plugin): khong ve, khong chon, luu lai nguyen ven.

## Plugin gom nhung gi

`src/layerPlugins/<kind>/`

- `data/` — CHI import `@makeit-pod/core/artwork/plugin/api` (de sau nay tach thanh package cho render server):
  - `schema.ts` — kieu layer + guard `isArtworkXxxLayer`, va `declare module '@makeit-pod/core/artwork/plugin/kinds'`
    them kind vao `ArtworkLayerKindMap` (tu do `SelectableArtworkLayer`, `ArtworkLayerKind`, `DraggableLayerKind`
    tu dong co kind moi).
  - `defaults.ts` — `createDefaultXxxLayer` (id qua `generateLayerId(idPrefix)`).
  - `definition.ts` — `ArtworkLayerPluginDefinition`: `apiVersion`, `isLayer`, `extraComparatorFields`,
    `fromApi` (layer backend → layer editor), `toApi` (phan rieng cua `config`; core tu ghi khung, name, id,
    hidden/locked, marker; KHONG ghi `elementType`/`personalization`), `load` (baker, nap luoi).
  - `bake.ts` — `LayerBaker`: layer → RenderSpec node, ve giong canvas item.
- `ui/`:
  - `ArtworkXxxCanvasItem.tsx` — dung `ArtworkLayerFrame` (chon, keo, resize, xoay giong cac kind khac).
  - `XxxPropertyPanel.tsx` — doc layer qua `useSelectedLayer('<kind>')`, sua qua `updateLayer` + command thuan.
  - `index.ts` — `ArtworkLayerUI<'<kind>'>`: `label`, `icon`, `CanvasItem`, `PropertyPanel`, `insert`
    (`group: 'element'`, `order` (vi tri trong menu Element, nho truoc), `menuLabel?`, `card`,
    `create(board, placement, template?)`, `preload?`), `listIcon?` (`{ Icon, box }`: icon trong Layers panel,
    mac dinh `icon`), `thumbnail?` (`{ content(layer), load(layer) }`: thumbnail Layers panel tu baked content).
- `__tests__/plugin.test.ts` — `checkLayerPlugin` (round trip luu/tai, bake hop le) va `checkPluginImports`.

## Buoc thuc hien

1. `pnpm gen:layer --kind=<kind>` → plugin + 2 dong ghep (placeholder: hop mau xam co the doi mau).
2. Viet schema that, `fromApi`/`toApi` tuong ung, baker va canvas item ve cung mot hinh.
3. Panel: cac control cua kind, moi thay doi la mot command thuan qua `updateLayer`.
4. Neu kind can du lieu luc ve (catalog, font...): `insert.preload` de nap truoc khi mo menu; bake service
   khai bao trong `LayerServicesMap` (augment `plugin/kinds`) va cap trong `artworkLayerServices`.
5. Render server: be-editor phai ghep cung definition vao layer set cua no.

## Verify

- `pnpm typecheck` — `satisfies` o hai file ghep pass.
- `pnpm lint` — 0 error/warning/info.
- `pnpm test src/layerPlugins/<kind>` — contract test pass.
- Manual: them tu menu Element → keo → resize → sua trong panel → undo/redo → luu, tai lai → export.

## Vi du tham chieu

- Vi du 1: QR (`src/layerPlugins/qrcode/`).
- Vi du 2: Word Search (`src/layerPlugins/wordsearch/`). Di theo dung checklist tren, khac QR o cac diem sau:

| Diem | Word Search |
|---|---|
| Template | Co preset: `data/templates.ts` (`findWordsearchTemplate`), luoi chon `ui/WordsearchTemplateGrid.tsx`, panel insert `ui/WordsearchInsertPanel.tsx` |
| Personalize | Buyer nhap danh sach tu: `isPersonalizableWordsearchLayer` trong `src/lib/personalization/designElements.ts` |
| Chia se | `shareable: { fields: ['wordsearch', 'opacity'] }` trong definition (core): xem muc "Shareable" |
| Asset lon | Brush highlight nap dong: xem muc "Asset lon" |

- Vi du 3: Word Cloud (`src/layerPlugins/wordcloud/`). Khac Word Search o cac diem sau:

| Diem | Word Cloud |
|---|---|
| Engine | Deterministic (seeded RNG, grid 200x200 tren board 500, khong `Math.random`/`Date` trong `data/`); chay trong worker rieng `ui/layout/wordcloud-layout.worker.ts` (khong phai bake worker cua runtime plugin), fallback main thread |
| Luu tru | Config + `seed` + snapshot `layout` (`inputsHash`, `board`, `placements`); hash lech → bake tinh lai tu seed |
| Template | `data/templates.ts` (10 template Figma, co `minSize`/`maxSize`/`maxWords` rieng) + 6 shape chi template co (`WcTemplateShape`); thumbnail la anh tile Figma tinh `public/images/artwork/wordcloud/templates/<id>.webp` (`wordcloudTemplateThumb`); hover prebake o `ui/prebakeWordcloudTemplate.ts` |
| Personalize | 1 `BASELINE.text`: dong 1 main words (toi da 3, noi bang `|`, `-` khi khong co), cac dong sau other words (`data/personalization.ts` `encodeBuyerWords`/`decodeBuyerWords`); storefront phai encode giong |
| Chia se | `shareable: { fields: ['wordcloud', 'opacity'] }` trong definition (core) |
| Gioi han | FE-only: be-editor/render server chua dang ky `WORD_CLOUD` (Save tren dev API tra 422) |

Phan dung chung (dung lai, khong copy): `panels/shared/templateInsert/*` (insert panel + grid template), `panels/shared/tilePicker/TilePickerSection` (+ `useTilePickerGroup`: 1 picker mo / layer, key `makeit_recent_<plugin>_<group>`; `enumTileOptions`), `panels/shared/MixColorList`, `BackgroundColorSection`, `PanelInlineError`, `GenerateButton`, `useWordTagDraft` + `WordTagField` (o nhap tag tu; plugin chi dua `WordTagPolicy`), `personalize/PersonalizeToggleTab`, `buyerPreview/BuyerPreviewFloatingFrame`, `buyerPreview/BuyerPreviewRulesList`, `toolbars/shared/PluginLayerToolbar`; hooks `useSelectedLayerApply`, `useBakedLayerContent`, `useContainFitContentRenderer` (ca 3 kind dung chung). Engine dung chung o core `src/artwork/engines/layerKit/` (export qua `@makeit-pod/core/artwork/plugin/api`): `seeded-random`, `unit-path`, `path-flatten`, `path-math`, `shape-icon.enum` + `shape-icon-paths` (Word Search re-export `WsShape`), `DEFAULT_MIX_COLORS` (`color-mode`). Anh huong khi sua: `seeded-random` / `unit-path` / `path-flatten` / `shape-icon-*` = doi layout da luu cua ca 2; `path-math` = doi pixel; `DEFAULT_MIX_COLORS` = chi mac dinh cua layer moi.

Phan dung chung giua cac layer plugin: core `engines/layerKit/` + `bake/layerKit/render-nodes`, export qua `@makeit-pod/core/artwork/plugin/api` (`parse-helpers`: `hexColor`, `hexColorList`, `asRecord`, `oneOf`; `color-mode`: enum `ColorMode` + `cycleColor`; `render-nodes`: `pathNode`, `rectPath`, `backgroundNode`, `layerGroupNode`, `contentGroupNode`) va `src/layerPlugins/shared/ui/SingleMixColorField` (Single | Mix + mau).

### Tham so `template` (tuy chon)

| Noi | Chu ky |
|---|---|
| `ElementInsertPanelProps.onAdd` (`src/components/artwork/editor/layers/layerUI.ts`) | `(template?: string) => void` |
| `ArtworkLayerUI.insert.create` | `(board, placement, template?: string)` |
| `handleSelectElement` (`src/hooks/artwork/editor/useArtworkElementPlacement.ts`) | `(type, template?)`, truyen xuong `create` |

- Kind khong co template bo qua tham so (QR, text...).
- Panel insert dung `TemplateInsertPanel` (nut CTA tu goi `onAdd()` khong tham so). Neu tu viet nut, `onPress` PHAI goi `() => onAdd()`, khong truyen `onAdd` thang: press event se roi vao `template`.
- Grid template goi `onSelect(templateId)` voi id chuoi, nen truyen thang `onAdd` duoc.
- Id template khong ton tai, hoac preset khong ap duoc (`result.error`): tra ve layer mac dinh, khong bao loi.

### Shareable (chia se layer)

- Kind tu khai bao trong definition (core 3.7.3): `shareable: { fields, when? }`.
  - `fields`: cac field cua layer copy sang twin cung `sharedLayerId` moi lan sua (vd `['calendar', 'opacity']`). Vi tri, size, rotation, flip giu rieng tung layout. Kind ma core tu dong bo qua `config` (text, starmap, crossword) de `fields: []`.
  - `when(layer)`: chi layer thoa moi duoc chia se (image/vector: chi dynamic/placeholder).
- FE khong co danh sach rieng: `isShareableArtworkLayer` (`src/lib/artwork/layerSet.ts`) goi `isShareableLayer` cua core; `setLayersShared` (store) goi `setLayersSharedInLayoutItems`; `updateLayer` (`src/stores/artwork/commonLayerSlice.ts`) goi `syncSharedLayerFields`.
- Toolbar cua plugin dung `PluginLayerToolbar` (`src/components/artwork/editor/toolbars/shared/`), da render `SharedLayerActionButton` (props `isSharedLayer`, `onCreateShareLayer`, `onDetachShareLayer` tu `LayerToolbarProps`).
- Them kind shareable moi: khai bao `shareable` trong definition + nut share trong toolbar.

### Wiring personalize (kind co the personalize)

Wiring personalize da generic (theo `definition.personalization` va `ArtworkLayerUI.personalize.BuyerPreview`): khong con sua `designElements.ts`, `useArtworkPersonalizeMode.ts`, `ArtworkRightPropertyPanels.tsx`, `resolvePreviewLayers.ts`. Kind moi chi can:

1. `data/personalization.ts` (`LayerPersonalization`), gan vao `definition.personalization`.
2. `ui/index.ts`: `personalize: { BuyerPreview }` (boc trong `BuyerPreviewFloatingFrame`).
3. Option buyer nhap chu co cau truc: khai bao `input` tren option `TEXT_INPUT` (`WORD_LIST` voi `groups`, hoac `URL`) va `validate` trong `LayerPersonalization`. Trang campaign tu chon field chung theo `input` (`src/components/campaign/option-sets/preview/fields/layerOptionFields.ts`: `WordListOptionField`, `UrlOptionField`) va kiem tra qua `validatePersonalization`; KHONG viet field campaign rieng cho kind.
4. Icon trong Layers panel: `listIcon` trong `ui/index.ts` (khong sua `layerTypeIcons.tsx`, file do chi cho kind built-in).

Test `src/components/artwork/editor/__tests__/layerPluginBoundary.test.ts` chan code dung chung import hoac ghi ten kind trong `src/layerPlugins/` (tru cac file ghep).

### Asset lon (brush, path)

- Moi asset lon (100KB+) nap bang `import()` dong theo tung item, qua map loader `WORDSEARCH_BRUSH_LOADERS` (core `src/artwork/layers/wordsearch/engine/brush-paths/index.ts`). Khong import tinh tu UI, de khong keo vao main bundle.

- Vi du 4: Calendar (`src/layerPlugins/calendar/`). Mot kind `calendar` (`CALENDAR`), moi layer la 1 thanh phan (`component`: weekday, day, month, year, grid) voi ngay rieng (`date` `YYYY-MM-DD`). Engine ngay thuan so (`data/engine/calendar-date.ts`, khong dung `Date`). Bake trong box cua layer (co chu Auto theo box) nen cache key gom width/height. Phase 1: chua co template/Group, personalize (DATE_PICKER) va upload checkmark.

### Gioi han FE-only

- `be-editor` va render server chua biet kind `calendar`: export server-side CHUA ho tro. QR, Word Search, Word Cloud da co trong `BUILTIN_LAYERS` cua core tu 3.7.2, render server bake duoc khi nang core.
