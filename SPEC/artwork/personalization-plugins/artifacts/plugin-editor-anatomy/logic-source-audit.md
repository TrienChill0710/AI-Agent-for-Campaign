# Audit logic: Dynamic Image trên Editor → hợp đồng Plugin

> **Trạng thái:** audit tĩnh, 05/11/2026. Không sửa implementation, không commit, không chạy FE/BE, không xác minh deployment.
> **Mục đích:** tách rõ (1) thao tác/component đang chạy thật, (2) bước hợp đồng plugin theo spec, (3) phần chỉ là đề xuất — để artifact `plugin-editor-anatomy` và `editor-model.mjs` mô phỏng đúng, không suy diễn module đã shipped.

## 0. Baseline đã đọc

| Nguồn | Trạng thái | Ghi chú |
|---|---|---|
| Attachment `MakeIt — Kiến trúc và đặc tả nghiệp vụ Plugin` | nguồn nghiệp vụ chính | mục **07 Hợp đồng tích hợp**, **11 Mô phỏng Dynamic Image**, **12 Tiêu chí nghiệm thu**, bảng cấu trúc dữ liệu |
| `FE-build` — prototype frontend, nhánh `main`, commit `1b520125` | chạy được, có code | đường dẫn bên dưới là FE-build |
| `BE-build` — prototype backend, nhánh `dev`, commit `d929f88` | chạy được, có code | đường dẫn bên dưới là BE-build |
| `SPEC/artwork/personalization-plugins/current-system-assessment.md` | khảo sát upstream trước đó | dùng cho upstream `fe-editor`/`be-editor`/`core`; audit này **không** khảo sát lại upstream |
| `SPEC/artwork/personalization-plugins/artifacts/plugin-editor-anatomy/model.mjs` | artifact hiện tại | đã có tách `draft` ↔ `config`; chưa có panel/selection lifecycle |
| `assets/` (117 PNG) | untracked + ignored | 33 ảnh tóc thật, 200×200, nền trong suốt |

Không có kết luận nào dưới đây nói về production, deployment, hay repo upstream chưa mở lại trong phiên này.

## 1. Kết luận ngắn

1. **Chưa có plugin runtime.** Grep `config_schema`, `config_defaults`, `changeConfiguration`, `validateConfiguration`, `runtime_entrypoints`, `validation_issues`, `ToolInstance` trong `FE-build/src` và `BE-build/src`: **0 hit**. Toàn bộ init/schema/patch/validate/resolve chỉ tồn tại trong spec.
2. **Dynamic Image đang là IMAGE + `config.dynamic`**, không phải tool instance. Đúng như spec mục 07 mô tả và khuyến nghị giữ mã loại `IMAGE`.
3. **Editor hiện là form cấu hình viết tay**, không dựng từ `design_settings`/`personalize_settings`. Mọi thay đổi ghi thẳng vào layer config rồi `commitCanvas` — không có candidate config, không `validation_issues`, không revision unit.
4. **Hai biểu diễn dữ liệu chưa nối:** FE lưu `config.dynamic/allowUpload/selectedCollections/library`; BE-build có endpoint personalization riêng đọc `config.elementType` + `config.personalization.collectionIds`. FE không ghi `elementType` cho layer tạo trong editor và **không gọi** endpoint đó (SDK có generate mutation, không có caller).
5. **Option Set là mock hoàn toàn ở FE**; BE-build không có mapper option draft cho Dynamic Image. `OptionBinding`, `OptionSourceFilter` **chưa tồn tại** trong code prototype.
6. **Panel đóng/mở chỉ mất UI state, không mất dữ liệu tool** vì dữ liệu nằm trong layer. Nhưng tab đang mở bị reset khi đổi layout/selection.

## 2. Đọc đúng tên bước trong spec (chống suy diễn)

| Tên hay dùng | Tên trong spec | Ý nghĩa thật | Ghi chú |
|---|---|---|---|
| `init` | `initialize` (`runtime_entrypoints.initialize`, tùy chọn) | plugin nhận `config_defaults` + tài nguyên đã cấp, trả **cấu hình ứng viên** | host vẫn phải validate + resolve; không được gọi dịch vụ có phí |
| `schema` | `config_schema` + `config_defaults` + `design_settings`/`personalize_settings` | schema quyết định kiểu/giới hạn; defaults là bộ giá trị khởi tạo; hai danh sách setting chỉ là **cách hiển thị** | UI không được định nghĩa lại schema/default |
| `applyPatch` | **không có trong spec** — dùng `changeConfiguration` | plugin nhận `{setting_key, event_key, value}` + cấu hình hiện hành, trả **toàn bộ cấu hình ứng viên** + `validation_issues` | host **không** tự ghi value vào `bind` rồi bỏ qua logic plugin |
| `validate` | `validateConfiguration` | plugin trả lỗi/cảnh báo kèm mã + đường dẫn trường; **không ghi dữ liệu** | host quyết định đủ điều kiện publish |
| `resolve` | `resolve` | trả `GraphicDocument` (`status=ok`), `pending` + operation ID, hoặc `invalid/error/cancelled` | output chỉ thuộc tool trong `ExecutionContext` |
| `render` | **không có entrypoint tên `render`** | `GraphicDocument` là mô tả đồ họa; host kiểm tra rồi ghép vào Artwork | `ToolInstance.transform` do host áp **một lần** sau transform cục bộ của plugin |
| `cancel` | `cancel` | lệnh **host → plugin** để kết thúc request | plugin không dùng nó để hủy tool khác |

**Chuỗi chuẩn** (dùng lại trong matrix):

- **S1** Host nhận event UI, kiểm tra `bind` tồn tại trong `config_schema`, kiểu giá trị, `required_when`.
- **S2** Host gọi `changeConfiguration(config, event)`.
- **S3** Plugin trả **candidate config đầy đủ** + `validation_issues` (chưa ghi).
- **S4** Host kiểm tra cấu trúc/quyền, gọi `validateConfiguration(candidate)`.
- **S5** Host gọi `resolve(candidate, effective_input, asset_revision_ids, external_results)`.
- **S6** Host kiểm tra `GraphicDocument`, tài nguyên được phép, đúng tool, `config_revision`/`expected_revision`; **commit cấu hình + đồ họa như một đơn vị, một revision, một undo**; phản hồi cũ bị loại.
- **S7** Host hiển thị preview/composite; panel hiện lỗi theo `validation_issues`.

Các thao tác chỉ là UI/host thì **không** đi S1–S7: xem nhóm A.

## 3. Matrix thao tác thật → MakeIt → Plugin

### 3.1 Nhóm A — thao tác UI/host, không gọi runtime

| Thao tác thật | Trình tự chuẩn | MakeIt làm | Plugin làm | Hiện tại (evidence) |
|---|---|---|---|---|
| Chưa chọn tool/layer | không có panel, không resolve | không mount property panel, không cấp context | không được gọi | `selectActivePropertyPanel` trả `null` khi `selectedLayers.length === 0` — `FE-build/src/stores/artworkEditorStore.ts:1764-1768` |
| Chọn image layer | mở panel theo `ToolInstance` | đọc cấu hình đã lưu, dựng panel từ khai báo | không được gọi | panel chọn theo `kind === 'dynamic-image'` — `panels/image/index.tsx:12-29`; mode personalize tính lại — `useArtworkPersonalizeMode.ts:32-44` |
| Đổi tab Design ↔ Personalize | đổi panel đang mở | mount panel tương ứng; đổi selection chỉ đổi panel, **không mở rộng quyền** | không được gọi | `PropertyPanelShell.tsx:33,58`; tab lưu ở store |
| Đóng panel (bỏ chọn) | tháo UI + subscription của panel | giữ nguyên dữ liệu tool trong Artwork | không được gọi; **không** chạy initialize/migrate | `clearSelection` set `propertyPanelActiveTab: null` — store `:1006-1018`; dữ liệu nằm trong layer |
| Mở lại panel | mount lại UI | đọc lại cấu hình đã commit | chỉ resolve nếu cần tái tạo preview | tab bị reset khi đổi layout/selection — store `:985/999/1013`, không phải khi chọn lại cùng layer |
| Đổi layout | reset selection | không gọi plugin | không | store `:972-988` |
| Xoá tool | thu hồi context, hủy request | `dispose` (tùy chọn) chỉ dọn tài nguyên runtime; host vẫn dọn kể cả dispose lỗi | chặn callback cũ | chưa có runtime; xoá layer là xoá document — `commonLayerSlice.ts` `removeLayer` |
| Copy / undo | tạo/remap danh tính | không chạy lại thao tác dịch vụ có phí | không | undo nằm trong store (`undoApi`), chưa có ToolInstance |
| Kéo/resize/align | thao tác tài liệu | áp `ToolInstance.transform` **một lần** | không được gọi | `ArtworkLayerTransformSection` + `ImageDesignTab.tsx:15-35` |

### 3.2 Nhóm B — thao tác đổi cấu hình, bắt buộc đi qua `changeConfiguration`

| Thao tác thật | Bước | MakeIt | Plugin | Hiện tại (evidence) |
|---|---|---|---|---|
| Thêm Dynamic Image | S1–S6 | tạo danh tính tool, áp `config_defaults`, gọi `initialize` nếu có, validate + resolve | trả candidate + lỗi; resolve ra đồ họa ban đầu | preset tạo layer `{dynamic:true, allowUpload:true}` rồi mở asset chooser — `useImagePresetPlacement.ts:39-63`, `ImagePresetPanel.tsx:48-51`; **không** validate, **không** default đồ họa |
| Bật/tắt personalize | S1–S6 | đọc `personalize_settings`, gửi event bật/tắt; validate candidate (nguồn bắt buộc theo `required_when`); commit cùng đồ họa | quyết định trạng thái hiệu lực, ẩn/hiện element liên kết (`inactive_input_policy: hide_linked_elements`) | toggle ghi thẳng `allowUpload` **và xoá `selectedCollections` ở cả hai chiều** — `DynamicMediaPersonalizeTab.tsx:56-64` |
| Thêm nguồn (chọn collection) | S1–S6 | gửi `setting_key` của setting nguồn; validate; resolve lại | cập nhật trạng thái hiệu lực + đồ họa | `useLayerConfigIdList.ts:23-30` → `useLayerConfigUpdater.ts:15-28` ghi `selectedCollections` + `commitCanvas`; không validate |
| Bỏ nguồn | S1–S6 | như trên; nếu còn bật mà hết nguồn → `validateConfiguration` phải trả lỗi | giữ/loại giá trị buyer theo quy tắc capability | như trên, **không** có lỗi/warning; toggle vẫn bật |
| Mở asset chooser, đổi library/asset | S1–S6 (nếu đổi `bind` cấu hình) | đổi nguồn thiết kế là thay đổi cấu hình tool, phải qua candidate + validate | quyết định nguồn hợp lệ, reset dữ liệu phụ thuộc | `bindLibraryAssetConfig` xoá `selectedCollections` khi **đổi library id** — `core/personalization/library.ts:63-90`; ghi trực tiếp |
| Xem trước collection (icon mắt) | không phải config | host-only, read-only | không | `PersonalizeCollectionCard.tsx:52-71` + `CollectionItemsDropdown.tsx` |
| Opacity / Appearances | thao tác tài liệu (host), **không** phải plugin setting | áp một lần khi ghép | chỉ khai báo + render nếu muốn tự sở hữu opacity | `ImageDesignTab.tsx:15-35` ghi `updateLayerBounds`; spec cấm áp hai lần nếu plugin đã tính opacity |

### 3.3 Nhóm C — resolve, preview, buyer input

| Thao tác | Bước | MakeIt | Plugin | Hiện tại |
|---|---|---|---|---|
| Preview sau mỗi thay đổi | S4–S7 | giữ preview hợp lệ trước đó **tách khỏi** candidate chưa xong; commit khi hợp lệ | resolve từ candidate | Không có candidate: preview đọc thẳng layer config; buyer preview dựng lại theo `useDynamicBuyerPreviewState` |
| Buyer chọn collection | evaluate input | Option Set lọc nguồn, chỉ chuyển input hiệu lực | nhận `effective_input`, tạo đồ họa | Preview tự chọn collection đầu — `useDynamicBuyerPreviewState.ts:79-81` (trái quy tắc "không tự lấy bộ sưu tập đầu tiên") |
| Buyer chọn ảnh | resolve | kiểm tra quyền/tài nguyên, áp revision hiện hành | trả GraphicDocument dùng AssetRevision | Preview thay `src` + natural size — `previewSource.ts:22-36`; **không** lưu, **không** resolve thật |
| Điều kiện ẩn option | resolve | không đưa giá trị vào input hiệu lực, ẩn element liên kết | nhận input rỗng, không vẽ phần tóc | Không có condition input trong editor preview; condition chỉ có trong mock Option Set |
| Kết quả đến muộn | S6 | loại theo `config_revision`/`buyer_revision_id`; gửi `cancel` | không được ghi đè | Chưa có request nên chưa có bảo vệ; chỉ có "latest pick wins" cho đo ảnh (`latestTokens`) |

## 4. Current Design vs proposed plugin flow

### 4.1 Đang chạy (as shipped)

```
Seller chọn layer ảnh (dynamic)
  → PropertyPanelShell dựng 2 tab viết tay
  → Design: transform + opacity/blending  → store.updateLayerBounds → undo/commit
  → Personalize: toggle allowUpload + checkbox collection
        → useLayerConfigUpdater → store.updateLayerBounds(config) → commitCanvas
  → Preview người mua (chỉ khi tab personalize): đọc config, gọi API collection,
        chọn item → thay src trong bản sao layer → render layout stage
  → Save: serialize toàn bộ config layer vào layout save request (FE)
```

Đặc điểm: **một nguồn sự thật là layer config**; không có candidate, không validate, không revision tool, không phân biệt "cấu hình đang dùng" và "bản nháp". Preview là bản sao layer chỉ để xem.

### 4.2 Đề xuất theo spec

```
Seller chọn tool instance
  → host đọc ToolDefinition: design_settings, personalize_settings, capabilities, asset_sources,
    config_schema, config_defaults
  → panel dựng từ declaration (component + bind + group + order + visible_when/required_when)
  → event UI → host kiểm tra bind/kiểu → changeConfiguration → candidate + validation_issues
  → validateConfiguration(candidate) → resolve(candidate) → GraphicDocument | pending | invalid
  → host kiểm tra + commit config & đồ họa cùng revision (một undo)
  → preview/composite: host áp ToolInstance.transform một lần
  → Option Set đọc capability đang bật + slot để sinh option/binding (P05)
```

Đặc điểm: **plugin sở hữu nghiệp vụ**, MakeIt sở hữu tài liệu, quyền, revision, ghép và lưu. Panel không cấp quyền ghi.

### 4.3 Diff cần thể hiện trong artifact

| Khía cạnh | Đang chạy | Đề xuất |
|---|---|---|
| Nguồn panel | JSX viết tay | declaration của plugin |
| Ghi dữ liệu | ghi thẳng store | candidate → validate → commit |
| Lỗi cấu hình | không có | `validation_issues` + trạng thái `invalid`/`needs_review` |
| Preview | bản sao layer, không resolve | `GraphicDocument` từ `resolve` |
| Đơn vị commit | từng lần ghi config | config + đồ họa, một revision |
| Opacity | thuộc layer (host) | giữ host, trừ khi plugin khai báo và tự render |
| Option Set | mock, không nối tool | capability/slot/binding + source filter |

## 5. Sáu điểm nhạy cảm

### 5.1 Chưa select tool
Hiện tại: `selectActivePropertyPanel` trả `null`, không có panel, không có buyer preview. Không có khái niệm "tool instance đang mở". Spec: không có context thì không resolve; panel chỉ là UI, không phải nơi lưu. **Không cần mô phỏng runtime** cho trạng thái này; artifact chỉ cần hiện canvas + rail trống panel.

### 5.2 Enable/disable
Hiện tại: bật/tắt đều ghi `selectedCollections: []` (`DynamicMediaPersonalizeTab.tsx:56-64`). Nghĩa là **tắt để xem thiết kế gốc sẽ xoá danh sách nguồn**; bật lại phải chọn lại. Spec: tắt thì "không tạo personalize option; element xử lý theo cấu hình công cụ"; P05 yêu cầu giữ thiết lập seller còn hợp lệ. Spec **không** yêu cầu xoá nguồn khi tắt → đây là quyết định sản phẩm, không phải suy ra từ spec. Xem 5.2.1 để biết trạng thái "bật nhưng chưa có nguồn" được xử lý thế nào.

Thêm: buyer preview vẫn render card khi `allowUpload=false` (không check trong `useDynamicBuyerPreviewState`), chỉ hiện "No collections selected" — khác ý "không có option". Và khi chưa pick ảnh (dù có nguồn hay không), `previewLayers` dùng nguyên layer thiết kế (`useDynamicBuyerPreviewState.ts:109-118`) nên **tóc gốc vẫn hiện trong buyer preview**; §11 nói chưa có ảnh hợp lệ thì tóc bị ẩn trong preview người mua.

#### 5.2.1 Bật personalize khi chưa có nguồn: draft hay bắt buộc chặn?

**Trả lời ngắn:** spec **không** bắt UI từ chối thao tác bật, **không** bắt tự tắt lại, **không** bắt báo lỗi modal ngay. Spec cho **lưu bản nháp chưa hoàn chỉnh** với trạng thái riêng, và chỉ chặn **xuất bản** + không sinh Option Set. `validateConfiguration` là cổng **publish**, không phải cổng **save**.

| Nguồn | Trích dẫn nguyên văn | Hệ quả cho case bật + 0 nguồn |
|---|---|---|
| P03, xử lý khi không hoàn tất | "Người bán có thể lưu bản nháp chưa hoàn chỉnh nhưng cần xử lý các lỗi bắt buộc trước khi xuất bản." | Lưu được; lỗi bắt buộc chỉ chặn publish |
| P03, bước 4–5 | "Bản nháp chưa hoàn chỉnh được lưu với trạng thái riêng và không trở thành kết quả hợp lệ để xuất bản." | Có trạng thái riêng cho draft |
| §07 Giao thức | "Bản nháp lỗi có thể lưu với validation_state=invalid hoặc needs_review, nhưng không trở thành kết quả được xuất bản hay mua." | `invalid`/`needs_review` là trạng thái hợp lệ của draft |
| D01 — ToolInstance | `validation_state enum(valid,invalid,needs_review) default=needs_review`; "Không xuất bản khi invalid hoặc cần thao tác chưa hoàn tất."; "Công cụ và cấu hình tồn tại độc lập với panel; commit hợp lệ giữ cấu hình và đồ họa tương ứng cùng revision. Bản nháp lỗi không được xuất bản." | Trạng thái thuộc tool, không thuộc panel |
| §07, bảng thao tác `validateConfiguration` | "MakeIt sử dụng kết quả để quyết định cấu hình có đủ điều kiện xuất bản hay không." | Kết quả validate = điều kiện publish, không phải điều kiện gõ |
| P03, bước 4 | "Yêu cầu về nguồn bắt buộc được đánh giá theo cấu hình hiện tại." | Bật + 0 nguồn là **không đạt** yêu cầu nguồn tại thời điểm đó |
| P05, điều kiện | "Cấu hình công cụ đã có đủ dữ liệu để tạo lựa chọn." | Không sinh option khi thiếu nguồn |
| P06, bước 2 và xử lý lỗi | "MakeIt kiểm tra từng công cụ về cấu trúc dữ liệu, nguồn bắt buộc, liên kết dịch vụ, quyền…"; "Nếu một công cụ chưa hợp lệ, MakeIt không xuất bản phiên bản Campaign mới." | Publish bị chặn, cấu hình đang bán giữ nguyên |

**Những điều spec không nói** (nên không được mô phỏng): từ chối event bật; tự đảo toggle về tắt; hiện lỗi đỏ ngay khi bật; xoá tool; chặn lưu Artwork.

**Đề xuất candidate/applied cho model** (nhãn: đề xuất, dựa trên các trích dẫn trên):

| Bước | Hành vi | Trạng thái nhìn thấy |
|---|---|---|
| 1 | Event `toggle-personalize = true` → `changeConfiguration` | Chưa ghi gì; panel giữ nguyên |
| 2 | Plugin trả candidate `{enabled:true, sources:[]}` — việc xoá danh sách checked là **quy ước UI hiện tại**, phải nằm trong logic plugin, không phải host tự ghi | Danh sách nguồn trống, đúng interaction thật |
| 3 | Host đánh giá `asset_sources.required_when` = `{op:'eq', setting_key:'enabled', value:true}` → thiếu nguồn → `ValidationIssue {code, field_path:'/personalize/sources', severity:'error'}` (mã cụ thể do plugin/khai báo quy định) | Panel hiện **trạng thái thiếu**, không phải toast lỗi |
| 4 | `validateConfiguration(candidate)` → error → `ToolInstance.validation_state = invalid` | Draft vẫn được lưu; không có revision publish mới |
| 5 | `resolve(candidate)` → không có `GraphicDocument` mới (invalid) | Canvas seller vẫn hiện tóc thiết kế (spec: thành phần gốc vẫn tồn tại để seller chỉnh); buyer preview **ẩn tóc** vì không có input hợp lệ; đồ họa hợp lệ trước đó (nếu có) được đánh dấu là bản cũ, không trộn với candidate |
| 6 | Option Set | Không sinh/cập nhật option; hiện yêu cầu cấu hình nguồn; không publish được |
| 7 | Seller thêm nguồn → `changeConfiguration` → validate ok → `resolve` ok | Commit config + đồ họa **cùng revision**; `validation_state=valid`; Option Set mới được sinh |
| 8 | Tắt personalize | Candidate `{enabled:false, sources:[]}` (faithful reset) → validate ok (nguồn không bắt buộc khi tắt) → resolve ra thiết kế tĩnh → commit; Option Set không còn option |

> **Ghi chú `setting_key`:** `enabled` trong ví dụ trên chỉ là **sample key** của declaration mẫu, không phải tên field đã có trong FE/BE. `choose-image` là **action UI**, không phải setting boolean, nên không được dùng làm `setting_key` hay trong `required_when`. Ở FE-build, cờ bật/tắt thực tế là `config.allowUpload` (`config?.allowUpload !== false` — `DynamicMediaPersonalizeTab.tsx:48,56-64`); ở BE-build là `config.personalization.enabled`. Plugin phải khai báo key của chính nó; MakeIt map từ `allowUpload`/`personalization.enabled` sang key đó.

Hệ quả UX phải nói rõ trong artifact: vì cả hai chiều đều reset checked list, tắt rồi bật lại **buộc chọn lại nguồn**. Đây là quy ước sản phẩm hiện tại; spec cho phép cả "giữ" và "xoá" miễn là plugin là bên quyết định trong `changeConfiguration`. Nếu sau này muốn giữ nguồn khi tắt, chỉ đổi logic plugin, không đổi hợp đồng.

Cách hiển thị nên dùng: một dòng trạng thái trong Personalize panel ("Chưa đủ nguồn — cần chọn ít nhất một bộ sưu tập trước khi xuất bản"), badge tương ứng ở Option Set, và nút Publish bị chặn kèm lý do. Không dùng toast/modal khi bật.

### 5.3 Source add/remove
Hiện tại: toggle từng collection, ghi mảng id, không có ràng buộc "ít nhất một nguồn khi bật", không có cảnh báo khi rỗng, không có phân biệt "nguồn thuộc library nào" trong UI (library lấy từ asset thiết kế — `resolveAssetLibraryId`). Đổi asset sang library khác sẽ xoá danh sách nguồn (`library.ts:63-90`). Spec: nguồn là `asset_sources` (`asset_kind`, `selection_mode`), thay đổi là config change phải validate; P04 Sync là luồng riêng, không phải toggle editor.

#### 5.3.1 Nguồn mất quyền hoặc tài nguyên invalid — có phải guard của hợp đồng?

**Có, nhưng là guard nhiều lớp, không phải một thông báo ở editor.** Spec không có dòng nào trong bảng §11 mô tả UX khi asset bị xoá/thu hồi quyền; các mệnh đề dưới đây là căn cứ trực tiếp:

| Lớp | Cơ chế | Trích dẫn |
|---|---|---|
| Khai báo + host | `asset_sources[].required` / `required_when`; host kiểm tra sự hiện diện theo cấu hình | "Yêu cầu về nguồn bắt buộc được đánh giá theo cấu hình hiện tại." (P03) |
| Kiểm tra nghiệp vụ | `validateConfiguration` nhận "thông tin tóm tắt về nguồn đã cấp"; trả `ValidationIssue {code, field_path, message, severity}` | §07 bảng thao tác; cấu trúc `ValidationIssue` |
| Option Set | Giá trị mặc định ngoài nguồn / điều kiện mất tham chiếu bị chỉ rõ để sửa; capability mất thì đánh dấu cho seller xử lý | P05 "Cách xử lý khi không thể hoàn tất", bước reconcile |
| Publish | Chặn publish nếu công cụ chưa hợp lệ; kiểm tra nguồn bắt buộc và quyền | P06 bước 2 + "không xuất bản phiên bản Campaign mới" |
| Runtime | Option Set lọc nguồn, chỉ chuyển input hợp lệ; plugin chỉ nhận tài nguyên được cấp | P07 bước 3; "plugin chỉ nhận những tài nguyên đã được cấp" (§07) |
| Huỷ request | Thu hồi quyền → host gửi `cancel`, loại phản hồi muộn | §07 Giao thức |
| Đơn đã mua | Snapshot giữ đồ họa + tài nguyên; quyền bị thu hồi thì `invalidated` bằng dữ liệu lưu mới, **không sửa đơn đã nối** | D04; P10; P09 |
| Sync nguồn | Thiếu tài nguyên/quyền → báo đúng nguồn; cấu hình đang phục vụ giữ nguyên | P04 "Cách xử lý khi không thể hoàn tất" |

Hệ quả cho model/artifact:

- Ở editor: nguồn bị thu hồi làm config **invalid**, không làm mất config; publish chặn; seller thấy đúng nguồn cần sửa.
- Ở buyer: input không hợp lệ bị loại → không có ảnh → tóc ẩn theo `inactive_input_policy: hide_linked_elements`; không tự thay ảnh khác.
- Ở đơn cũ: không đổi; in lại từ snapshot.
- **Không** được mô phỏng "asset mất thì tự chọn ảnh đầu tiên còn lại" — trái §11 (không tự lấy ảnh khác thay).

Nếu đưa case này vào artifact, phải ghi là **guard mô phỏng từ P04/P05/P07**, không phải một dòng trong bảng hành vi §11.

### 5.4 Close/reopen panel
Hiện tại: dữ liệu còn (layer config), nhưng tab bị reset khi đổi layout/selection (`store:985/999/1013`). Chọn lại cùng layer không reset tab (không set trong `selectLayer`). Đóng panel ≠ xoá tool. Spec: đóng panel chỉ tháo UI/subscription; mở lại **không** chạy initialize/migrate; state đã nhận vẫn thuộc Artwork; request đang chờ bị cancel theo phạm vi panel. Điểm cần sửa nếu muốn đúng spec: tab là UI state, không phải tool state — hiện reset là hành vi UI, không phải mất dữ liệu; nhưng "mở lại giữ state" trong tiêu chí nghiệm thu nên hiểu là **dữ liệu**, không phải tab.

### 5.5 Candidate vs applied khi lỗi
Hiện tại: **không tồn tại**. Mọi lần ghi là applied ngay; không có khái niệm "cấu hình ứng viên", "preview hợp lệ trước đó", "bản nháp invalid". Spec: S3–S6; khi lỗi, bản nháp có thể lưu với `validation_state=invalid`/`needs_review` nhưng không thành kết quả publish/mua; preview hợp lệ trước đó phải phân biệt rõ; kết quả cũ trả muộn bị loại. Artifact hiện có `draft` ↔ `config` trong `model.mjs` là mô phỏng đúng hướng này, nhưng **chưa có** `validation_issues`, revision, hay nhánh "request cũ trả về".

### 5.6 Option Set boundary
- Editor chỉ được: bật capability, chọn **nguồn** (library/collection), đặt giá trị thiết kế ban đầu.
- Option Set sở hữu: kiểu hiển thị (Image Swatch/Dropdown), nhãn, help, required, default, điều kiện, giá trị buyer.
- `OptionBinding` nối personalize option → tool + capability + slot; custom option **không** có binding, chỉ tham gia điều kiện/lọc nguồn (`OptionSourceFilter` → mã collection).
- Với 2+ collection: sinh thêm custom option chọn collection; value ↔ collection code; chỉ image option có binding.
- Không auto chọn collection/ảnh đầu tiên; đổi collection không chứa ảnh đang chọn → xoá + ẩn; xuất hiện lại chỉ khôi phục nếu còn hợp lệ.
- Hiện tại: FE Option Set là mock (`useOptionSetsState.ts:30,86,138-146`; `MOCK_*` ở `src/mocks/campaign.ts:81,135`) với `DesignElement {id,name,type,thumbnail,bounds?,layoutIds?}` (`src/types/campaign.types.ts:60-67`) — **không có** tool/capability/slot key, nên không thể biểu diễn `OptionBinding`. BE-build không có mapper option draft. Không được nói "Option Set đã nối Dynamic Image".

## 6. Hai biểu diễn dữ liệu chưa nối

| | FE (editor) | BE-build (prototype) |
|---|---|---|
| Điều kiện nhận diện | `config.dynamic === true` — `core/artwork/layers/image/schema.ts:38-40` | `config.elementType ∈ {image-placeholder, vector-placeholder, dynamic-image, dynamic-vector}` — `artwork.constants.ts:156-171` |
| Dữ liệu bật/tắt | `config.allowUpload` | `config.personalization.enabled` |
| Nguồn | `config.selectedCollections: number[]` + `config.library` (library lấy từ asset thiết kế) | `config.personalization.collectionIds: number[]` |
| Nơi ghi | layout save (config passthrough) — `serialization/artworkSerialization.ts:487-540` | endpoint riêng `PATCH /artwork/{id}/layouts/{layoutId}/layers/{layerId}/personalization` — `artwork.controller.ts:389-405`, `artwork.service.ts:824-953` |
| FE có gọi endpoint? | **Không** — SDK có `artworkControllerUpdateLayerPersonalization` (`sdk.gen.ts:2419`, mutation `react-query.gen.ts:3116`) nhưng không caller ngoài `lib/api` | — |
| Hệ quả | layer tạo trong editor **không có** `elementType` → endpoint BE trả `not_supported`; nếu có `elementType` (import PSD/Canva) thì dữ liệu vẫn nằm ở hai chỗ khác nhau | |

Điều này khớp với `current-system-assessment.md` (hai representation, chưa chứng minh cầu nối). Muốn có plugin contract thì phải chốt **một** biểu diễn chuẩn; audit này không đề xuất sửa code.

## 7. Scenario trung tâm + assets

### 7.1 Sản phẩm và thành phần

Một Artwork duy nhất, bám ví dụ mục 11:

1. **Nền tĩnh**: portrait/tee base — phần không cá nhân hóa, luôn hiển thị theo thiết kế.
2. **Tool Tóc** (Dynamic Image): bật customize, 2 collection, buyer chọn collection + ảnh.
3. **Mũ**: thành phần **tĩnh**, không personalize — dùng để chứng minh "thành phần tĩnh vẫn hiển thị" và hai tool độc lập (không cần asset mũ thật).

### 7.2 Asset đã kiểm tra

`assets/` có 117 PNG 200×200; nhóm tóc:

| Nhóm file | Nội dung | Dùng? |
|---|---|---|
| 65–69 | kiểu tóc ngắn, 5 màu (vàng/đen/đỏ/xám/trắng) | **dùng** (chọn 2 màu) |
| 70–74 | kiểu tóc ngắn thứ hai, 5 màu | **dùng** (chọn 2 màu) |
| 75–79 | lọn tóc hai bên, không phải mái đầy đủ | **không dùng** |
| 108–112 | tóc dài lượn, 5 màu | **dùng** |
| 113–117 | tóc dài xoăn, 5 màu | **dùng** |
| 118–125 | ba kiểu tóc dài/swoosh | không dùng (giữ size artifact) |

Tất cả 200×200, nền trong suốt, cùng khung đầu → thay ảnh không đổi tỉ lệ box (contain-fit), nên so sánh hành vi option không bị nhiễu bởi hình học.

### 7.3 Folder và bộ 8 asset đề xuất

```
docs/artifacts/plugin-editor-anatomy/assets/hair/
  hair-065.png  hair-066.png  hair-070.png  hair-072.png
  hair-108.png  hair-109.png  hair-113.png  hair-115.png
  SOURCES.md
```

- **Tóc ngắn**: `065` (vàng), `066` (đen), `070` (vàng), `072` (đỏ).
- **Tóc dài**: `108` (vàng), `109` (đen), `113` (vàng), `115` (đỏ).
- Tổng ~60 KB → inline base64 khoảng 80 KB, chấp nhận được cho trang self-contained.
- `SOURCES.md`: copy từ `assets/swatch image style (NNN).png` (repo-local, **untracked + ignored**), 200×200, PNG trong suốt, dùng làm mock library nội bộ; **giấy phép chưa xác định** → không phát hành công khai nếu chưa có asset được duyệt.
- Không trỏ trực tiếp vào `assets/` vì folder đó ignored: artifact sẽ vỡ với người clone khác.

### 7.4 Về "bỏ portrait tự vẽ"

Các hair PNG này là **minh họa cartoon có khung đầu rỗng**, không phải ảnh chụp tóc thật. Nếu ghép lên ảnh chân dung thật sẽ lệch phong cách; nếu ghép lên đầu cartoon thì khớp. Đề xuất:

- **A (khuyến nghị)**: nền là đầu/avatar cartoon tối giản (khai báo là hình minh họa), tóc dùng PNG thật trong `assets/hair/`. Ảnh "thật" nằm ở asset library — đúng bản chất Dynamic Image.
- **B**: nền là ảnh chân dung thật có credit — chỉ dùng nếu mục tiêu là minh họa phép ghép, không phải thẩm mỹ.

Không dùng ảnh stock cho tóc vì sẽ tạo cảm giác "asset library có ảnh chụp", sai với dữ liệu hiện có.

### 7.5 Test case trung tâm (map bảng mục 11)

| # | Tình huống | Asset dùng | Nơi quan sát |
|---|---|---|---|
| 0 | Bật customize nhưng chưa chọn nguồn | — | editor: draft `invalid`, vẫn lưu; buyer preview: tóc ẩn; Option Set: không option; publish: chặn |
| 1 | Tắt customize | — | editor: không option; preview: tóc gốc |
| 2 | Một nguồn | Tóc ngắn (4 ảnh) | personalize: không hiện lựa chọn collection; preview: chỉ grid ảnh |
| 3 | Hai nguồn | + Tóc dài | Option Set: custom collection option; preview: swatch collection |
| 4 | Không default | — | preview: chưa chọn gì, tóc ẩn |
| 5 | Default hợp lệ | 108 | preview: chọn đúng collection + ảnh |
| 6 | Đổi collection còn ảnh | 108 nếu có trong cả hai (điều kiện mô phỏng) | preview: giữ ảnh |
| 7 | Đổi collection không còn ảnh | 108 → Tóc ngắn | preview: xoá + ẩn tóc |
| 8 | Ẩn option | — | preview: ẩn tóc |
| 9 | Hiện lại | 108 | preview: khôi phục nếu hợp lệ |
| 10 | Nguồn giảm còn 1 | bỏ Tóc dài | Option Set: giữ custom option + value còn lại |
| 11 | Sync nguồn | — | P04, **không** thuộc artifact editor |
| 12 | Hai dòng sản phẩm | — | order/print, **không** thuộc artifact editor |

Case 6 cần một asset xuất hiện ở cả hai collection. Code hiện tại **không** mô hình hóa membership nhiều collection, và chưa chứng minh library cho phép. Trong model: khai báo rõ đây là **điều kiện mô phỏng** (cùng asset id ở hai collection), không phải năng lực đã xác minh.

### 7.6 Điều phải ghi rõ trong artifact

- Không chạy plugin runtime, không gọi server, không lưu backend.
- Ảnh tóc là asset thật copy từ repo, không phải ảnh minh họa vẽ tay; nền/đầu là hình minh họa.
- Option Set và storefront chỉ là mô phỏng rút gọn.
- Không trình bày "đã nối Option Set", "đã tạo printfile", "đã publish".

## 8. Map artifact → UI thật → spec

| Phần artifact | UI thật | Spec | Nhãn trạng thái |
|---|---|---|---|
| Canvas + layer + toolbar | `ArtworkLeftPanel`, canvas, layer toolbar | tài liệu Artwork | đang chạy |
| Panel Design | `ImageDesignTab` + `ArtworkLayerTransformSection` | host document (transform/geometry), plugin settings nếu khai báo | đang chạy (không phải plugin) |
| Panel Personalize | `DynamicMediaPersonalizeTab`, `PersonalizeHeader`, `CollectionSourcesSection`, `PersonalizeCollectionCard` | `personalize_settings`, `capabilities`, `asset_sources` | đang chạy dạng form viết tay |
| Preview người mua | `MediaBuyerPreviewPanel` + `DynamicMediaBuyerPreview` (card: stage + swatch + grid) | Option Set input → `resolve` → composite | đang chạy (bản sao layer, không resolve) |
| Connector layer ↔ preview | `PersonalizeConnector` | host UI | đang chạy |
| Option Set | mock `OptionSetsEditor` | P05, OptionBinding/OptionSourceFilter | **mock** |
| Nhãn "đề xuất" | — | S1–S7 | **đề xuất** |

## 9. Kế hoạch kiểm chứng cho `editor-model.mjs`

Model mới cần tối thiểu các thao tác và bất biến sau (đặt tên theo hành vi, không theo implementation):

| Thao tác | Bất biến cần assert |
|---|---|
| `select-image` | selection đổi; panel mở đúng tool; **không** đổi config; preview không gọi resolve |
| `open-tab` | chỉ đổi tab; dữ liệu tool không đổi |
| `toggle-personalize` | candidate khác config đang dùng; bật khi 0 nguồn → draft `invalid` **vẫn lưu**, không chặn thao tác; danh sách checked reset theo interaction thật; publish/Option Set bị chặn cho đến khi có nguồn |
| `open-modal` | không đổi config cho đến khi chọn asset; đổi library xoá nguồn (nếu giữ hành vi hiện tại) và phải được validate |
| `add-source` | danh sách nguồn tăng; `validation_state` từ `invalid` → `valid`; option đề xuất đổi từ image-only → collection + image; không tự chọn default |
| `remove-source` | nếu còn ≥1 nguồn: giữ option, loại value không hợp lệ; nếu 0 nguồn khi đang bật: trạng thái `invalid`, không publish |
| `opacity` | thuộc document; không đi qua `changeConfiguration`; không áp hai lần |
| `closepanel` | dữ liệu còn; tab reset (nếu giữ hành vi hiện tại); resolve treo bị cancel; mở lại không init lại |

Bổ sung cho nhánh lỗi (nếu đưa vào model): candidate lỗi → config đang dùng **không** đổi; preview giữ bản hợp lệ trước; hiện `validation_issues`; kết quả cũ trả muộn bị bỏ.

## 10. Quyết định cần owner chốt

1. Tắt personalize có **giữ** danh sách nguồn không? (hiện tại xoá; spec cho phép cả hai, miễn plugin quyết định trong `changeConfiguration`). Artifact giữ interaction thật: reset checked list.
2. Preview có được tự chọn collection đầu tiên không? (spec: không; hiện tại có)
3. Đổi collection không chứa ảnh: xoá + ẩn (spec) — chấp nhận hành vi này chứ?
4. Opacity thuộc host hay plugin? (hiện tại host)
5. Một asset có thể thuộc nhiều collection không? (chưa chứng minh; ảnh hưởng case "giữ ảnh khi đổi collection")
6. Nguồn chỉ trong library của asset thiết kế (hiện tại) hay cho phép chọn library khác (spec: `asset_sources` library|collection)?
7. Ai tạo custom option collection: MakeIt tự sinh (P05) — xác nhận không để seller tự thêm?
8. Có chấp nhận hai biểu diễn dữ liệu (layout config vs personalization endpoint) trong giai đoạn prototype, hay phải chốt một trước khi làm plugin adapter?

## 11. Source index

**FE-build**
- `src/core/artwork/layers/image/schema.ts:38-40` — `isDynamicImageLayer`
- `src/core/artwork/layers/image/definition.ts:4-17` — layer definition IMAGE
- `src/core/personalization/personalizeLayer.ts:16-25` — resolve kind dynamic/placeholder
- `src/core/personalization/library.ts:36-47,63-90,121-133` — library/collection config, reset khi đổi library
- `src/core/artwork/serialization/artworkSerialization.ts:487-540` — image config passthrough
- `src/stores/artworkEditorStore.ts:972-1018,1764-1768` — selection/layout reset tab, no-panel
- `src/stores/artwork/commonLayerSlice.ts:361-369` — tạo image layer với config
- `src/hooks/artwork/editor/useImagePresetPlacement.ts:39-63` — thêm Dynamic Image + config mặc định
- `src/components/artwork/editor/panels/presets/image/ImagePresetPanel.tsx:48-51` — mở asset chooser
- `src/hooks/artwork/editor/useLayerConfigUpdater.ts:15-28` — ghi config trực tiếp + commit
- `src/hooks/artwork/editor/useLayerConfigIdList.ts:23-30` — toggle collection
- `src/hooks/artwork/editor/usePersonalizeSourceCollections.ts:16-52` — nguồn theo library
- `src/components/artwork/editor/panels/shared/personalize/DynamicMediaPersonalizeTab.tsx:43-105` — toggle + sources + empty state
- `.../personalize/PersonalizeHeader.tsx:6-25`, `CollectionSourcesSection.tsx:29-67`, `PersonalizeCollectionCard.tsx:33-72`
- `.../buyerPreview/useDynamicBuyerPreviewState.ts:67-118` — auto chọn collection đầu, pick, preview
- `.../buyerPreview/DynamicMediaBuyerPreview.tsx:50-95` — ẩn swatch khi 1 nguồn, grid ảnh
- `.../buyerPreview/previewSource.ts:9-36` — thay src + natural size
- `src/components/artwork/editor/panels/image/index.tsx:12-39` — chọn tab theo kind
- `src/components/artwork/editor/panels/image/ImageDesignTab.tsx:12-49` — Design hiện tại
- `src/components/artwork/editor/panels/shared/PropertyPanelShell.tsx:24-61` — shell 2 tab
- `src/components/artwork/editor/panels/ArtworkRightPropertyPanels.tsx:36-68` — panel + buyer preview + connector
- `src/hooks/artwork/editor/useArtworkPersonalizeMode.ts:32-44` — điều kiện mở personalize
- `src/components/campaign/option-sets/useOptionSetsState.ts:30,86,92-101,138-146` — mock Option Set
- `src/types/campaign.types.ts:60-67` — `DesignElement` không có tool/capability/slot
- `src/lib/api/sdk.gen.ts:2419`, `src/lib/api/@tanstack/react-query.gen.ts:3116` — SDK personalization không dùng

**BE-build**
- `src/modules/artwork/artwork.constants.ts:156-190` — element types, mapping DYNAMIC_IMAGE → CLIPART, default personalization
- `src/modules/artwork/services/layer.service.ts:23-30,84-108,255-270,349-366` — strip/preserve `config.personalization`, từ chối đổi elementType
- `src/modules/artwork/services/artwork.service.ts:824-953` — endpoint update personalization
- `src/modules/artwork/services/artwork.service.ts:1979-2035` — hydrate personalization khi đọc
- `src/modules/artwork/artwork.controller.ts:389-405` — route PATCH
- `src/modules/artwork/dto/response/layer-personalization.response.dto.ts:4-37` — response shape
- `src/modules/campaigns/contracts/option-type.enum.ts` — enum option (IMAGE_SWATCH…), **không có** mapper option draft cho Dynamic Image trong prototype

**Artifact hiện tại**
- `docs/artifacts/plugin-editor-anatomy/README.md` — phạm vi và tuyên bố
- `docs/artifacts/plugin-editor-anatomy/model.mjs:1-60` — `draft`/`config`/`effective`
- `docs/artifacts/plugin-editor-anatomy/live.js`, `visuals.mjs`, `build.mjs`, `verify.mjs`