# User Flow: Create New Mockup

## Metadata

- **Feature:** Create New Mockup
- **Date:** 2026-03-17
- **Related Stories:** Welcome Onboarding, Mockup List, Upload Mockup Image, Select Mockup Template, Confirm & Open Editor, Cancel Mockup Creation, Add Print Area, Configure Print Area, Multi-Mockup Carousel, Edit Mockup Title, Preview Test Artwork, Replace & Edit Artwork Placement, Multi-Print Area Preview, Save Mockup & Leave Page Confirmation
- **Figma Screens:** [Create Mockup — Happy Flow](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=1567-30748&m=dev)
- **Figma Screens (Title Edit):** [Update Title in Top Nav](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=2580-50477&m=dev)
- **PO Goal Reference:** Cho phép Seller tạo mockup sản phẩm để preview artwork trên product trước khi publish. Mockup giúp seller hình dung được sản phẩm cuối cùng, tăng tỉ lệ chốt design.
- **Analysis Reference:** [ANALYSIS-create-new-mockup.md](./ANALYSIS-create-new-mockup.md)

---

## Entry Point

- **User arrives from:** Side menu → Design area → **Mockup** (active, pink highlight)
- **Preconditions:**
  - User đã đăng nhập vào hệ thống POD
  - User có quyền truy cập module Mockup
  - User có ít nhất 1 product photo hoặc access vào template library
- **Initial state:**
  - Nếu `mockup_count == 0` → hiển thị **Screen 1: Welcome Onboarding** (video hướng dẫn + CTA "Create your first mockup")
  - Nếu `mockup_count >= 1` → hiển thị **Screen 1.1: Mockup List** (grid danh sách mockup + nút "+ New Mockup")

---

## Happy Path

> **Scenario:** User lần đầu vào Mockup, upload product photo, tạo mockup với print area, test artwork, và save.

### Phase 1: Entry

1. User truy cập menu **Mockup** (side menu)
   → System kiểm tra `mockup_count`
   → Hiển thị **Screen 1: Welcome Onboarding** (vì `mockup_count == 0`)
   → State: Video hướng dẫn, lời chào "Welcome {userName} to Mockup", CTA "Create your first mockup"

2. User click **"Create your first mockup"**
   → System mở **Screen 2: Select Mockup Modal — Empty State**
   → State: Modal full-screen, tab "Product photo uploaded" active, right content = empty state ("Drag and drop an image, or Browse")

### Phase 2: Select Mockup (Upload Photo)

3. User click **"Browse"** (inline link pink) trong empty state
   → System mở **Screen 3: OS File Picker** (overlay)
   → State: macOS Finder / Windows Explorer hiển thị

4. User chọn file(s) ảnh → click **"Open"**
   → System bắt đầu upload → hiển thị **Screen 4: Uploading State**
   → State: "X uploading..." text, skeleton cards + progress bar cho từng ảnh

5. Upload hoàn tất
   → System chuyển sang **Screen 5: Uploaded Complete**
   → State: "X uploaded" text, image cards hiển thị thumbnail + tên file, checkbox chưa chọn. Empty state biến mất, nút "Upload image" (outlined) xuất hiện.

6. User click chọn 1 hoặc nhiều ảnh (checkbox ✅ hồng)
   → System chuyển sang **Screen 6: Image Selected**
   → State: Ảnh được selected có pink border + ✅. Bottom bar hiển thị thumbnail(s) ảnh đã chọn + nút "Add to editor" chuyển sang **active (pink)**

7. User click **"Add to editor"**
   → System đóng modal → mở **Screen 7: Canvas Editor — Initial**
   → State: Base image (T-shirt) đã load trên canvas. Left sidebar 3 tab (Print area, Image, Layer). Canvas hiển thị CTA overlay "Add a print area to get started"

### Phase 3: Canvas Editor

8. User click **"Add print area"** (pink button trên CTA overlay)
   → System thêm print area → chuyển sang **Screen 8: Canvas Editor — Full**
   → State: Print area (xanh nhạt) xuất hiện trên canvas với drag handles. Top toolbar active: Test with artwork, Skew, Perspective, Warp, Add mask, Copy, More (⋮). Right panel: Alignment, Transform (W, H, Rotation), Appearances (Opacity, Blending), Artwork placement (9-grid), Artwork fill (Fill dropdown). Layer panel: Print Area, image-name, Background.

9. User điều chỉnh print area:
   - **Di chuyển/Resize:** Drag handles để thay đổi vị trí, kích thước (W, H)
   - **Transform:** Nhập trực tiếp giá trị vào Properties panel (W, H, Rotation)
   - **Toolbar actions:** Skew, Perspective, Warp, Add mask (optional)
   - **Properties:** Opacity, Blending mode, Artwork placement (9-grid), Artwork fill
   → System cập nhật print area real-time trên canvas

10. User click **"Preview"** tab (top nav toggle)
    → System chuyển sang **Screen 9: Preview — Empty Artwork**
    → State: 2-panel card. Left: "Mockup #1" (mockup name hiện tại) hiển thị base image. Right: "Test artwork" empty state ("Add an image to preview how it behaves in print area" + "Add image" pink button)

### Phase 4: Preview & Save

11. User click **"Add image"** (pink CTA)
    → System mở **Screen 10.1: OS File Picker** (overlay)
    → State: File picker hiển thị

12. User chọn artwork file → click **"Open"**
    → System upload + auto-render artwork lên mockup
    → Hiển thị **Screen 11.1: Artwork Loaded** (transitional — loading/processing)
    → System tự động kiểm tra chất lượng artwork (pixel-ratio check)
    → Chuyển sang **Screen 12.1: Rendered Mockup + Actions**
    → State: Left panel hiển thị T-shirt với artwork đã render. Right panel hiển thị artwork original + 2 overlay buttons: "Replace image" (pink), "Edit artwork placement" (dark)

13. User review kết quả → click **"Save"** (red button, top nav)
    → System lưu mockup data
    → Chuyển về **Screen 10: Mockup List**
    → State: Danh sách mockup hiển thị mockup vừa tạo + Toast notification ✅ "Mockup created" (bottom-right, auto-dismiss)

14. **Result:**
    - Mockup mới được tạo thành công và xuất hiện trong Mockup List
    - User quay về danh sách với toast xác nhận
    - Mockup bao gồm: base image + print area configuration + metadata (tên, ngày tạo)

---

## Alternative Paths

### ── Nhóm 1: Select Mockup Modal ──

### Path A: Returning User — Tạo mockup từ Mockup List

- **Trigger:** User đã có ≥1 mockup (`mockup_count >= 1`), muốn tạo thêm mockup mới
- **Flow:**
  1. User vào Mockup → hiển thị **Screen 1.1: Mockup List** (không hiện Welcome)
  2. User click **"+ New Mockup"** (top-right, pink CTA)
  3. System mở **Screen 2: Select Mockup Modal — Empty State**
  4. Tiếp tục Happy Path từ Step 3
- **Result:** Giống Happy Path — mockup mới được tạo, quay về Mockup List

### Path B: Chọn Template thay vì Upload Photo

- **Trigger:** User muốn sử dụng template mockup có sẵn thay vì upload ảnh product
- **Flow:**
  1. Tại **Screen 2: Select Mockup Modal**, user click tab **"Or choose templates"**
  2. System hiển thị **Screen 3.1: Template Library** — left sidebar hiển thị categories (Men's clothing, Women's clothing, Kid's clothing, Accessories, Home & Living)
  3. User chọn category → system load danh sách templates tương ứng (grid 4×2)
  4. User có thể filter bằng **"Product type ▾"** dropdown. Product types cho từng category:
     - **Men's clothing:** T-shirts, Polo shirts, Long sleeve shirts, Tank top & Sleeveless, Shorts, Pajamas, Hoodies, Sweaters, Jackets & Coats, Swimwear & Cover ups
     - **Women's clothing:** T-shirts, Polo shirts, Long sleeve shirts, Tank top & Sleeveless, Shorts, Pajamas, Hoodies, Sweaters, Jackets & Coats, Swimwear & Cover ups
     - **Kid's clothing:** T-shirts, Long sleeve shirts, Pajamas, Hoodies, Sweaters, Baby bodysuits, Kid's Jersey, Shorts
     - **Accessories:** Hats, Bags, Socks, Phone cases, Travel accessories, Sports gears
     - **Home & Living:** Ornaments, Blankets, Doormats, Mugs, Decoration, Bed & Bath, Pillows & Covers
  5. User chọn 1 hoặc nhiều **mockup(s)** từ template library (checkbox ✅)
  6. System hiển thị **Screen 6.1: Template Full Selected** — bottom bar hiển thị carousel thumbnails đã chọn + "Add to editor" active
  7. User click **"Add to editor"** → vào Canvas Editor (Step 8 của Happy Path)
- **Result:** Giống Happy Path nhưng base image là template thay vì user-uploaded photo

### Path C: Upload thêm ảnh khi đã có ảnh

- **Trigger:** User đã upload ≥1 ảnh (Screen 5/6), muốn upload thêm
- **Flow:**
  1. Tại **Screen 5/6** (trên tab "Product photo uploaded"), user click nút **"Upload image"** (outlined button, chỉ hiển thị khi đã có ≥1 ảnh)
  2. System mở **Screen 3: OS File Picker**
  3. User chọn thêm files → upload → ảnh mới xuất hiện trong grid
- **Result:** Danh sách ảnh tăng lên, user tiếp tục chọn và "Add to editor"

### Path D: Close Modal — Cancel chọn mockup

- **Trigger:** User mở Select Mockup Modal nhưng muốn cancel
- **Flow:**
  1. Tại **Screen 2** (hoặc bất kỳ state nào của modal), user click **✗ Close** (top-right)
  2. System đóng modal → quay về screen trước đó (Welcome hoặc Mockup List)
- **Result:** Không có mockup nào được tạo. **Ảnh đã upload được giữ lại** trong tab "Product photo uploaded" (persistent image library). Chỉ huỷ selection.

### ── Nhóm 2: Canvas Editor ──

### Path E: Add Multiple Mockups

- **Trigger:** User muốn tạo nhiều mockup variants trong cùng 1 session
- **Flow:**
  1. Tại Canvas Editor (Screen 7/8), user click **"+"** (add mockup) ở bottom carousel
  2. System thêm mockup mới vào carousel → hiển thị **Screen 7.1/8.1** (multi mockups)
  3. Mỗi mockup có **1 print area riêng**:
     - Click mockup đã có print area → **Screen 8** (Canvas Editor — Full) với print area tương ứng
     - Click mockup chưa có print area → **Screen 7** (Canvas Editor — Initial) với CTA "Add print area"
  4. User cấu hình từng mockup riêng biệt
  5. Preview hiển thị carousel tất cả mockups (Screen 9.1/13.1) với prev/next navigation
- **Result:** Nhiều mockup variants được tạo trong 1 session

### Path F: Edit Mockup Title

- **Trigger:** Mockup title mặc định theo pattern **"Mockup #{N}"** (N = số thứ tự tăng tiến, VD: "Mockup #1", "Mockup #2", "Mockup #3"...). User muốn đổi tên.
- **Flow:**
  1. Tại Canvas Editor hoặc Preview, user click vào **title "Mockup #{N}"** (top nav, có icon pencil)
  2. Title chuyển sang **inline input field** (active state)
  3. User nhập tên mới
  4. User nhấn **Enter** hoặc click **icon ✓ (checkmark)** để lưu
- **Rules:**
  - Max length: 100 ký tự
  - Cannot be empty — nếu để trống, giữ lại tên cũ
  - ~~**Name phải unique**~~ → **Bỏ rule.** Tên mockup có thể trùng, không cần check
- **Design reference:** [Update Title in Top Nav](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=2580-50477&m=dev) (3 screens)
- **Result:** Mockup title được cập nhật

### Path G: Switch giữa Editor và Preview

- **Trigger:** User muốn chuyển qua lại giữa Editor và Preview
- **Flow:**
  1. Tại top nav, user click tab **"Preview"** (khi đang ở Editor) hoặc **"Editor"** (khi đang ở Preview)
  2. System chuyển đổi view tương ứng
  3. Data được giữ nguyên (print area config, artwork, mockup state)
- **Result:** User có thể chỉnh sửa → preview → chỉnh sửa lại linh hoạt

### ── Nhóm 3: Preview & Artwork ──

### Path H: Replace Artwork trong Preview

- **Trigger:** User đang ở Preview (Screen 12.1), muốn thay đổi artwork đang test
- **Flow:**
  1. User click **"Replace image"** (pink overlay button)
  2. System mở **OS File Picker**
  3. User chọn artwork mới → Open
  4. System re-render mockup với artwork mới → quay về Screen 12.1 (updated)
- **Result:** Artwork mới được render trên mockup, user có thể save hoặc tiếp tục chỉnh

### Path I: Edit Artwork Placement từ Preview

- **Trigger:** User đang ở Preview (Screen 12.1), muốn chỉnh lại vị trí artwork trong print area
- **Flow:**
  1. User click **"Edit artwork placement"** (dark overlay button)
  2. System chuyển về **Canvas Editor** (tab Editor), **auto-focus vào print area tương ứng** (print area được select sẵn, properties panel hiển thị)
  3. User chỉnh sửa print area (resize, transform, alignment, etc.)
  4. User click **"Preview"** tab để quay lại kiểm tra kết quả
- **Result:** Artwork placement được cập nhật, user có thể save

### Path J: Preview Mockup có nhiều Print Areas — Test nhiều Artworks

- **Trigger:** Mockup có nhiều hơn 1 print area (VD: front + back, sleeve left + sleeve right)
- **Flow:**
  1. User vào **Preview** → **Screen 9** hiển thị empty state cho artwork
  2. Right panel "Test artwork" cho phép user upload artwork cho **từng print area riêng biệt**
  3. User click **"Add image"** → chọn artwork → system render lên print area tương ứng
  4. User lặp lại cho các print areas còn lại — mỗi print area có artwork riêng, nhưng **artwork có thể trùng nhau** (cùng 1 ảnh dùng cho nhiều print areas)
  5. **Đề xuất:** Cân nhắc option **"Apply artwork to all print areas"** — upload 1 artwork và apply cho tất cả print areas cùng lúc (giảm thao tác lặp)
  6. Left panel hiển thị mockup với **tất cả artworks đã render** trên tất cả print areas
  7. User có thể **"Replace image"** hoặc **"Edit artwork placement"** cho từng print area
- **Rules:**
  - Mỗi print area được test artwork **độc lập** (kể cả khi dùng chung 1 artwork)
  - Artwork quality check áp dụng **riêng cho từng print area** (so sánh artwork_px vs print_area_px tương ứng)
  - User có thể test 1 hoặc nhiều print areas — không bắt buộc test tất cả
- **Result:** Mockup hiển thị đầy đủ artworks trên tất cả print areas đã được test

---

## Edge Cases

| # | Scenario | Trigger | Expected Behavior |
|---|----------|---------|-------------------|
| 1 | **First-time user** | `mockup_count == 0` (lần đầu vào Mockup) | Hiển thị Welcome Onboarding (Screen 1) với video + CTA "Create your first mockup" |
| 2 | **Delete hết mockups** | User đã có mockups, delete hết → `mockup_count == 0` | Hiển thị màn hình Welcome Onboarding (Screen 1). Cùng điều kiện với first-time user |
| 3 | **Upload file quá lớn** | User chọn file > 5MB | Toast error: "File [name] exceeds 5MB limit". File bị reject, các file hợp lệ vẫn upload bình thường |
| 4 | **Upload file sai format** | User chọn file không phải PNG/JPG (VD: PDF, GIF, WEBP) | Toast error: "Unsupported file format. Supported: PNG, JPG only". File bị reject |
| 4.1 | **Upload folder chứa cả file đúng và sai format** | User upload folder bao gồm PNG/JPG lẫn PDF, GIF, PSD... | System tự động **lọc và chỉ upload các file hợp lệ** (PNG, JPG). File không hợp lệ bị skip. **Thông báo theo số lượng file lỗi** — xem chi tiết bên dưới |
| 4.2 | **Upload folder toàn file không hợp lệ** | Tất cả files trong folder đều không phải PNG/JPG | Toast error: "No valid files found. Supported: PNG, JPG only". Không upload gì cả |
| 5 | **Upload quá 200 files** | User chọn >200 files trong 1 lần upload | Toast error: "Maximum 200 images per upload reached". Chỉ upload 200 files đầu tiên hoặc reject toàn bộ (TBD) |
| 6 | **Tên file ảnh quá dài** | Image name dài hơn chiều rộng card | Text bị truncate với "..." (đã thấy trong design: "Nếu áo có tên dài thì như thế...") |
| 7 | **Empty state tab template** | Tab "Or choose templates" không có template cho category đã chọn | Hiển thị empty state (TBD — chưa có design cho case này) |
| 8 | **Mockup title empty** | User xóa hết text trong title input rồi confirm (Enter/icon ✓) | Hiển thị **inline error message** bên dưới input: "Mockup name cannot be empty". Input field giữ trạng thái active (border đỏ). Không tự động revert về tên cũ — buộc user nhập tên hợp lệ trước khi confirm |
| 8.1 | ~~**Mockup title trùng**~~ | User nhập tên đã tồn tại | **Cho phép** — tên có thể trùng, không cần unique validation |
| 9 | **Mockup title max length** | User nhập tên >100 ký tự | Giới hạn input ở 100 ký tự, không cho nhập thêm |
| 10 | **Artwork quality thấp** | Artwork pixel < print area pixel (scale ratio > 1.0×) | ⚠️ Warning: "Image may lose quality when scaled to fit print area" |
| 11 | **Artwork quality quá thấp** | Scale ratio > 2.0× | 🔴 Error: "Image resolution too low for this print area. Recommended: at least {W}×{H}px" |
| 12 | **Artwork quality tốt** | Artwork pixel ≥ print area pixel | ✅ Không cảnh báo, render bình thường |
| 13 | **Multi-mockup — switch giữa mockups** | User click mockup khác trong carousel | Mockup đã có print area → Screen 8 (hiện print area). Mockup chưa có print area → Screen 7 (hiện CTA "Add print area") |
| 14 | **Carousel overflow** | Số mockup > 6-8 (vượt visible limit) | Prev/next arrows xuất hiện, carousel scroll horizontally |
| 15 | **Browse vs Upload image** | User ở empty state vs đã có ≥1 ảnh | "Browse" (inline link pink) và "Upload image" (outlined button) chỉ xuất hiện trên tab **"Product photo uploaded"**. Empty (0 ảnh): hiện "Drag and drop an image, or Browse". Đã upload ≥1: empty state ẩn, hiện nút "Upload image". Tab template: không hiện cả 2 |
| 17 | **Concurrent upload** | User upload batch đầu chưa xong, drag/drop thêm batch mới | **Không cho phép.** Nút Upload image/Browse bị **disabled** trong lúc đang upload. User phải chờ batch hiện tại xong rồi mới upload tiếp |

---

## Error Handling

| Error | Trigger | User Sees | Recovery |
|-------|---------|-----------|----------|
| **Upload failed** | Network error during upload | Toast error: "Upload failed. Please try again." | User retry upload bằng cách chọn lại file |
| **File quá lớn** | File > 5MB | Toast error: "File [name] exceeds 5MB limit" | User resize ảnh rồi upload lại |
| **File sai format** | File không phải PNG/JPG | Toast error: "Unsupported file format" | User chuyển đổi format rồi upload lại |
| **Quá 200 files** | Upload >200 files/lần | Toast error: "Maximum 200 images per upload reached" | User chia nhỏ batch upload |
| **Save failed** | Network error khi save mockup | Toast error: "Save failed. Please try again." | User click Save lại. Data trên editor giữ nguyên |
| **Network error — Load templates** | Không load được template library | Toast error + Retry option | User click retry hoặc refresh trang |
| **Network error — Load mockup list** | Không load được danh sách mockup | Toast error + Retry option | User click retry hoặc refresh trang |
| **Artwork render failed** | System không thể render artwork lên mockup | Toast error: "Failed to render artwork. Please try a different image." | User thử artwork khác hoặc retry |
| **Image quality too low** | Scale ratio > 2.0× | 🔴 Inline warning: "Image resolution too low for this print area. Recommended: at least {W}×{H}px" | User upload artwork chất lượng cao hơn hoặc giảm kích thước print area |
| **Folder chứa file không hợp lệ** | Upload folder gồm cả file đúng + sai format | **Phân tầng theo số lượng file lỗi** — xem bảng tiếp theo | Xem bảng tiếp theo |

**Chi tiết: Xử lý thông báo file không hợp lệ khi upload folder**

> **Nghiên cứu UX:** Toast notification không phù hợp khi số lượng file lỗi lớn (>10). Liệt kê 150 tên file trong toast là trải nghiệm rất tệ vì: (1) toast tự động biến mất — user không kịp đọc, (2) danh sách quá dài — chiếm hết viewport. Tham khảo: Google Drive, Dropbox, Uploadcare.

#### Solution A: Tiered approach (phân tầng theo số lượng)

| Số file lỗi | UI Pattern | Thông báo | Behavior |
|------------|-----------|-----------|----------|
| **1–5 files** | **Toast warning** (auto-dismiss 8s) | "⚠️ X file(s) skipped: `file1.psd`, `file2.gif`, `file3.bmp`" | Liệt kê đầy đủ tên file. Manageable để đọc trong toast |
| **6–20 files** | **Toast warning** (persistent, có × close) | "⚠️ X file(s) skipped (unsupported format). `file1.psd`, `file2.gif`, `file3.bmp` **and Y more...**" | Hiển thị 3 tên file đầu + "and Y more...". Toast không auto-dismiss — user phải click × |
| **21+ files** | **Inline banner** (trong upload area) + **"View details"** link | Banner: "⚠️ X file(s) skipped (unsupported format). [View details]" | Click "View details" → mở **dropdown/expandable panel** bên dưới banner, list tất cả tên file lỗi (có thanh cuộn khi danh sách dài). User có thể collapse lại |
| **All files lỗi** | **Toast error** (persistent) | "🔴 No valid files found. Supported formats: PNG, JPG only" | Không upload gì. User phải chọn lại files hợp lệ |

- ✅ **Ưu điểm:** UX tối ưu cho mọi trường hợp — ít file thì gọn nhẹ, nhiều file thì có detail expandable
- ⚠️ **Nhược điểm:** Dev cần implement 3 UI patterns khác nhau (toast, persistent toast, inline banner + expandable)

#### Solution B: Unified approach (1 pattern duy nhất — đề xuất cho dev đánh giá)

> Dùng **inline banner** thống nhất cho mọi trường hợp. Đơn giản hơn, chỉ cần implement 1 component.

| Trường hợp | UI | Thông báo |
|---|---|---|
| **Có file hợp lệ** (bất kể số file lỗi) | **Inline banner** (warning, trong upload area) | "⚠️ X of Y file(s) uploaded successfully. X file(s) skipped (unsupported format). [View skipped files]" |
| → Click "View skipped files" | **Expandable list** (bên dưới banner) | Danh sách cuộn được, mỗi dòng: icon ❌ + filename + reason ("Unsupported format"). Có nút "Collapse" |
| **Không có file hợp lệ** | **Inline banner** (error, trong upload area) | "🔴 No valid files found in this folder. Supported formats: PNG, JPG only. [Try again]" |

- ✅ **Ưu điểm:** Chỉ 1 component (inline banner + expandable). Dev effort thấp. Consistent UX — user luôn biết nhìn vào đâu
- ✅ **Ưu điểm:** Banner persistent — không biến mất như toast → user đọc khi nào cũng được
- ⚠️ **Nhược điểm:** Với case 1–2 file lỗi, inline banner có thể "nặng" hơn cần thiết (toast sẽ nhẹ nhàng hơn)

> 📌 **Khuyến nghị:** Solution B đơn giản hơn cho dev, consistent cho user. Solution A tối ưu UX hơn nhưng phức tạp hơn. **Đề nghị dev team đánh giá effort của cả 2 để chọn.**
| **Mockup title trống** | User confirm title rỗng | Inline error: "Mockup name cannot be empty" (input border đỏ) | User nhập tên hợp lệ rồi confirm lại |
| **Mockup title trùng** | User nhập tên đã tồn tại | Inline error: "This mockup name already exists. Please choose a different name" | User nhập tên khác |


> ⚠️ **Note về error pattern:** Toast notification được sử dụng cho **hầu hết các errors** (upload fail, network, save fail). **Inline error** được sử dụng cho **validation errors** (title trống, title trùng, file format). Chi tiết từng error case đã được mô tả ở bảng Error Handling phía trên.

---

## Notes

### Confirmed Rules (từ trao đổi với Designer/PO)

- ✅ Mockup title mặc định theo pattern **"Mockup #{N}"** (N tăng tiến: 1, 2, 3...). Inline editable (click → edit → Enter/icon ✓ confirm). Max 100 chars, không cho phép empty, **tên có thể trùng** (không cần unique)
- ✅ Mỗi mockup có 1 print area riêng. Chuyển mockup trong carousel: đã có print area → hiện print area (Screen 8), chưa có → hiện CTA add (Screen 7)
- ✅ Delete hết mockups → hiển thị Welcome Onboarding (Screen 1)
- ✅ "Browse" (inline link pink) và "Upload image" (outlined button) chỉ xuất hiện trên tab **"Product photo uploaded"**. Empty state (0 ảnh) → hiện "Browse". Đã upload ≥1 → ẩn empty state, hiện nút "Upload image". Tab template không hiện cả Browse lẫn Upload image
- ✅ ~~"Request template" button~~ đã lược bỏ. Không tồn tại trong design hiện tại
- ✅ Click "Edit artwork placement" → chuyển về Canvas Editor, auto-focus vào print area tương ứng
- ✅ Close modal sau khi đã upload ảnh → ảnh đã upload **được giữ lại** trong tab "Product photo uploaded" (persistent image library). Chỉ huỷ **selection** (ảnh không bị chọn nữa, mockup không được tạo)
- ✅ Upload concurrent: **không cho phép** queue upload. User phải chờ batch hiện tại xong rồi mới upload tiếp
- ✅ Background layer mặc định trong suốt (opacity 0%). User có thể edit background (thay đổi color/opacity)
- ✅ Error states được mô tả chi tiết tại mục **Error Handling** của tài liệu này. Sử dụng **toast** cho runtime errors, **inline error** cho validation

### Assumptions cần confirm

- ❓ Save button disabled conditions — disabled khi chưa có ít nhất 1 base image + 1 print area? (đề xuất)

### Đề xuất cần review với Product Team

#### 1. Artwork placement 9-grid + Artwork fill: Independent nhưng bổ trợ nhau

> **Nghiên cứu:** Trong CSS, Figma, và các POD apps (Printful, Printify, Dynamic Mockups):
> - **9-grid alignment** → kiểm soát **VỊ TRÍ** artwork trong print area (top-left, center, bottom-right...)
> - **Artwork fill** → kiểm soát **CÁCH SCALE** artwork vào print area (Fill = phủ kín, Fit = vừa vặn, Stretch = kéo giãn)
>
> Cả 2 là **independent** và **hoạt động đồng thời**. Tương tự CSS `object-fit` + `object-position`.

**Đề xuất rule:**

| Fill Mode | 9-grid Alignment | Behavior |
|-----------|-----------------|----------|
| **Fill** | Bất kỳ | Artwork scale phủ kín print area (được crop nếu cần). 9-grid xác định anchor point (VD: center = crop đều 2 bên, top-left = crop qua right+bottom) |
| **Fit** | Bất kỳ | Artwork scale vừa vặn trong print area (giữ ratio, không crop). 9-grid xác định vị trí neo (VD: center = căn giữa, top-left = dính góc trên-trái, phần trống còn lại ở dưới-phải) |
| **Stretch** | Không áp dụng | Artwork biến dạng để vừa exact kích thước print area. 9-grid bị **disabled** vì artwork đã phủ kín 100% |

#### 2. Mockup List: Infinite scroll + Batch loading

> **Nghiên cứu:** Gallery grid UIs (Printful, Shopify, Instagram) sử dụng **infinite scroll** với batch loading là phổ biến nhất cho visual content. Best practice: 20-30 items/batch cho grid layout.

**Đề xuất rule:**

| Config | Giá trị | Lý do |
|--------|---------|-------|
| Initial load | **20 mockups** | Grid 4 cột × 5 hàng = 20 items. Đủ fill viewport đầu tiên |
| Mỗi lần scroll thêm | **20 mockups** | Consistent với initial load. 4 cột × 5 hàng |
| Loading indicator | **Skeleton cards** (ở dưới grid) | User biết có thêm data đang load |
| Scroll trigger | **Tải tự động khi cuộn cuối trang** | Khi user cuộn gần cuối lưới, tự động tải đợt ảnh mẫu tiếp theo |
| Back to top | Nút **"↑ Back to top"** xuất hiện khi scroll > 2 batches | Giúp user quay lại đầu list nhanh |
| Empty result (search) | Hiện empty state | "No mockups found matching \"{query}\"" |

### Cross-feature references

- 📌 **Mockup List actions** (Edit, Duplicate, Delete, Rename): sẽ mô tả ở feature khác. Quay lại update sau
- 📌 **Layer panel interactions** (drag reorder, rename, context menu): sẽ mô tả ở feature khác. Quay lại update sau

### Ghi chú nghiệp vụ bổ sung

- Kiểm tra chất lượng ảnh dựa trên tương quan kích thước ảnh Artwork và vùng Print Area.
- Carousel hiển thị dải ảnh thu nhỏ với nút điều hướng trái/phải khi số lượng Mockup vượt khung nhìn.
- Left panel minimize: thu gọn thành thanh icon chỉ hiển thị biểu tượng (theo thiết kế Figma)
- Công cụ biến dạng (Skew, Perspective, Warp): xem đặc tả chi tiết ở các tài liệu tương ứng.

---

## Knowledge Pointers

<!-- Link related knowledge documents from .makeit/knowledge/ -->
<!-- This section helps future sprints find relevant context -->

| Doc ID | Relevance |
|--------|-----------|
| ANALYSIS-create-new-mockup | Phân tích Figma design chi tiết cho feature Create New Mockup — screens, components, interaction states |
| (TBD) warp-analysis | Business logic analysis cho Warp tool trong Canvas Editor |
| (TBD) skew-perspective-analysis | Business logic analysis cho Skew/Perspective tools |

> 💡 Populate during deliverable creation. Use `/makeit:search-kb` to find relevant docs.
> Leave empty if no relevant knowledge docs exist yet.
