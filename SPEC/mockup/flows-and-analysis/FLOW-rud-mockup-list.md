# User Flow: RUD Mockup List (Rename, Update, Delete)

## Metadata

- **Feature:** RUD Mockup List — Rename, Update, Delete Mockup
- **Date:** 2026-03-19
- **Related Stories:** Mockup List, Edit Mockup Title, Save Mockup & Leave Page Confirmation
- **Figma Screens:** [RUD Mockup List](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=2620-74709&m=dev)
- **PO Goal Reference:** Cho phép Seller quản lý mockup đã tạo — đổi tên, chỉnh sửa nội dung, hoặc xóa mockup không cần thiết khỏi danh sách.
- **Analysis Reference:** [ANALYSIS-rud-mockup-list.md](./ANALYSIS-rud-mockup-list.md)
- **Cross-Reference:** [FLOW-create-new-mockup.md](./FLOW-create-new-mockup.md) (cho context Mockup List, Canvas Editor, Save logic)

---

## Entry Point

- **User arrives from:** Side menu → Design area → **Mockup** (active, pink highlight). Hoặc quay về từ Canvas Editor sau khi save/cancel.
- **Preconditions:**
  - User đã đăng nhập vào hệ thống POD
  - User có quyền truy cập module Mockup
  - `mockup_count >= 1` (nếu `mockup_count == 0` → hiển thị Welcome Onboarding, không có RUD actions)
  - Mockup List đã load thành công (grid cards hiển thị)
- **Initial state:**
  - **Screen 1: Mockup List — Default**
  - Grid 4 cột hiển thị mockup cards (thumbnail + name + timestamp "3 months ago")
  - Top nav: Title "Mockup", Search input, Sort by dropdown (default: "Newest edited"), nút "+ New Mockup"
  - Side menu: Mockup item highlighted (active)
  - Infinite scroll: initial load 20 mockups (ref Mockup List)

---

## Happy Path

### Happy Path A: Rename Mockup

> **Scenario:** User muốn đổi tên một mockup trong danh sách.

1. User **hover** lên một card mockup trong grid
   → System hiển thị **Screen 2: Card Hover — Context Actions**
   → State: Card thumbnail highlight. Context action buttons xuất hiện: **Edit pen ✏️** + **Delete trash 🗑**. Tên mockup vẫn hiển thị dạng static text (ellipsis nếu dài: "Mockup dành cho...")

2. User click **pen icon ✏️** (Edit button)
   → System chuyển sang **Screen 3: Inline Rename**
   → State: Tên mockup static text được **thay thế** bằng ô nhập tên inline (có con trỏ nhấp nháy) + nút xác nhận ✓. Input pre-filled với tên hiện tại, text được select toàn bộ

3. User **nhập tên mới** vào CardTitleField
   → System cập nhật giá trị input real-time
   → Validation (ref Edit Mockup Title):
   - Max **100 ký tự** — input không cho nhập thêm khi đạt limit
   - Không cho phép **empty** — nếu xóa hết text, giữ trạng thái active (xem Edge Case #1)
   - **Tên có thể trùng** — không cần unique name validation

4. User nhấn **Enter** hoặc click **icon ✓ (CardTitleFieldBtn)** để confirm
   → System lưu cập nhật tên mới của mockup
   → Quay về **Screen 1: Mockup List — Default** với tên đã cập nhật
   → Card hiển thị tên mới + timestamp "updated_at" cập nhật

5. **Result:**
   - Mockup name được cập nhật thành công trong danh sách
   - Grid cards giữ nguyên vị trí (sort order có thể thay đổi nếu đang sort by Alphabetical)
   - Không có toast notification cho rename (inline update đủ feedback)

---

### Happy Path B: Update Mockup (Open Canvas Editor)

> **Scenario:** User muốn chỉnh sửa nội dung một mockup đã tạo.

1. User **click vào card mockup** (click thumbnail hoặc card area)
   → System navigate sang **Screen 3.2: Canvas Editor**
   → State: Full-page editor load với mockup data:
   - Top nav: Logo mini + title (mockup name, editable) + Editor/Preview tabs + Save button
   - Left sidebar: Print area, Image, Layer tools
   - Canvas: hiển thị base image + print area (nếu có)
   - Bottom toolbar: Select, Hand, Undo/Redo, Zoom, Help

2. User **chỉnh sửa mockup** trong Canvas Editor
   → Các thao tác tương tự Create flow (ref FLOW-create-new-mockup.md):
   - Thêm/xóa/chỉnh print area
   - Điều chỉnh position, size, transform
   - Edit layers, properties (opacity, blending, artwork placement)
   - Switch giữa Editor ↔ Preview tab

3. User click **"Save"** (pink button, top nav)
   → Save button logic (ref Save Mockup & Leave Page Confirmation):
   - **Enabled:** khi có ≥1 mockup có print area
   - **Disabled** (opacity 50%): khi chỉ có 1 mockup và chưa có print area. Tooltip: "Add at least one print area to save"
   → System lưu cập nhật thông tin Mockup vào thư viện
   → Quay về **Screen 1: Mockup List** hoặc stay in Editor (TBD)
   → Toast notification ✅ "Mockup saved" (bottom-right, auto-dismiss 3s, ref Save Mockup & Leave Page Confirmation)

4. **Result:**
   - Mockup data (base image + print area config + metadata) được cập nhật
   - Mockup List hiển thị card với thumbnail + timestamp mới

---

### Happy Path C: Delete Mockup

> **Scenario:** User muốn xóa một mockup không cần thiết.

1. User **hover** lên một card mockup trong grid
   → System hiển thị **Screen 2: Card Hover — Context Actions**
   → State: Edit pen ✏️ + Delete trash 🗑 buttons xuất hiện

2. User click **trash icon 🗑** (Delete button)
   → System mở **Screen 3.1: Delete Confirmation Modal**
   → State: Lớp phủ làm mờ nền + Modal căn giữa màn hình:
   - Title: **"Delete this mockup?"** (T24/Semibold)
   - Description: mô tả hậu quả của việc xóa
   - Buttons: **"Cancel"** (nút phụ) + **"Delete"** (nút hành động chính/xóa theo thiết kế Figma)

3. User click **"Delete"** button
   → System thực hiện xóa mockup và toàn bộ dữ liệu phụ thuộc của mockup đó
   → Modal đóng → **Screen 4.1: Mockup List — Success Toast**
   → State:
   - Card vừa xóa: **opacity:0** (ẩn đi, animation TBD — xem Edge Case #8)
   - Toast notification: ✅ **"Mockup deleted"** (tự động đóng sau vài giây)
   - Grid re-layout: các cards còn lại tự động sắp xếp lại

4. **Result:**
   - Mockup bị xóa khỏi database và Mockup List
   - `mockup_count` giảm 1
   - Nếu `mockup_count == 0` sau delete → chuyển sang Welcome Onboarding (ref Edge Case #7)
   - Toast xác nhận thành công, auto-dismiss sau 5s, không có action button bổ sung (không undo)

---

## Alternative Paths

### ── Nhóm 1: Rename ──

### Path A: Cancel Rename — Nhấn Escape

- **Trigger:** User đang ở Screen 3 (Inline Rename), muốn hủy thao tác rename
- **Flow:**
  1. User nhấn **Escape** (keyboard)
  2. System đóng inline input → quay về **Screen 1** hoặc **Screen 2** (hover state)
  3. Tên mockup **revert lại giá trị cũ** (không thay đổi)
- **Result:** Rename bị hủy, tên giữ nguyên giá trị cũ

### Path B: Click Outside khi đang Rename

- **Trigger:** User đang nhập tên mới ở Screen 3, click ra ngoài CardTitleField
- **Flow:**
  1. User click ra ngoài input field
  2. System **highlight lại vào input rename** (focus trở lại)
  3. Nếu input đang **trống** (user đã xóa hết text) → hiển thị **inline error**: "Mockup name cannot be empty" (input border đỏ)
  4. Nếu input có giá trị → hiển thị thông báo cần lưu new name
  5. User **bắt buộc phải hoàn thành rename** (Enter/✓) hoặc hủy (Escape) trước khi thực hiện action khác
- **Result:** Không auto-save, không cancel. User phải chủ động confirm hoặc cancel rename

### Path C: Rename để trống

- **Trigger:** User xóa hết text trong CardTitleField rồi confirm
- **Flow:**
  1. User xóa hết text → nhấn Enter / click ✓
  2. System validate → fail (empty name)
  3. Hiển thị **inline error**: **"Mockup name cannot be empty"** (input border đỏ)
  4. Input giữ active state — buộc user nhập tên hợp lệ
- **Result:** Rename không thực hiện. Input giữ focus, user phải nhập tên
- **Ref:** Edit Mockup Title

### ── Nhóm 2: Update (Canvas Editor) ──

### Path D: Quay về Mockup List từ Canvas Editor (không save)

- **Trigger:** User đang ở Canvas Editor, muốn quay về Mockup List mà không save
- **Flow:**
  1. User click **browser Back button** hoặc navigate away
  2. **Logo** ở top-left là **view-only** (không click được, không có navigation)
  3. Nếu có unsaved changes → hiển thị **popup xác nhận rời trang** (ref Save Mockup & Leave Page Confirmation Edge Case #6):
     - ① Confirm rời trang → navigate về **Screen 1: Mockup List**, data chưa save sẽ mất
     - ② Continue editing → đóng popup, giữ nguyên editor
  3. Nếu không có unsaved changes → navigate thẳng về Mockup List
- **Result:** User quay về Mockup List. Nếu có changes chưa save → mất dữ liệu (after confirm)

### Path E: Edit Mockup Title trong Canvas Editor

- **Trigger:** User đang ở Canvas Editor, muốn đổi tên mockup (tương tự rename nhưng ở context khác)
- **Flow:**
  1. User click vào **title** ở top nav (có icon pencil)
  2. Title chuyển sang **inline input field** (active state, border highlight)
  3. User nhập tên mới → nhấn **Enter** hoặc click **icon ✓**
  4. System validate (max 100 chars, non-empty — ref Edit Mockup Title) → save
- **Result:** Mockup title được cập nhật (trong editor và Mockup List)
- **Ref:** Edit Mockup Title, Path F trong FLOW-create-new-mockup.md

### ── Nhóm 3: Delete ──

### Path F: Cancel Delete — Click "Cancel" trong modal

- **Trigger:** User mở Delete modal nhưng đổi ý không muốn xóa
- **Flow:**
  1. User click **"Cancel"** button trong Delete Confirmation Modal
  2. System đóng modal → quay lại **Screen 2** (Card Hover state, context actions vẫn hiển thị)
- **Result:** Mockup không bị xóa. Modal đóng, quay lại trạng thái trước

### Path G: Click overlay — không đóng modal

- **Trigger:** User click vào vùng overlay bên ngoài modal
- **Flow:**
  1. User click vào vùng lớp phủ nền xung quanh modal
  2. **Modal không đóng** — chỉ có 2 buttons (Cancel / Delete) mới có interaction
- **Result:** Không có gì thay đổi. User bắt buộc phải chọn Cancel hoặc Delete

### Path H: Delete mockup cuối cùng

- **Trigger:** User delete mockup và `mockup_count` trở về 0
- **Flow:**
  1. User thực hiện Happy Path C (delete)
  2. Sau khi delete thành công, `mockup_count == 0`
  3. System chuyển sang **Welcome Onboarding** (Screen 1 từ FLOW-create-new-mockup)
- **Result:** Mockup List trống → hiển thị Welcome Onboarding với CTA "Create your first mockup"

---

## Edge Cases

| # | Scenario | Trigger | Expected Behavior |
|---|----------|---------|-------------------|
| 1 | **Rename — tên trống** | User xóa hết text trong CardTitleField rồi confirm | Inline error: "Mockup name cannot be empty" (input border đỏ). Input giữ active — buộc nhập tên hợp lệ. Ref Edit Mockup Title |
| 2 | **Rename — tên trùng** | User nhập tên mockup đã tồn tại | **Cho phép** — tên có thể trùng, không cần unique validation |
| 3 | **Rename — max length** | User nhập >100 ký tự | Input không cho nhập thêm khi đạt 100 chars. Ref Edit Mockup Title |
| 4 | **Rename — click outside (có text)** | User click ra ngoài input đang có giá trị | Focus lại vào input + thông báo cần lưu new name. Buộc hoàn thành rename trước |
| 4.1 | **Rename — click outside (input trống)** | User xóa hết text rồi click ra ngoài | Focus lại input + inline error: "Mockup name cannot be empty" (input border đỏ). Buộc nhập tên hợp lệ |
| 5 | **Rename — keyboard** | User nhấn Enter hoặc Escape | Enter → confirm rename (API PATCH). **Escape → cancel rename + revert tên cũ** (confirmed) |
| 6 | **Rename — tên quá dài hiển thị** | Mockup name dài hơn card width | Text bị truncate với "..." trên card (T16/Semibold, 1 line). CardTitleField hiển thị đầy đủ (có scroll ngang nếu cần) |
| 7 | **Delete — mockup cuối cùng** | Delete khi chỉ còn 1 mockup | Sau delete → `mockup_count == 0` → chuyển sang Welcome Onboarding screen |
| 8 | **Delete — card animation** | Sau khi API delete thành công | Card bị xóa có opacity:0 (ẩn đi) theo Frame 4.1. Grid re-layout. **Chưa rõ** fade-out duration và animation type (smooth collapse hay instant) — cần define |
| 9 | **Delete — API failed** | Network error khi gọi API DELETE | Toast error: "Delete failed. Please try again." Modal giữ nguyên. User có thể retry click "Delete" hoặc cancel |
| 10 | **Delete — loading state** | Đang chờ API DELETE response | **Chưa có trong design.** Đề xuất: Delete button hiển thị spinner + disabled. Cancel button disabled khi loading |
| 11 | **Rename — API failed** | Network error khi gọi API PATCH rename | Toast error: "Rename failed. Please try again." Input giữ giá trị mới, user có thể retry (Enter/✓) |
| 12 | **Multiple hover** | User hover liên tục qua nhiều cards | Chỉ card đang hover hiển thị context actions. Khi mouse rời card → context actions ẩn đi |
| 13 | **Sort order thay đổi sau rename** | User rename mockup khi đang sort by Alphabetical | Sau rename → grid re-sort theo thứ tự mới (card có thể đổi vị trí). Sort by "Newest edited" → card vừa rename nhảy lên đầu (updated_at thay đổi) |
| 14 | **Search + Rename** | User đang filter bằng search, rename mockup | Nếu tên mới không match search query → card có thể biến mất khỏi filtered results |
| 15 | **Search + Delete** | User đang search, delete mockup trong kết quả | Card bị xóa khỏi filtered results. Nếu filtered results trống → hiển thị No Results screen (ref Mockup List) |
| 16 | **Concurrent editing — rename** | 2 users rename cùng 1 mockup | **Last-write-wins** (confirmed). User confirm sau ghi đè tên. Không cần optimistic lock vì tên cho phép trùng |
| 17 | **Concurrent editing — delete khi đang edit** | User A delete mockup mà User B đang edit trong Canvas Editor | User B nhận toast error: "This mockup has been deleted by another user" + auto-redirect về Mockup List sau 3s (confirmed) |
| 18 | **Card grid re-layout sau delete** | Grid cần relayout khi 1 card bị remove | Các card phía dưới/sau dịch lên lấp chỗ trống. Infinite scroll: nếu grid ngắn hơn viewport → auto-fetch thêm batch |
| 19 | **Rename — default name pattern** | Mockup mới được tạo | Tên mặc định: "Mockup #N" (N = global counter, tăng tiến, không reset khi xóa, không lấp số). Ref Edit Mockup Title |
| 20 | **Toast stacking** | Nhiều actions liên tiếp (delete rồi delete ngay) | Toast mới **stack** bên trên toast cũ (để user nhận đủ thông tin). Max stack: 3 toasts. Toast cũ nhất tự động dismiss khi quá 3 |
| 21 | **Responsive layout** | User truy cập từ thiết bị khác nhau | Bố cục lưới tự động co giãn số cột theo kích thước màn hình (desktop 4 cột → tablet 3 cột → mobile 2 cột theo thiết kế responsive Figma). Các thao tác hover trên thẻ có cơ chế thay thế trên thiết bị cảm ứng. |
| 22 | **Modal overlay — click outside** | User click vào overlay bên ngoài Delete modal | **Không đóng modal.** Chỉ có 2 buttons (Cancel / Delete) mới có interaction. User bắt buộc chọn 1 trong 2 |

---

## Error Handling

| Error | Trigger | User Sees | Recovery |
|-------|---------|-----------|----------|
| **Rename failed** | Network error khi gọi API PATCH | Toast error: "Rename failed. Please try again." | User retry bằng Enter/click ✓. Input giữ giá trị mới |
| **Rename — empty name** | User confirm với tên trống hoặc click outside khi input trống | Inline error: "Mockup name cannot be empty" (input border đỏ) + focus lại input | User nhập tên hợp lệ rồi confirm lại |
| **Delete failed** | Network error khi gọi API DELETE | Toast error: "Delete failed. Please try again." | User click "Delete" lại hoặc cancel. Modal giữ nguyên |
| **Delete — connection lost** | Mất kết nối giữa chừng khi delete | Toast error: "Connection lost. Please check your network and try again." | Auto-retry khi reconnect hoặc user retry manually |
| **Save failed (Editor)** | Network error khi save trong Canvas Editor | Toast error: "Save failed. Please try again." | User click Save lại. Data trên editor giữ nguyên. Ref Save Mockup & Leave Page Confirmation |
| **Load mockup list failed** | Tải danh sách mockup thất bại | Toast error + Retry option | User click retry hoặc refresh trang |
| **Load canvas editor failed** | Tải dữ liệu mockup khi mở editor thất bại | Toast error: "Failed to load mockup. Please try again." | User quay về Mockup List, click card lại |

> ⚠️ **Error pattern:** Toast notification cho **runtime errors** (network, API fail). **Inline error** cho **validation errors** (tên trống). Consistent với pattern đã define trong FLOW-create-new-mockup.md.

---

## Notes

### Confirmed Rules (từ trao đổi với Designer/PO)

- ✅ **Rename trigger:** Click **pen icon ✏️** ở Screen 2 (hover state) → chuyển sang Screen 3 (inline rename)
- ✅ **Rename — Escape:** Hủy rename + revert tên cũ
- ✅ **Rename validation:** Max 100 chars, cannot be empty. **Tên có thể trùng** (không cần unique). Follow Edit Mockup Title
- ✅ **Rename — click outside:** Focus lại input. Nếu input trống → inline error "cannot be empty". Nếu có giá trị → thông báo cần lưu. User bắt buộc hoàn thành rename
- ✅ **Rename toast:** Không cần toast cho rename success (inline update đủ feedback)
- ✅ **Logo (Canvas Editor):** View-only, không click được, không có navigation
- ✅ **Delete toast:** "Mockup deleted" tự đóng sau vài giây, không có action button bổ sung (no undo, no close)
- ✅ **Delete animation:** Card opacity:0 (ẩn đi), grid re-layout. Transition animation chưa define
- ✅ **Pagination:** Infinite scroll 20 items/batch, skeleton cards loading, "↑ Back to top" khi >40 items. Follow Mockup List
- ✅ **Sort by:** Newest edited (default), Oldest edited, A-Z, Z-A. Follow Mockup List
- ✅ **Search:** Fuzzy/partial match, Enter to submit (không real-time). Follow Mockup List
- ✅ **Right-click context menu:** Không support. Chỉ hover actions
- ✅ **Multi-select delete:** Không hỗ trợ. Single delete only
- ✅ **Delete modal overlay:** Click overlay không đóng modal. Chỉ Cancel / Delete buttons có interaction
- ✅ **Toast stacking:** Toasts stack (không replace) để user nhận đủ thông tin. Max 3 toasts, cũ nhất tự dismiss
- ✅ **Responsive:** Có hỗ trợ. Desktop 4 col, Tablet 3 col, Mobile 2 col
- ✅ **Concurrent editing:** Last-write-wins + Polling (Phase 1). Phase 2: WebSocket/SSE cho Canvas Editor. Xem mục đề xuất bên dưới
- ✅ **Empty state:** `mockup_count == 0` → Welcome Onboarding screen
- ✅ **Loading state:** Skeleton cards với progress bar (visual pattern similar to Upload Mockup Image Screen 4, chỉ dạng loading, không có text "X uploading")
- ✅ **Save button disabled:** Theo Save Mockup & Leave Page Confirmation — disabled khi chỉ có 1 mockup chưa có print area

### Câu hỏi còn lại cần clarify

- ❓ **Delete card animation:** Fade-out duration? Grid re-layout animation (smooth collapse hay instant)? → **Cần confirm với Design**

### Quy tắc hành vi bổ sung

- **Rename:** Không bắt buộc tên duy nhất (`non-unique`), tự động sắp xếp lại lưới sau khi đổi tên nếu đang chọn chế độ Sort theo tên hoặc thời gian chỉnh sửa.
- **Delete:** Nếu xóa thất bại thì khôi phục lại thẻ mockup và báo lỗi; khi xóa thành công sẽ dồn lại lưới và tự tải thêm nếu danh sách ngắn lại và vẫn còn trang tiếp theo.
- **Toast stacking:** Hiển thị tối đa 3 thông báo cùng lúc theo cơ chế FIFO (thông báo cũ nhất tự ẩn khi có thông báo mới thứ 4).
- **Logo trên Top-nav:** Chỉ để nhận diện thương hiệu, không có thao tác click chuyển trang.

### Cross-feature references

- 📌 **Canvas Editor internals** (print area CRUD, layers, toolbar tools): xem FLOW-create-new-mockup.md
- 📌 **Warp, Skew, Perspective tools:** xem analysis riêng (TBD)
- 📌 **Duplicate mockup:** chưa có design — sẽ bổ sung ở feature khác nếu cần

### Đề xuất: Concurrent Editing Strategy

> **Nghiên cứu:** Các design tools (Figma, Canva) xử lý concurrent editing theo nhiều cách khác nhau:
> - **Figma:** Dùng CRDTs (Conflict-Free Replicated Data Types) cho real-time collaboration — phức tạp, phù hợp cho collaborative design tools
> - **Canva:** Dùng real-time updates + live cursors + version history — phù hợp cho content creation tools
> - **Notion/Google Docs:** Dùng Operational Transforms (OT) cho text, last-write-wins cho metadata
>
> Cho POD app (scope đơn giản hơn), **đề xuất approach Last-write-wins + Real-time notification**:

#### Đề xuất Solution: Last-write-wins + Toast Notification

| Scenario | Strategy | User Experience |
|----------|----------|-----------------|
| **2 users rename cùng mockup** | **Last-write-wins** — user confirm sau ghi đè tên | User A rename → save. User B rename → save (ghi đè). Không conflict vì tên cho phép trùng |
| **User A delete, User B đang xem list** | **Real-time update** — list auto-refresh | User B thấy card biến mất (fade-out) + toast info: "A mockup was deleted by another user" |
| **User A delete, User B đang edit trong Canvas** | **Server push notification** — redirect User B | User B nhận toast error: "This mockup has been deleted by another user" → auto-redirect về Mockup List sau 3s |
| **User A rename, User B đang xem list** | **Passive update** — next refresh sẽ hiển thị tên mới | Không cần real-time cho rename. User B thấy tên mới khi refresh/re-fetch |

**Implementation approach:**

| Layer | Giải pháp | Complexity |
|-------|-----------|------------|
| **Backend** | Soft-delete (trường `deleted_at`) + `updated_at` timestamp | Low |
| **Frontend — List** | Polling mỗi 30s hoặc re-fetch khi focus tab | Low |
| **Frontend — Editor** | WebSocket hoặc Server-Sent Events (SSE) để detect mockup bị delete | Medium |
| **Conflict resolution** | Last-write-wins (so sánh `updated_at`) | Low |

> 📌 **Khuyến nghị:** Phase 1 dùng **polling + last-write-wins** (low effort). Phase 2 nếu cần real-time thì upgrade lên **WebSocket/SSE** cho Canvas Editor.
>
> ⚠️ **Note cho Dev team:** Đây là đề xuất từ BA dựa trên nghiên cứu UX. Dev team cần **đánh giá và đưa ra phương án bổ sung** dựa trên technical base hiện tại (infrastructure, stack, performance constraints) để chọn giải pháp phù hợp nhất.

---

## Knowledge Pointers

<!-- Link related knowledge documents from .makeit/knowledge/ -->
<!-- This section helps future sprints find relevant context -->

| Doc ID | Relevance |
|--------|-----------|
| ANALYSIS-rud-mockup-list | Phân tích Figma design chi tiết cho feature RUD Mockup List — screens, components, interaction states, design tokens |
| FLOW-create-new-mockup | User flow gốc cho Create Mockup — context cho Canvas Editor, Save logic, Mockup List behaviors |
| Mockup List | Mockup List: infinite scroll, search, sort by, skeleton cards |
| Edit Mockup Title | Edit Mockup Title: rename validation rules, inline error states, counter pattern |
| Save Mockup & Leave Page Confirmation | Save Mockup: Save button disabled conditions, toast, data persistence |

> 💡 Populate during deliverable creation. Use `/makeit:search-kb` to find relevant docs.
> Leave empty if no relevant knowledge docs exist yet.
