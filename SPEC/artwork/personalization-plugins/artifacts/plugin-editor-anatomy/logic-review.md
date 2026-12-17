# Logic review — Editor model và hợp đồng Plugin

- **Ngày review:** 2026-11-05
- **Phạm vi chính:** [`editor-model.mjs`](./editor-model.mjs), [`verify-editor.mjs`](./verify-editor.mjs)
- **Phạm vi interface (chỉ tham khảo):** [`editor-ui.mjs`](./editor-ui.mjs), [`stack-view.mjs`](./stack-view.mjs), [`stack-runtime.js`](./stack-runtime.js)
- **Trạng thái:** **Final logic review 2026-11-05** — 52 kiểm tra pass; R1/R2/R4/R5 đã xử lý, R3 chấp nhận semantics reference, không còn blocker. Các ghi chú thấp không chặn sign-off logic; xem §7.7.
- **Chạy được tại thời điểm review:** `node verify-editor.mjs` → 52 kiểm tra pass; `node verify.mjs` → pass. Build 557k và browser baseline do parent kiểm, không xác nhận trong review logic này.
- **Không sửa code, không commit.**

> **Cảnh báo phạm vi:** `editor-ui.mjs` và `stack-view.mjs` là **snapshot in-progress**, không phải ship claim. Geometry, portrait vẽ tay, placeholder… là fallback tạm thời; parent sẽ inject real UI và xoá placeholder không dùng. Các mục ghi `[UI-SNAPSHOT]` / `[STACK-SNAPSHOT]` dưới đây chỉ là **interface-level**, không dùng để tuyên bố UI/stack đã hoàn thiện hay đã ship.
>
> Số dòng có thể lệch sau các patch đang chạy; đối chiếu lại trước khi sửa.

---

## 0. Correction durable: `choose-image` không phải `setting_key`

Đã sửa trong [`logic-source-audit.md`](./logic-source-audit.md) tại bảng candidate/applied (mục 5.2):

- `choose-image` là **action UI**, không phải setting boolean. Không được dùng làm `setting_key` hoặc trong `required_when`.
- Ví dụ `required_when` dùng **sample key** `enabled`:

```text
{ op: 'eq', setting_key: 'enabled', value: true }
```

- `enabled` chỉ là key mẫu do Plugin khai báo, **không phải** tên field đã có trong FE/BE.
- FE-build thực tế dùng `config.allowUpload` (`config?.allowUpload !== false`) — `DynamicMediaPersonalizeTab.tsx:48,56-64`.
- BE-build dùng `config.personalization.enabled`.
- Quy tắc: Plugin khai báo key của chính nó; MakeIt map từ `allowUpload` / `personalization.enabled` sang key đó. Không lấy tên action UI làm key cấu hình.

---

## 1. Những điểm đã xác nhận đúng

1. **Bật personalize khi 0 nguồn** không bị từ chối: model nhận thay đổi, lưu draft `validationState='invalid'`, không tự chọn collection đầu tiên, buyer preview ẩn Tóc. Đúng P03 (“lưu bản nháp chưa hoàn chỉnh”) và §07 (“invalid/needs_review vẫn lưu được nhưng không thành kết quả xuất bản”).
2. **Tắt personalize xoá danh sách nguồn ở cả hai chiều** — model khớp hành vi FE hiện tại (`DynamicMediaPersonalizeTab.tsx:56-64`).
3. **Các handler UI-only trong model giữ `revision` và `applied`:** `select-image`, `open-panel`, `close-panel`, `open-chooser`, `chooser-*`, `save` đều không tăng revision (đã kiểm bằng script). Đây là đúng yêu cầu; lỗi nằm ở test coverage, không phải hành vi.
4. **Nhánh denied không thay `applied`, không tăng revision** — đúng hướng “invalid candidate không thay bản đang dùng”.
5. **Opacity có bước `resolve` status `bypass`, không có bước `draft`** — đúng hình thức “host xử lý, không gọi changeConfiguration cho opacity”.
6. Model copy input trước khi transition; các test hiện có kiểm tra không mutate input cho một số action.

---

## 2. Findings

Mức độ: **Cao** = sai spec/khẳng định sai, phải sửa trước khi dùng làm contract; **Trung bình** = gây hiểu nhầm hoặc lệch integration; **Thấp** = nhất quán/nhãn/docs.

### F1 — [Cao] `resolve`/`output` không có một nguồn sự thật

**Trạng thái:** model + verify.

**Bằng chứng:**
- `editor-model.mjs:67-70`: flow tự viết output theo `s.assetKey` / “Giữ ảnh thiết kế”, không tính từ danh sách nguồn hay buyer input.
- `editor-model.mjs:11-15`: `editorGraphic()` lại tính từ `applied.sourceIds` + `buyerAsset` và có thể ẩn Tóc.
- Thử bỏ nguồn `long` khi buyer đang chọn `hairLong`: flow vẫn ghi `resolve: Tóc vàng`, `output: GraphicDocument của công cụ Tóc`; `editorGraphic()` trả `visible:false`.
- Draft bật 0 nguồn: flow ghi `output: Giữ ảnh thiết kế để Seller chỉnh`; preview buyer lại ẩn Tóc.

**Vấn đề:** cùng một state có hai kết quả resolve khác nhau. Spec yêu cầu `resolve` nhận cấu hình + input và trả `GraphicDocument`/kết quả; không được viết tay kết quả trong flow.

**Hướng sửa:** thêm một hàm duy nhất, ví dụ `resolveState(state) → { status, assetKey, issues, isDraft }`, dùng cho cả flow và `editorGraphic`. Nếu config invalid hoặc không có ảnh hợp lệ: `status='blocked'`, không có `GraphicDocument` mới. Ảnh thiết kế của Seller là **host layer**, không phải output của Plugin.

**Điều kiện nghiệm thu:** flow `resolve`/`output` và `editorGraphic()` luôn cùng kết quả cho mọi action; có test cho case bỏ nguồn chứa ảnh đang chọn.

---

### F2 — [Cao] Không có `lastValid` tách khỏi draft; revision bị tăng cho draft invalid

**Trạng thái:** model + verify.

**Bằng chứng:**
- `editor-model.mjs:7`: chỉ có `applied`, `revision`, `validationState`.
- `editor-model.mjs:61-63`: candidate invalid vẫn gán `s.applied = candidate`.
- `editor-model.mjs:73`: `accepted` → `revision++`, kể cả draft invalid.
- `editor-model.mjs:70`: `document` ghi “nhận cả cấu hình lẫn đồ họa”, trong khi invalid không có graphic mới.
- Thử: bật 0 nguồn → `applied={enabled:true,sources:[]}`, revision 3; Undo cuối chỉ có trạng thái toggle-off `{enabled:false}` — không có bản valid trước đó.

**Vấn đề:** không phân biệt được “bản hợp lệ trước” với “candidate chưa hoàn tất”. §07 yêu cầu preview hợp lệ trước đó phải được phân biệt rõ với candidate. Revision đang trộn config revision với Artwork/publish revision; invalid draft không được tạo revision xuất bản mới.

**Hướng sửa:** tách state tối thiểu:
- `draftConfig` + `draftIssues`
- `lastValidConfig` + `lastValidGraphic`
- `configRevision` (mọi lần nhận candidate) và `publishedRevision`/`artworkRevision` (chỉ commit hợp lệ)
- `document` step của draft invalid: “lưu nháp cấu hình; không có GraphicDocument mới; giữ bản hợp lệ trước (nếu có)”.

**Điều kiện nghiệm thu:** test bật 0 nguồn không đổi `lastValidConfig`/`publishedRevision`; Undo quay về đúng bản valid trước, không phải trạng thái trung gian toggle-off.

---

### F3 — [Cao] Ảnh thiết kế (host) bị gán cho Plugin trong `output`/`document`

**Trạng thái:** model.

**Bằng chứng:** `editor-model.mjs:69-70`. Với draft invalid, `output` = “Giữ ảnh thiết kế để Seller chỉnh” status `ok`; `document` = “Cấu hình + đồ họa cùng lần xử lý” status `ok`. Ảnh Tóc thiết kế nằm ở layer `assetKey` do Seller đặt, không phải `resolve` của Plugin.

**Vấn đề:** tuyên bố sai rằng Plugin trả ảnh thiết kế và MakeIt nhận “cả cấu hình lẫn đồ họa” trong khi không có graphic mới.

**Hướng sửa:** status vocabulary `ok | warning | error | blocked | bypass`; draft invalid:
- `validate`: `error`
- `resolve`: `blocked`
- `output`: không có GraphicDocument mới
- `document`: `draft` (đã lưu nháp), không phải `ok`
- `ui-canvas`: ảnh thiết kế vẫn hiển thị do host, không quy cho Plugin.

---

### F4 — [Cao] Ảnh buyer đang chọn không bị xoá khi nguồn mất; re-add làm ảnh “sống lại”

**Trạng thái:** model; UI snapshot có hành vi ngược lại (xoá pick đúng hướng nhưng fallback ảnh thiết kế sai §11).

**Bằng chứng:**
- `editor-model.mjs:45`: chỉ set `buyerAsset` nếu ảnh thuộc nguồn hiện tại; nếu không thì set `''` — nhưng chỉ khi có action `buyer-asset`.
- `editor-model.mjs:52-53`: đổi nguồn/toggle không đụng `buyerAsset`.
- Thử: chọn `hairLong` → bỏ nguồn `long` → `buyerAsset` vẫn `hairLong`, graphic ẩn; thêm lại `long` → graphic hiện lại **không cần buyer chọn lại**.
- `[UI-SNAPSHOT]` `editor-ui.mjs:268-269`: buyer stage fallback về ảnh thiết kế khi chưa pick; trái §11 (“chưa có ảnh hợp lệ thì ẩn Tóc”, không fallback).

**Vấn đề:** vi phạm §11: đổi sang bộ sưu tập không chứa ảnh đang chọn phải xoá lựa chọn và buộc chọn lại. Trạng thái ảnh cũ “ngủ” rồi hồi sinh là hành vi không có trong spec.

**Hướng sửa:** sau mỗi commit candidate, recompute tập ảnh được phép; nếu `buyerAsset` không còn thuộc tập đó → `buyerAsset=''` + reason “hãy chọn lại”. Không fallback ảnh thiết kế trong buyer preview.

---

### F5 — [Cao] `simulate-error` tự thêm nguồn và `retry` commit nguồn đó

**Trạng thái:** model + verify (test 16 đang encode hành vi này).

**Bằng chứng:** `editor-model.mjs:55` — `simulate-error` đẩy `'long'` vào `sourceIds`; `:58` denied; `:16` test khẳng định `sourceIds.includes('long')`; `retry` chỉ đổi scenario rồi commit candidate hiện tại. `validationState` vẫn `valid` trong lúc denied (`:63` chỉ set khi `!denied`).

**Vấn đề:** seller không thực hiện thao tác thêm nguồn, nhưng dữ liệu bị thay đổi; retry biến thay đổi “ma” đó thành bản được nhận. Đây là lỗi dữ liệu, không phải mô phỏng permission.

**Hướng sửa:** `simulate-error` chỉ đánh dấu candidate hiện tại bị từ chối (ví dụ `deniedSource`/`issue`), **không** sửa `sourceIds`/candidate. `validationState='invalid'` (hoặc `needs_review`) trong lúc denied. `retry` gửi lại đúng candidate cũ; chỉ commit khi được chấp nhận.

---

### F6 — [Cao] Opacity thuộc hai chủ: host-only trong flow nhưng nằm trong candidate/applied

**Trạng thái:** model + verify.

**Bằng chứng:**
- `editor-model.mjs:41-42`: opacity ghi `s.opacity` và `s.applied.opacity`; flow có `resolve` status `bypass`, detail nói “Plugin không áp lại độ đậm”.
- `editor-model.mjs:57`: `candidate` lại chứa `opacity`.
- Hệ quả: lần đổi nguồn kế tiếp gửi `changeConfiguration` với `opacity` trong config, dù flow nói opacity là host.
- Test 14 chỉ kiểm “không có node draft”, không kiểm candidate.

**Vấn đề:** spec không khai báo opacity là setting của Dynamic Image; FE hiện tại đi qua `updateLayerBounds` (host). Nếu opacity là host thì không được nằm trong tool config/candidate; nếu là plugin setting thì phải khai báo trong schema và đi qua `changeConfiguration`, không được bypass.

**Hướng sửa:** chọn một chủ sở hữu:
- **Host (khuyến nghị theo FE hiện tại):** chuyển opacity ra `document.opacity`, ngoài `applied`/candidate; flow không có node Plugin; test assert candidate không chứa opacity.
- Hoặc **Plugin:** khai báo field + `setting_key`, bỏ bypass, route qua `changeConfiguration`.

---

### F7 — [Cao] `[UI-SNAPSHOT]` Undo trong `editor-ui` snapshot cả thao tác UI

**Trạng thái:** interface-level; không phải ship claim; renderer đang được patch.

**Bằng chứng:** `editor-ui.mjs:454` snapshot mọi action; `:87-100` `HISTORY_KEYS` gồm `tab`, `panelOpen`, `buyerPreview`, `previewSource`; `:535-543` Undo khôi phục cả các field này. FE ghi rõ `propertyPanelActiveTab` **không** nằm trong undo/redo (`artworkEditorStore.ts:528-540`).

**Vấn đề:** mở tab/xem preview/save cũng tạo bước Undo; Undo có thể đổi cả UI lẫn dữ liệu, trái FE và trái model (model chỉ push undo khi accepted data change).

**Hướng sửa:** chỉ snapshot thay đổi dữ liệu (config/document); UI state không vào undo. Khi tích hợp, dùng undo stack của model làm nguồn duy nhất.

---

### F8 — [Cao] `panelOpen`/`close-panel` mang hai nghĩa khác nhau giữa model và UI snapshot

**Trạng thái:** model + `[UI-SNAPSHOT]`; cần chốt trước integration.

**Bằng chứng:**
- Model: `editor-model.mjs:7` `panelOpen:true` + `selected:true` + tab personalize = property panel; `:23` `close-panel` → `panelOpen=false`, `selected=false`, `tab='design'`.
- UI snapshot: `editor-ui.mjs:72` `panelOpen:false`; `:477-480` `close-panel` chỉ đóng left preset panel, không bỏ chọn, property panel vẫn render (`:438`).
- FE: `clearSelection` set `propertyPanelActiveTab: null` (`artworkEditorStore.ts:1004-1015`); preset panel có `onClose` riêng.
- Model set tab `'design'` khi deselect, trong khi FE set `null`.

**Vấn đề:** cùng tên field nhưng khác panel; integration sẽ silent divergence (đóng panel này lại đóng panel kia, hoặc không đóng gì).

**Hướng sửa:** tách `presetOpen` và `propertyPanelOpen`/`selected`; `closePresetPanel` không deselect, không tăng revision; thêm `deselect` set tab `null`; `select-image` mở preset panel + chọn layer + tab `design` (theo FE selectLayer).

---

### F9 — [Trung bình] `[UI-SNAPSHOT]` UI không có `validationState`/lastValid nên không thể hiện draft invalid hoặc publish gate

**Trạng thái:** interface-level.

**Bằng chứng:** `editor-ui.mjs:70-85` không có `applied`, `validationState`, `issue`, revision; `save` chỉ `idle|saving|saved` (`:529-534`), không có trạng thái “invalid draft”. Panel sources rỗng không hiện lỗi/yêu cầu nguồn (khác audit §5.2).

**Vấn đề:** UI có thể trông như cấu hình hợp lệ dù `enabled=true` + 0 nguồn; trái yêu cầu hiển thị “Chưa đủ nguồn” và chặn publish.

**Hướng sửa:** UI đọc state model (hoặc adapter), hiện badge “Chưa đủ nguồn — cần chọn ít nhất một bộ sưu tập trước khi xuất bản”, disable publish kèm lý do; không toast/modal khi bật.

---

### F10 — [Trung bình] `validate` để `warning` dù `validationState='invalid'`; `output`/`document` để `ok`

**Trạng thái:** model + verify.

**Bằng chứng:** `editor-model.mjs:67-70`. Thiếu nguồn bắt buộc là lỗi `error` (P03/P06), không phải warning; output không có graphic nhưng status `ok`.

**Hướng sửa:** `validate: error`, `resolve: blocked`, `output: blocked`, `document: draft`; thống nhất legend với stack.

---

### F11 — [Trung bình] `select-image` giữ buyer preview trên tab Design; `previewSource` không reset khi đổi tab

**Trạng thái:** model.

**Bằng chứng:** `editor-model.mjs:21` set tab `design`, không set `buyerPreview=false`; `:24-25` đổi tab không xoá `previewSource`. Thử: preview đang bật + select-image → `tab='design'`, `buyerPreview=true`, graphic vẫn ảnh buyer. FE derive preview từ `propertyPanelActiveTab==='personalize'` (`useArtworkPersonalizeMode.ts:33`), nên tab Design phải ẩn preview.

**Hướng sửa:** derive preview từ tab, hoặc clear `buyerPreview`/`previewSource` khi đổi tab/select.

---

### F12 — [Trung bình] `choose-image` đang đi qua toàn bộ flow Plugin; audit từng dùng sai `setting_key`

**Trạng thái:** model + audit (audit đã sửa).

**Bằng chứng:** `editor-model.mjs:54` set `assetKey`, `libraryId`, đóng modal; `:57-70` đưa `assetKey` vào candidate và chạy `draft/validate/resolve`. FE `bindLibraryAssetConfig` merge config trực tiếp, chỉ xoá `selectedCollections` khi đổi library (`core/personalization/library.ts:63-90`); không validate/resolve.

**Vấn đề:** ảnh thiết kế là nội dung host (layer), không phải lúc nào cũng là config của tool. Nếu coi là config Plugin thì phải khai báo field; nếu là host thì không được gọi flow Plugin. Việc audit dùng `setting_key:'choose-image'` là sai: đó là action UI.

**Hướng sửa:** tách hai đường:
- **Host:** chọn ảnh thiết kế → update layer/artwork, không `changeConfiguration/validate/resolve` (chỉ revalidate nếu ảnh là resource của tool).
- **Plugin:** nếu tool khai báo ảnh là resource, thêm field vào schema và route qua `changeConfiguration`.
- Sửa audit: `enabled` là sample key; FE thực tế `allowUpload`; BE `personalization.enabled` (đã sửa trong `logic-source-audit.md`).

---

### F13 — [Trung bình] Test pass nhưng đang encode hành vi sai / thiếu coverage

**Trạng thái:** verify.

**Bằng chứng & sửa:**
| Vị trí | Hiện tại | Cần đổi |
|---|---|---|
| `verify-editor.mjs:12` | Assert `applied` = draft invalid | Assert `lastValid`/`publishedRevision` không đổi; `applied` (nếu còn tên) là draft hoặc tách field |
| `:16` | Assert `sourceIds.includes('long')` sau `simulate-error` | Assert candidate **không** bị sửa; `validationState='invalid'`; retry gửi đúng candidate cũ |
| `:14` | Assert `applied.opacity===45` | Nếu opacity host: assert candidate **không** chứa opacity; state document opacity = 45 |
| `:5` | Chỉ phủ mount/tab/close/open/view/close-preview | Thêm `select-image`, `open-chooser`, `chooser-*`, `save`; assert revision/applied không đổi |
| `:17` | `close-panel` rồi `select-image`; chỉ assert undo count | Assert deselect set tab `null`; select-image set tab `design`; revision giữ |
| — | Không có case bỏ nguồn chứa ảnh đang chọn | Assert `buyerAsset===''`, flow `resolve` blocked, output rỗng |
| — | Không có case re-add nguồn | Assert ảnh cũ **không** tự hiện lại |

---

### F14 — [Trung bình] `[STACK-SNAPSHOT]` Mapping/boundary trong stack đang dạy sai

**Trạng thái:** interface-level; stack agent đang patch; không phải ship claim.

**Bằng chứng & vấn đề:**
- `stack-view.mjs:254-255`: “Kiểu hiển thị” + “Ảnh mặc định” nằm trong panel Editor. Đây là cấu hình **Option Set**, không thuộc Editor; trái boundary đã chốt.
- `stack-view.mjs:103`: validate ghi “Thiếu nguồn thì giữ cấu hình ở bản đang chỉnh, **chưa báo lỗi**” — trái draft invalid + ValidationIssue + chặn publish.
- `stack-view.mjs:136`: `api: "ArtworkBoard"` không phải component exact; FE có `ArtworkBoardCard`/`ArtworkCanvasStage`, không có `ArtworkBoard` standalone.
- Cột `api` trộn component FE (`DynamicMediaPersonalizeTab`) với contract method (`changeConfiguration`); cần tách nhãn “component” / “contract method”.

**Hướng sửa:** chuyển display/default sang dải Option Set; sửa text validate thành “candidate invalid, vẫn lưu nháp, báo issue, chặn publish”; dùng đúng tên component; tách nhãn cột.

> **Không phải finding:** portrait vẽ tay/geometry placeholder trong stack là fallback tạm; parent sẽ inject real UI và xoá placeholder. Không dùng các lỗi geometry/placeholder làm ship claim.

---

### F15 — [Thấp] Nhất quán nhãn/trạng thái và docs

- `[MODEL]` “Tóc rẽ ngôi” vs `[UI-SNAPSHOT]` “Tóc dài” (`editor-model.mjs:3` vs `editor-ui.mjs:55`); chọn một tên theo asset thật.
- `[UI-SNAPSHOT]` `unbound` không bao giờ `true` (`editor-ui.mjs:83,349,525`) → empty-state “Choose a clipart…” không tới được; nếu là placeholder thì xoá, nếu là state thật thì set đúng.
- `[MODEL]` mọi action UI đều set `saved=false`, `eventKey`, `eventCount` (`editor-model.mjs:17`); nếu `saved` là “dirty” thì mở tab không được làm dirty — tách `lastEvent` khỏi `dirty`.
- `[ARTIFACT]` README vẫn ghi 29+21 kiểm tra (`README.md:68`), build chưa gồm editor files (`build.mjs:6`); cập nhật sau khi build mới.
- `[MODEL]` `needs_review` không bao giờ dùng; nếu giữ simplification thì ghi rõ, hoặc dùng cho denied.
- `[MODEL/UI]` vocabulary action lệch: model `tab-*`, `open-chooser`, `source` toggle; yêu cầu `open-tab`, `open-modal`, `add-source`, `remove-source`, `closepanel`. Chốt một bộ tên + adapter trước integration.

---

### F16 — [Thấp] Buyer collection selection chưa được mô hình hoá

**Trạng thái:** model + UI snapshot; boundary với Option Set.

**Bằng chứng:** model merge tất cả asset của các nguồn (`editorBuyerAssets`); `[UI-SNAPSHOT]` chỉ hiện item của source đầu và swatch không có action chọn collection (`editor-ui.mjs:268-283`). §11 có rule đổi collection → xoá ảnh đang chọn.

**Vấn đề:** không thể chứng minh rule §11 nếu không có collection đang chọn. Đây là phần **Option Set** (option type/display/collection) không thuộc Editor tool config.

**Hướng sửa:** ghi rõ “collection selection thuộc Option Set, artifact này không mô phỏng”; nếu muốn demo §11 thì thêm state `activeCollectionId` ở tầng Option Set, không nhét vào tool config.

---

## 3. Tóm tắt mức độ

| Mức | Findings |
|---|---|
| **Cao** | F1 central resolve; F2 lastValid/revision; F3 host graphic attributed to plugin; F4 stale buyer pick; F5 simulate-error mutation; F6 opacity double ownership; F7 UI undo UI state; F8 panel semantics |
| **Trung bình** | F9 UI invalid state; F10 severity/status; F11 preview on Design; F12 choose-image flow; F13 test coverage; F14 stack mapping/boundary |
| **Thấp** | F15 labels/docs; F16 collection selection boundary |

> F7, F9, F14 (và phần UI của F8) là **snapshot/interface-level**, không phải ship claim; renderer/stack đang được patchscope. Chỉ F1–F6, F10–F13 là finding trên model/verify và audit.

---

## 4. Thứ tự sửa đề xuất

1. **State shape** (F1, F2, F6): central `resolveState`, `draft`/`lastValid`/`published`, opacity ngoài candidate.
2. **Commit rules** (F3, F4, F5): invalid draft chỉ lưu nháp; clear buyer pick khi nguồn mất; simulate-error không sửa dữ liệu.
3. **Flow/status** (F10, F11): error/blocked/draft; preview derive từ tab.
4. **Tests** (F13): sửa các assert đang encode lỗi; thêm case còn thiếu.
5. **Integration** (F7, F8, F9): UI đọc model state; tách panel; undo chỉ data.
6. **Stack/docs** (F14, F15, F16): boundary Option Set; nhãn component; README/build.

---

## 5. Checklist review cuối khi parent gửi model mới

- [ ] Chỉ còn **một** hàm resolve; flow và graphic cùng đọc kết quả đó.
- [ ] `draftConfig` không ghi đè `lastValidConfig`; invalid draft không tăng `publishedRevision`.
- [ ] `document` của draft invalid ghi “lưu nháp, không có GraphicDocument mới”.
- [ ] Opacity không nằm trong candidate/applied, hoặc được khai báo và route qua `changeConfiguration` — không cả hai.
- [ ] Bỏ nguồn chứa ảnh đang chọn → `buyerAsset=''`; re-add không hồi sinh.
- [ ] `simulate-error` không sửa `sourceIds`; `retry` gửi lại đúng candidate; `validationState` invalid trong denied.
- [ ] Test không còn assert `applied` invalid, không còn `sourceIds.includes('long')`, không còn `applied.opacity`.
- [ ] Test có `select-image`/chooser/save giữ revision; deselect set tab `null`; select-image set `design`.
- [ ] UI dùng state model; không duplicate rule clear-source/clear-pick; Undo chỉ data.
- [ ] `panelOpen` đã tách preset/property; close preset không deselect.
- [ ] Stack không còn display/default trong Editor; validate text đúng; `api` label đúng component/method.
- [ ] Asset thật + `SOURCES.md`; không còn portrait vẽ tay/placeholder.

---

## 6. Source index (tại thời điểm review)

| File | Dòng chính |
|---|---|
| `editor-model.mjs` | 1-15 state/graphic; 16-38 UI actions; 39-42 opacity; 43-47 preview; 48-50 undo; 51-71 config flow; 73 revision |
| `verify-editor.mjs` | 4-5 UI; 6-10 sources; 11-12 toggle/draft; 13-14 opacity; 16 denied/retry; 17 close/select |
| `editor-ui.mjs` `[UI-SNAPSHOT]` | 70-85 state; 87-100 history keys; 268-269 buyer stage; 438 property panel; 454 snapshot; 477-480 close; 481-500 toggle/source; 535-543 undo |
| `stack-view.mjs` `[STACK-SNAPSHOT]` | 103 validate text; 136 component label; 254-255 display/default |
| `FE-build/src/stores/artworkEditorStore.ts` | 528-540 tab not in undo; 1004-1015 clearSelection |
| `FE-build/src/components/artwork/editor/panels/shared/personalize/DynamicMediaPersonalizeTab.tsx` | 48, 56-64 `allowUpload` + clear collections |
| `FE-build/src/core/personalization/library.ts` | 63-90 bind asset / clear collections on library change |
| `FE-build/src/hooks/artwork/editor/useArtworkPersonalizeMode.ts` | 33 preview derives from personalize tab |
| `logic-source-audit.md` | 5.2 candidate steps; setting_key note; §6 two representations |

---

## 7. Final review sau rewrite (2026-11-05)

### 7.1 Kết quả chạy

- `node verify-editor.mjs` → **52 kiểm tra pass**.
- `node verify.mjs` → pass (artifact cũ, không thuộc model rewrite).
- Build self-contained 557k và browser baseline: parent đang kiểm; **không xác nhận** trong review logic này.
- Không sửa implementation, không commit.

### 7.2 Các finding cũ đã được xử lý

> Bảng này ghi trạng thái ngay sau rewrite đầu (48 kiểm tra); status cuối sau corrections R1/R2/R4/R5 ở §7.7.

| Finding cũ | Trạng thái sau rewrite |
|---|---|
| F1 central resolve | Đã có `resolveEditor`; flow dùng `g`; còn R1/R3 về design context |
| F2 lastValid/revision | `applied` giữ last-valid; có `acceptedRevision`, `publishedRevision=null`; còn R2 choose-image |
| F3 host graphic | Invalid đã `blocked`/`document:draft`; còn R1/R3 design labeling |
| F4 stale buyer pick | Source loss xoá `buyerAsset`; thêm `buyer-source` explicit; test 9/10 |
| F5 simulate mutation | Không sửa candidate; retry immediate đúng; test 19; còn R5/R6 |
| F6 opacity | Host-only, không nằm trong `applied`/candidate; test 16/17 |
| F7/F8/F11 (model) | Undo chỉ data; `presetOpen` tách; deselect tab `null`; select-image clear preview; test 17/21 |
| F10 status | Invalid dùng `blocked`/`draft`; còn `ui-canvas:ok` (thấp) |
| F12 choose-image | Flow host, không giả `setting_key`; audit đã sửa; còn R2 ownership |
| F13 test coverage | 48 pass; còn R8 gaps |

### 7.3 Blocker trước patch — R1/R2 (đã xử lý; giữ để trace)

#### R1 — [Cao] Design context bị block khi draft invalid: seller canvas mất ảnh thiết kế

**Bằng chứng:**
- `editor-model.mjs:10-15`: `resolveEditor` kiểm tra `validationState !== 'valid'` **trước** khi phân biệt context; `design` trả `blocked`, `visible:false`.
- `editor-model.mjs:68-69`: flow design dùng `g`; `ui-canvas` lại dùng `lastValidGraphic` và ghi “Tóc vàng”.
- `verify-editor.mjs:14`: test assert `resolveEditor(s,'design').status==='blocked'` — đang khoá hành vi sai.
- Kiểm bằng script: draft invalid + `tab-design` → `{status:'blocked',visible:false}` dù `lastValidGraphic={assetKey:'hair'}`.

**Vấn đề:** spec/audit yêu cầu canvas Seller vẫn giữ ảnh thiết kế để chỉnh; chỉ buyer preview mới ẩn Tóc khi không có input hợp lệ. Hiện `editorGraphic` ẩn cả design khi `buyerPreview=false`.

**Hướng sửa:** design context trả `lastValidGraphic`/`assetKey` visible (host), buyer context mới `blocked`; hoặc tách `resolveDesign` / `resolveBuyer`. Sửa test 14: design visible + buyer blocked. Nếu design asset là host, flow `resolve/output` không được gắn owner `Plugin`/`GraphicDocument` (xem R3).

#### R2 — [Cao] `choose-image` ghi `applied`/`lastValidGraphic` khi draft invalid — phá “applied last-valid”

**Bằng chứng:** `editor-model.mjs:52-54` set `applied.assetKey`, `lastValidGraphic`, `assetKey` trực tiếp, không qua validate. Script: draft invalid (`enabled:true`, `sources:[]`) + `choose-image hairAlt` → `applied.assetKey='hairAlt'`, `lastValidGraphic={hairAlt}`, `validationState='invalid'`, `acceptedRevision` không đổi, `revision` 4, có Undo.

**Vấn đề:** `toolConfig` có `assetKey`, nên `applied` được tuyên bố là last-valid nhưng bị sửa bởi action không validate. Nếu `assetKey` là nội dung host thì nó không nên nằm trong `applied`/`toolConfig`; nếu là resource của Plugin thì phải đi qua `changeConfiguration` + validate.

**Hướng sửa:** chọn một chủ sở hữu:
- **Host:** bỏ `assetKey` khỏi `toolConfig`/`applied`; `choose-image` chỉ cập nhật document/host graphic; test invalid.
- **Plugin:** đưa `assetKey` vào schema, `choose-image` tạo candidate và validate; test invalid.

### 7.4 Medium trước patch — R3–R8 (đã xử lý/đóng một phần; giữ để trace)

#### R3 — [Trung bình] Design asset vẫn được gọi là `Plugin · GraphicDocument` khi valid

`editor-model.mjs:13,68-69`: design context trả `assetKey` (ảnh thiết kế) nhưng flow ghi owner `Plugin`, output “GraphicDocument của công cụ Tóc”. Audit coi ảnh thiết kế là layer host (trừ khi khai báo là resource). Cần đổi label/owner sang host document/canvas, hoặc khai báo `assetKey` là resource của tool và validate.

#### R4 — [Trung bình] Draft invalid thiếu `ValidationIssue`/field path

`editor-model.mjs:61-63`: incomplete chỉ set `validationState='invalid'`, `issue=''`; lý do “thiếu nguồn” nằm trong flow string, không trong state. Test 13 không assert `issue`. Contract `changeConfiguration` trả `validation_issues`; cần field cấu trúc (`code`, `field_path`, `severity`) và test cho case 0 nguồn.

#### R5 — [Trung bình] Undo sau `retry` khôi phục invalid/denied issue nhưng `scenario='ok'`

`editor-model.mjs:47-51`: snapshot không chứa `scenario`; Undo set `scenario='ok'`. Script: `simulate-error` → `retry` → `undo` cho `validationState='invalid'`, `issue` denied, `applied` valid, `revision=3`, `acceptedRevision=1`. UI sẽ hiện invalid/denial trong khi scenario đã ok. Cần đưa scenario/denied state vào snapshot hoặc normalize lại validation/issue khi Undo; thêm test.

#### R6 — [Trung bình] `retry` không ghim candidate bị deny

`simulate-error` chỉ set `scenario`; `retry` dùng candidate hiện tại. Script: deny → `source long` → `retry` nhận `['short','long']`, không phải candidate lúc deny. Claim “retry đúng same” chỉ đúng nếu không sửa gì. Cần lưu `deniedCandidate`/`deniedAt` hoặc revalidate và ghi rõ; test edit-trong-khi-denied.

#### R7 — [Trung bình] Interface gap: `select-image` không mở preset; `buyer-preview` không value luôn `true`

`editor-model.mjs:21`: `select-image` set `panelOpen/tab` nhưng không set `presetOpen`; test 21 không assert. Nếu đây là action rail mở Image presets, panel sẽ không mở. `editor-model.mjs:42`: `buyer-preview` không value luôn `true`, không toggle; UI toggle dùng không value sẽ không đóng được. Chốt semantics/adapter; thêm test.

#### R8 — [Trung bình] Test coverage còn thiếu / test 14 encode lỗi

- `verify-editor.mjs:14` assert design blocked (R1).
- Không có test design context invalid vẫn visible; không có `choose-image` khi invalid (R2); không có Undo sau retry (R5); không có retry sau edit (R6); không có `presetOpen` sau select-image (R7); test 19 không assert revision/acceptedRevision/undo; test 13 không assert `issue`.
- Test 5 chỉ assert revision/undo/applied/lastValidGraphic; chưa assert `saved`/presetOpen.

### 7.5 Finding thấp / cần chốt

- `save` → `simulate-error`: `saved` vẫn `true` trong khi `validationState='invalid'`; nếu `saved` là trạng thái tài liệu thì cần nhãn “đã lưu nháp invalid”, không phải “saved” chung.
- `resolveEditor` trả status `empty` ngoài vocabulary `ok|blocked`; cần legend.
- `initialEditor` có `buyerPreview:true` nhưng không có `buyerAsset`/`activeSource`; preview ban đầu rỗng — xác nhận đây là chủ ý.
- `lastValidGraphic` đang giữ **design asset**, không phải GraphicDocument buyer đã resolve; đổi tên/tài liệu hoá để tránh hiểu sai.
- `revision` tăng cho draft invalid trong khi `acceptedRevision` giữ nguyên; nếu `revision` là Artwork revision, cần tách `draftRevision`; nếu là document revision, ghi rõ.
- `select-image`/`tab-personalize` giữ `buyerAsset`/`activeSource`; mở lại preview có thể hiện lại lựa chọn cũ. Nếu muốn reset như FE unmount, clear thêm; nếu giữ, test/document.

### 7.6 Verdict

**52 kiểm tra pass; không còn blocker logic.** R1/R2/R4/R5 đã được xử lý; R3 chấp nhận semantics “plugin GraphicDocument references asset host cung cấp, không sở hữu asset”; R6/R7 đã chốt theo scope artifact. Final logic sign-off. Build 557k/browser baseline vẫn do parent xác nhận, không dùng review này làm ship claim.

### 7.7 Status sau final corrections (2026-11-05)

| Item | Status | Bằng chứng / ghi chú |
|---|---|---|
| R1 design context | **Resolved** | `editor-model.mjs:10-11`: design trả host static trước validation; `:12-14`: plugin/buyer validate. `verify-editor.mjs:14`: design visible + plugin blocked. |
| R2 choose-image ownership | **Resolved** | `:4` `toolConfig` chỉ `enabled/sourceIds`; `:53-55` choose-image chỉ đổi `assetKey` host. Test 15: invalid + choose-image giữ `applied`/`lastValidGraphic`. |
| R3 plugin GraphicDocument | **Resolved (reference semantics)** | `resolveEditor(...,'plugin')` trả `assetKey` tham chiếu asset host cung cấp, không sở hữu asset. Chấp nhận cho artifact; không cần mô phỏng 1:1 toàn bộ kiến trúc. |
| R4 validation issue | **Resolved** | `:63-64`: `source_required`/`source_denied`, `field_path:'/personalize/sources'`, `severity:'error'`; test 14. |
| R5 undo sau retry | **Resolved** | `:6,49`: snapshot có `scenario`, `validationIssues`, `assetKey`; test 21 undo retry khôi phục denied scenario + invalid + issue. |
| R6 retry candidate | **Resolved by design** | `:59`: source edit clears simulated deny và tạo candidate mới; `retry` là “thiết lập đang chỉnh”, không ghim attempt cũ. Label flow `:71` đã ghi. |
| R7 preset/preview | **Resolved by architecture** | `select-image` chọn layer `:22`; `open-preset` riêng `:26`; initial/tab-personalize mở preview `:8,28`; shell không có nút ẩn trừ demo opt-in (ngoài model). |
| R8 test coverage | **Closed for scope** | 52 pass; test 14/15/21 bổ sung R1/R2/R4/R5; các low note dưới không blocker. |

**Ghi chú thấp còn lại (không chặn sign-off):**
- `save` → `simulate-error`: `saved` vẫn `true` dù validation invalid; có thể ghi nhãn “đã lưu nháp invalid” nếu UI cần.
- `resolveEditor` trả status `empty` ngoài `ok|blocked`; cần legend UI.
- `initialEditor` mở preview nhưng chưa có `buyerAsset`/`activeSource`; preview ban đầu rỗng — đúng FE opt-in, chỉ cần test/hiển thị.
- `lastValidGraphic` là graphic last-valid của Plugin, không phải buyer GraphicDocument; giữ tên hoặc document thêm.
- `revision` tăng cho draft invalid trong khi `acceptedRevision` giữ nguyên; nếu cần phân biệt Artwork revision, document thêm.
- `select-image`/`tab-personalize` giữ buyer selection cũ; nếu muốn reset như unmount, clear; nếu giữ, test/document.