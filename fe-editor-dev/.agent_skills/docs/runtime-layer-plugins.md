# Runtime Layer Plugins (QuickJS) trong editor

Last updated: 2026-12-11 — v7 (ngoai le build-time: Word Cloud, Calendar)

Spec: `docs/layer-plugin-runtime-spec.md` cua repo core (muc 6 la phan cua fe-editor). Huong dan
viet plugin: `docs/layer-plugin-runtime-guide.md` cua core.

## Khi nao doc

- Sua bat ky file nao trong `src/lib/artwork/runtimePlugins/` hoac
  `src/components/artwork/editor/layers/runtimePlugin/`.
- Sua `src/lib/artwork/layerSet.ts`, `layerUIOf`, luong load artwork (`useArtworkDocument`) hoac
  bat ky cho nao doc artwork response thanh pages (`responseToPages`).

## Nguyen tac

- **Kind moi = plugin runtime.** Kind co san trong core va plugin build-time dang co (QR, Word
  Search, Word Cloud) giu native. KHONG them kind build-time moi (xem `artwork-layer-checklist.md`).
  Ngoai le da duyet (2026-12-02): Word Cloud (`src/layerPlugins/wordcloud/`) — panel runtime
  QuickJS tu sinh tu `propsSchema`, khong chua duoc tag input, picker shape/direction, buyer
  preview; chi ap dung cho wordcloud (plan `plans/261202-2112-wordcloud-layer-plugin/`).
  Ngoai le da duyet (2026-12-11): Calendar (`src/layerPlugins/calendar/`) — date picker, bang
  Choose checkmark, Ungroup dong bo ngay cho template (phase sau) khong lam duoc bang panel runtime.
- **Code plugin khong tin cay.** No chay trong QuickJS (core `plugin/runtime/quickjs`), chi nhan
  props/frame va ket qua do chu/anh. Editor KHONG import code plugin, KHONG co UI rieng cua plugin.
- **Mot UI chung cho moi kind runtime** (`runtimeLayerUIOf`): canvas item, panel sinh tu
  `propsSchema`, menu Element, personalize. KHONG them `case` theo plugin.
- **Moi layer ghim version + sha256.** Mo roi luu KHONG doi version. Chi nang version khi nguoi ban
  sua props lan dau trong panel (`editRuntimeLayerProps` = `withProps(upgrade(layer))`). Keo, xoay,
  resize KHONG nang.

## Luong chinh

| Buoc | File |
| --- | --- |
| Nguon plugin: registry cua backend. `GET /plugins` = plugin cua shop (version moi nhat, hien trong menu), `POST /plugins/resolve` = version ma artwork ghim (`missing` → layer khong doc duoc). Bundle tai tu `bundleUrl` (bat bien), kiem sha256, cache theo sha256; icon tu `iconUrl` (SVG da duoc server lam sach). Request co gioi han 10 s | `runtimePlugins/source.ts` (`runtimePluginApi`) |
| Nap version vao sandbox, 1 kind cau noi / plugin, cai vao layer set | `runtimePlugins/registry.ts` |
| Layer set "song": `artworkLayerSet` la 1 object co dinh doc set hien tai; `installRuntimeLayerKinds` dung lai set | `lib/artwork/layerSet.ts` |
| Nap moi version artwork ghim TRUOC khi doc artwork (`fromApi` dong bo) | `runtimePlugins/prepare.ts`, `useArtworkDocument`, `useArtworkTextureUrl`, `useArtworkPreviewSources` |
| Bake: chi lenh `bake` cua plugin chay trong Web Worker (moi luc 1 bake, hang doi o client, gio tinh tu luc bake bat dau; qua gio chi bake do loi, worker duoc thay); core `bakeRuntimePluginLayer` chay 2 luot (luot 1 tren context nhap de lay tham so, luot 2 voi ket qua worker) | `runtimePlugins/bakeLayer.ts`, `bakeWorkerClient.ts`, `bake.worker.ts`, `bakeWorkerHost.ts` |
| Canvas: bake → bitmap → Konva image; resize thi co gian bitmap, bake lai khi kich thuoc/props doi. Anh plugin xin ma chua biet kich thuoc thi nap roi bake lai; chi cache bake day du, bake thieu anh duoc bake lai khi editor biet them URL | `layers/runtimePlugin/RuntimePluginCanvasItem.tsx`, `useRuntimeLayerContent.ts`, `runtimePlugins/content.ts` |
| Panel tu `propsSchema` + widget `x-makeit` (color, fontFamily, patternImage, artworkAsset); mang chi hien thi | `layers/runtimePlugin/panel/` |
| Anh cua plugin: `assetUrl` chi tra URL media cua app (`NEXT_PUBLIC_MEDIA_BASE_URLS`, `isMediaHostUrl`) lay tu field `patternImage` cua schema layer ghim, upload cua artwork (lay khi mo artwork, `artworkAssets.ts`), hoac duong dan session cua buyer preview | `runtimePlugins/assetUrls.ts`, `artworkAssets.ts` |
| Layer khong doc duoc (thieu version, sai sha256): giu nguyen khi luu, placeholder tren canvas, ten trong layer panel, toast khi mo | `runtimePlugins/unreadable.ts`, `UnreadableRuntimeLayer.tsx` |

## Quy tac bat buoc

- **Plugin khong duoc lam editor goi ra ngoai.** Props mot phan do plugin tu viet (defaults,
  `migrate`, `personalization.apply`): KHONG doc URL tu chuoi bat ky trong props, chi tu field
  `patternImage`, va chi URL nam duoi `NEXT_PUBLIC_MEDIA_BASE_URLS` (vd
  `https://s3.makeitpod.net/editor/media/`). Chua cau hinh thi lui ve origin cua
  `NEXT_PUBLIC_IMAGE_DOMAINS`, tru origin cua chinh app (request cung origin mang cookie).
- **Request plugin co gioi han 10 s** (`source.ts`); qua han = version loi, layer thanh khong
  doc duoc. Artwork khong bao gio cho mai.
- **Hook cua plugin (sandbox) chi chay khi pin/props/kich thuoc doi**, khong theo object layer
  (keo layer doi object moi frame).
- **Nguoi ban tat personalize → layer khong co option nao.** Cong tac nam trong `props` (ten do
  plugin tu dat), be-editor chi doc `config.optionPlan`, nen core (>= 3.7.0-draft.3) tra
  `options = []` khi `enabled` la `false`, ke ca `BASELINE`: khong ghi plan, backend khong sinh
  option. UI biet "dang tat" qua `enabled`, KHONG qua danh sach option rong (tab Personalize).

- **Plugin shop da tat** van duoc tao kind tu version layer ghim (version moi nhat ghim lam
  current) de mo/ve/bake/sua, chi KHONG hien trong menu Element (giong render server).
- **QuickJS wasm** nap tu `/vendor/quickjs/emscripten-module-<version>.wasm` (worker turbopack chay
  tu `blob:` URL, khong phan giai duoc URL tuong doi cua bundler). Nang
  `@jitl/quickjs-wasmfile-release-sync` → chay `node scripts/runtime-plugins/copy-quickjs-wasm.mjs`
  va sua `QUICKJS_WASM_PATH`; test `quickjsModule.test.ts` bao khi lech.
- `quickjs-emscripten-core` va `@jitl/quickjs-wasmfile-release-sync` ghim DUNG version core yeu cau
  (hien `0.32.0`): editor va render server phai tinh ra cung so.
- Chuoi tu manifest/props chi render dang text React, KHONG `dangerouslySetInnerHTML`.
- Editor KHONG kem plugin mau nao. Test dung plugin mau sinh trong bo nho:
  `runtimePlugins/__tests__/samplePlugins.ts` (`acme.badge` 1.0.0/1.1.0 cua core, option
  `TEXT_INPUT`; `acme.photo-frame` 1.0.0, option `IMAGE_UPLOAD`; `fixtureFetch` phuc vu chung
  nhu nguon plugin tinh).
- **Anh nguoi mua upload trong buyer preview** la `blob:` URL, core khong ve (khong phai file da
  luu). Editor do anh (`loadImageSize`, cache lai cho `imageSize`), dua cho plugin duoi duong dan
  session `media/session/sN` (`sessionSourceAlias`); `runtimeAssetUrl` chi tra duong dan session do
  editor cap, va `bakeLayerContent` nap lai blob (`sessionSourceUrl`).

## Chay thu

Upload mot plugin cho shop o trang `/plugins` (nut Upload version; hoac goi thang
`POST /plugins/versions`, bundle + icon stage bang `POST /upload/presign`, kind `plugin_bundle` /
`plugin_icon`), roi mo (reload) editor: plugin hien trong menu Element (More). Registry doc
`GET /plugins` mot lan moi session (`ensureEnabledRuntimePlugins`), nen editor dang mo khong thay
version vua upload cho toi khi reload. Build plugin bang CLI cua core (`makeit-plugin`, xem
`docs/layer-plugin-runtime-guide.md` cua core).

## Chua lam / phu thuoc

- Storefront va service render file in: cau hoi mo cua #704.
- Buyer preview mo phong `TEXT_INPUT` va `IMAGE_UPLOAD`; `VECTOR_UPLOAD` chua (duong dan session
  khong co duoi file nen khong biet la SVG), `IMAGE_SWATCH` cung chua.
- Field `artworkAsset`: URL cua asset chi biet sau khi panel liet ke asset cua artwork.
