# Spec: Bộ warp UI cho Special Text (warp plugin chạy trọn vẹn trong editor)

Trạng thái: **đã triển khai** trên `feat/text-warp-ui` · 2026-10-31 · Tiếp nối #602 (layer UI) và `@makeit-pod/core` 2.0.0

## Mục tiêu

Core 2.0.0 đã mở phần dữ liệu cho warp plugin: một kiểu Special Text mới chỉ cần một
`TextWarpPluginDefinition` ghép vào `createLayerSet({ textWarps })`, và core lo lưu/tải, vẽ
(`apply`), bake, resize (`planResize`), khung (`frameSize`/`envelopeBounds`). Phía editor thì vẫn
viết cứng cho 4 kiểu có sẵn: khoảng 48 file rẽ nhánh theo `warp.type`, và kiểu lạ rơi vào đường
"chữ thường".

Thử với plugin giả `acme.bulge` (envelope frame) cho kết quả:

- **Chạy đúng:** thêm từ menu, vẽ, kéo, undo/redo, lưu và tải lại, bake thumbnail.
- **Hỏng:**
  - lúc gõ chữ không thấy chữ;
  - resize không scale font, cả trên canvas lẫn ô W/H của panel;
  - không có control nào trên panel;
  - nút trong menu phải thêm tay vào `TextPresetPanel`.

**Mục tiêu:** editor có một **bộ warp UI** ghép trong một file, giống `layerUI` của layer kind.
Mỗi warp khai báo phần editor của nó, còn các hành vi chung (sửa chữ, khung, resize) đi theo
frame model của core. Khi đó một warp plugin chạy trọn vẹn trong editor mà không phải sửa
code rẽ nhánh nào.

**Người dùng của tính năng:**
- dev viết warp plugin (team trong hoặc ngoài, đặt tên `<vendor>.<name>`);
- người dùng editor, với 4 kiểu có sẵn không đổi hành vi.

### Giả định (mình tự chọn, sửa nếu sai)

1. **Phạm vi lai.**
   - 4 kiểu có sẵn cũng được khai báo trong bộ warp UI ở các phần menu và panel.
   - Các đường chung (sửa chữ, khung, resize) chạy theo frame model.
   - Tính năng sâu riêng của kiểu có sẵn **giữ nguyên code hiện tại**, không đưa vào bộ warp UI trong việc này: handle chỉnh điểm, transform mode, fast path khi kéo, live preview của mesh resize, upload shape của wrap, caret vòng cung của circle.
2. **be-editor ngoài phạm vi.** be-editor hiện chưa dùng `@makeit-pod/core` và chưa có render/bake. Spec chỉ ghi yêu cầu: khi render server dùng core, nó phải ghép **cùng bộ `textWarps`** với editor. Nếu không, layer có warp lạ sẽ bị bỏ khi in, theo `layer-plugin-spec.md` mục 8.
3. **`acme.bulge` chỉ là fixture cho test.**
   - Nó nằm trong repo để test đầu-cuối, nhưng **không ghép** vào bộ warp thật của app.
   - Thử trên localhost thì ghép tạm, không commit phần ghép đó.
4. **Generator `gen:warp` phía fe-editor để sau.** Việc này chỉ cập nhật checklist.
5. **Không sửa core.** Nếu thiếu API ở core, dừng lại và hỏi; không tự release core.

## Tech stack

- Next.js 16, React 19, Konva (react-konva), Zustand, TypeScript strict, Biome, Vitest.
- `@makeit-pod/core` ^2.0.0 (GitHub Packages): `layerSet.textWarps` (`TextWarpSet`), `plugin/api`, `plugin/testkit` (`checkTextWarpPlugin`).
- pnpm 11, chạy với Node ≥ 22.13: `export PATH="$HOME/Library/Application Support/Herd/config/nvm/versions/node/v22.13.1/bin:$PATH"`.

## Commands

```bash
pnpm typecheck                         # tsc --noEmit
pnpm lint                              # biome check, phải 0 error/warning/info ở file đụng tới
pnpm vitest run <đường dẫn>            # test theo phạm vi khi làm từng task
pnpm test                              # toàn bộ test (usePhotoEffectsPreview đang fail sẵn trên dev)
pnpm dev                               # localhost:3000, thử tay
pnpm build                             # next build, chạy một lần ở cuối (không chạy khi dev server đang chạy)
```

## Thiết kế

### Hai file ghép, mỗi warp một dòng mỗi file

- **Dữ liệu (đã có):** `src/lib/artwork/layerSet.ts`, `textWarps: { ...BUILTIN_TEXT_WARPS, '<type>': definition }`.
- **UI (mới):** `src/components/artwork/editor/textWarpKinds.ts`, `textWarpUI = createTextWarpUISet(artworkTextWarps, { ...BUILTIN_TEXT_WARP_UI, '<type>': ui })`.
  - `createTextWarpUISet` throw khi key khác `ui.type`, khi một warp trong set không có UI, hoặc khi một UI không có warp trong set.
  - `satisfies TextWarpUIByType` bắt thiếu UI của **kiểu có sẵn** lúc compile. UI của warp plugin là tuỳ chọn trong kiểu dữ liệu: plugin khai báo `TextWarpPayloadMap` toàn cục (fixture test cũng vậy), nên bắt buộc ở mức kiểu sẽ ép app ghép cả fixture. Thiếu UI của một warp plugin được bắt lúc khởi động và bởi test `textWarpKinds`.

### `ArtworkTextWarpUI` (phần editor của một warp)

```ts
// src/components/artwork/editor/textWarps/textWarpUI.ts
export interface ArtworkTextWarpUI<K extends TextWarpType> {
  type: K;
  /** Nút trong mục Special Text. */
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** Phần riêng của warp trên panel Design (vd. slider độ phình). Không có = chỉ các section chung. */
  EffectSection?: ComponentType;
  /** Biến thể của các section chung trên panel. */
  panel?: { style?: 'typography' | 'font-only'; withPattern?: boolean };
  /**
   * Cách sửa chữ. Mặc định theo frame model của core:
   * envelope → 'box' (textarea hiện trong khung, ẩn bản vẽ warp như distort/wave/wrap hôm nay),
   * payload → 'live' (textarea ẩn, ghi store khi gõ, bản vẽ warp vẫn hiện).
   */
  editModel?: 'box' | 'live';
}
```

### Đường chung theo frame model

| Việc | Nguồn | Thay cho |
|---|---|---|
| Danh sách nút Special Text | `artworkTextWarps.types` + `textWarpUI[type]` | `SPECIAL_TEXT_PRESETS` cứng, 4 hàm `addXxxText` |
| Panel Design | `textWarpUI[type]` (EffectSection, `panel`) | `switch` trong `TextDesignTab`, `MultiDesignTab` |
| Model sửa chữ | `editModelOf(type)` (UI override, mặc định theo frame model) | các nhánh "mesh / plain / circle" trong `ArtworkTextCanvasItem`, `artworkTextEditHelpers`, `ArtworkBoardEditTextarea`, `useArtworkTextEditing` |
| Khung, vùng chạm của warp plugin | envelope: `envelopeBounds`; payload: `frameSize` + `framePadding` | rơi về box của chữ thường |
| Resize warp plugin (canvas, ô W/H, multi W/H) | core `planTextBoxResize(artworkTextWarps, layer, box)` | ghi `bounds` không đổi font (`useArtworkTextResize`, `TransformSection.applyTextBounds`, `warpResizeEdit`) |

Kiểu có sẵn giữ nguyên các đường riêng của nó (live preview của mesh, khung circle, transform
mode). Đường chung chỉ thay **nhánh fallback** mà warp plugin đang rơi vào.

## Cấu trúc thư mục

```
src/components/artwork/editor/textWarpKinds.ts          → file ghép UI (mới)
src/components/artwork/editor/textWarps/
  textWarpUI.ts                                         → kiểu, createTextWarpUISet, editModelOf (mới)
  builtinTextWarpUI.ts                                  → UI 4 kiểu có sẵn (icon, label, EffectSection, panel)
src/textWarpPlugins/acme.bulge/                         → fixture: data/ (schema, definition), ui/, __tests__/
src/lib/artwork/layerSet.ts                             → bộ warp dữ liệu (không ghép acme.bulge)
.agent_skills/docs/text-warp-checklist.md               → cập nhật theo luồng plugin
```

Test nằm trong `__tests__/` cạnh code.

## Code style

Theo code xung quanh và `layerUI.ts`. Dùng TSDoc ngắn nói vì sao, dùng tên theo domain, tránh
`any`. Mỗi chỗ rẽ nhánh mới đọc từ bộ warp UI hoặc frame model, không thêm `if (type === '<plugin>')`.

```ts
/** How a warp's text is edited: the UI's own choice, else by the warp's frame model. */
export function editModelOf(type: ArtworkTextWarp['type']): TextEditModel {
  if (type === 'none') return 'plain';
  const ui = textWarpUI[type];
  if (ui?.editModel) return ui.editModel;
  return artworkTextWarps.get(type)?.envelopeBounds ? 'box' : 'live';
}
```

## Chiến lược test

- **TDD theo từng task** (Vitest): viết test đỏ trước, sửa, rồi chạy lại các test liên quan.
- **Unit:**
  - `createTextWarpUISet` (thiếu UI, sai key, thừa UI);
  - `editModelOf` (override, envelope, payload);
  - khung của warp plugin theo `envelopeBounds` và `frameSize`;
  - resize warp plugin qua `planTextBoxResize` ở cả 3 đường.
- **Đầu-cuối (fixture `acme.bulge`):**
  - Test ghép một bộ warp **chỉ dùng trong test**, có thêm bulge, bằng cách mock `@/lib/artwork/layerSet`.
  - Các bước: thêm từ menu, sửa chữ (textarea hiện, chữ vào đúng layer), resize (font scale đúng `planResize`), panel hiện EffectSection, lưu và tải lại.
- **Hồi quy kiểu có sẵn:** toàn bộ test hiện có của warp/text phải pass mà không sửa kỳ vọng.
  - Nếu phải sửa kỳ vọng nào, dừng lại và hỏi.
- **Thử tay trên localhost:** ghép tạm bulge, chạy checklist ở mục "Tiêu chí hoàn thành", rồi thử nhanh lại 4 kiểu có sẵn.

## Ranh giới

- **Luôn làm:**
  - TDD;
  - `pnpm typecheck` và `pnpm lint` sạch;
  - giữ nguyên hành vi 4 kiểu có sẵn;
  - commit theo từng task, theo cách làm của #602;
  - cập nhật `text-warp-checklist.md`.
- **Hỏi trước:**
  - push hay mở PR;
  - mọi thay đổi ở repo core, kể cả release;
  - thêm dependency;
  - đổi định dạng dữ liệu lưu;
  - sửa kỳ vọng của test có sẵn.
- **Không bao giờ:**
  - thêm nhánh theo tên một plugin cụ thể ngoài bộ warp UI;
  - ghép `acme.bulge` vào bộ warp thật của app;
  - `--no-verify`;
  - ghi token vào file;
  - thêm attribution vào commit/PR.

## Tiêu chí hoàn thành

1. Thêm một warp plugin chỉ cần thư mục plugin, 1 dòng trong `layerSet.ts` và 1 dòng trong `textWarpKinds.ts`. Thiếu dòng UI thì app throw khi khởi động và test `textWarpKinds` fail.
2. Nút Special Text được dựng từ bộ warp UI, kiểu có sẵn đứng trước. `TextPresetPanel` không còn danh sách cứng hay import từ plugin.
3. Với fixture bulge:
   - **Gõ chữ:** textarea hiện trong khung khi gõ, và chữ được ghi vào đúng layer.
   - **Resize:** kéo góc hoặc nhập W/H (một layer, hoặc nhiều layer qua panel multi) cho ra đúng `planResize` của plugin, tức font scale theo.
   - **Khung và vùng chạm:** khớp `envelopeBounds`, tức khớp selection bounds core tính cho toolbar và chọn nhiều.
   - **Panel:** hiện EffectSection của plugin và đổi được `amount`, có undo/redo.
4. Một payload-frame warp giả, chỉ dùng trong unit test, có khung theo `frameSize` và resize qua `planResize`.
5. 4 kiểu có sẵn: test hiện có pass mà không đổi kỳ vọng; thử tay thêm, kéo, resize, sửa chữ và transform mode vẫn như trước.
6. `pnpm test` không thêm test fail; `pnpm build` pass.
7. `text-warp-checklist.md` mô tả luồng plugin. Yêu cầu cho be-editor (ghép cùng `textWarps`) được ghi lại.

## Câu hỏi mở

1. Bốn giả định ở đầu spec: phạm vi lai, be-editor ngoài phạm vi, bulge chỉ làm fixture, `gen:warp` để sau. Có đúng ý bạn không?
2. Model sửa chữ mặc định cho payload frame (`'live'`, chữ hiện ngay trên đường cong, caret dạng hộp) có chấp nhận được không? Hay plugin payload phải tự khai báo?
3. Plugin có cần **overlay hay handle riêng** trên canvas, hoặc **toolbar riêng** ngay trong việc này không? Đề xuất: chưa cần; để chỗ trong interface sau.
4. Lỗi "chữ vào nhầm layer distort" sau khi bấm Escape (thấy một lần) xử lý trong việc này, hay tách thành issue riêng sau khi tái hiện được với kiểu có sẵn?
5. Hộp "Recover unsaved changes?" hiện khi mở artwork đã lưu: tách thành issue riêng?

## Ghi chú khi triển khai

- `TextWarpUIByType` bắt buộc UI của kiểu có sẵn; UI của warp plugin được kiểm lúc khởi động (xem mục Thiết kế).
- Hook `useArtworkTextInsertion` vẫn giữ `addCircleText`… vì test có sẵn khẳng định API đó; panel chỉ dùng `addSpecialText(type)`.
- Thêm fixture thứ hai `acme.ring` (payload frame, dựng từ geometry của circle), chỉ trong test, cho tiêu chí 4.
- Helper test tách làm hai (`pluginWarpsLayerSet` cho dữ liệu, `pluginWarpsUI` cho UI): gộp một file thì mock `layerSet` tự chờ chính nó, vì các effect section đi tới `layerSet` qua store.
- Warp plugin dạng `live` (payload frame) chưa có caret khi gõ: caret hộp đặt theo layout chưa uốn sẽ lệch, caret vòng cung là của circle.
- Resize warp plugin trên canvas xem trước kế hoạch resize trên layer (`textDragPreview`, mỗi khung hình một lần) và ghi store một lần khi thả, như resize mesh. Bản đầu ghi store mỗi khung hình: đo trên dev server p95 67 ms/khung so với 18 ms của Wave; sau khi sửa 17,6 ms. Góc ghim có thể xê dịch nhẹ khi mực đổi bounds.

