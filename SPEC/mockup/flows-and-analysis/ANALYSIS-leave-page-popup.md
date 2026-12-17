# Figma Analysis: Leave Page Popup

## Metadata

- **Figma Link:** [Leave Page Confirmation Popup](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=3326-25730&m=dev)
- **Feature:** Save Mockup — Leave Page Confirmation
- **Date:** 2026-03-28
- **Analyzed by:** BA
- **MCP Tools Used:** `get_design_context`, `get_screenshot`, `get_metadata`

## Screens Identified

| # | Screen Name | Purpose | Figma Frame |
|---|-------------|---------|-------------|
| 1 | Canvas Editor (Before Action) | Trạng thái ban đầu — user đang edit trên Canvas Editor, chưa có print area (overlay prompt visible) | Figma Frame |
| 2 | Canvas Editor + Leave Confirmation Modal | Popup xác nhận rời trang xuất hiện khi user navigate away có unsaved changes | Figma Frame |
| 3 | Mockup List (After Save/Leave) | Destination screen — user quay về Mockup List sau khi rời trang hoặc save thành công | Figma Frame |
| 18 | Canvas Editor (Variant) | Canvas Editor state tương tự Screen 1, dùng làm context trước khi trigger popup | Figma Frame |

## Flow Transitions

```
[Screen 1: Canvas Editor] ──(user navigate away / close / back)──▶ [Screen 2: Leave Confirmation Modal]
                                                                           │
                                                                           ├──(click "Leave")──▶ [Screen 3: Mockup List]
                                                                           │
                                                                           └──(click "Stay")──▶ [Screen 1: Canvas Editor] (đóng popup, giữ nguyên)
```

## UI Components

| Component | Type | States | Data Required |
|-----------|------|--------|---------------|
| Overlay Modal | Container (overlay) | visible / hidden | — |
| Modal / Confirmation | Dialog (card) | default | Title text, body text |
| "Leave" Button | Button (outline) | default, hover, active | — |
| "Stay" Button | Button (primary/pink) | default, hover, active | — |
| Save Button (top nav) | Button (primary/pink) | default, hover, disabled (opacity 50%) | Save enabled/disabled state |
| Top Nav Tab | Tab Switch | Editor (active) / Preview | — |

## Interaction States

### Leave Confirmation Modal (Screen 2)

| Element | Default | Hover | Active | Disabled | Error | Empty | Loading |
|---------|---------|-------|--------|----------|-------|-------|---------|
| Overlay backdrop | ✅ | N/A | N/A | N/A | N/A | N/A | N/A |
| Modal card | ✅ | N/A | N/A | N/A | N/A | N/A | N/A |
| "Leave" button | ✅ | ❌ Missing | ❌ Missing | N/A | N/A | N/A | N/A |
| "Stay" button | ✅ | ❌ Missing | ❌ Missing | N/A | N/A | N/A | N/A |

### Save Button (Top Nav)

| Element | Default | Hover | Active | Disabled | Error | Empty | Loading |
|---------|---------|-------|--------|----------|-------|-------|---------|
| Save button | ✅ | ❌ Missing | ❌ Missing | ⚠️ Trong Save Mockup & Leave Page Confirmation AC mô tả nhưng chưa thấy design state disabled | N/A | N/A | ❌ Missing |

## Cấu trúc nội dung & hành vi Modal xác nhận

### Nội dung hiển thị
- **Tiêu đề:** `"Leave without saving?"`
- **Nội dung:** `"Your changes will be lost if you leave this page."`
- **Hành động:**
  - **`Leave`** (nút phụ): Rời trang mà không lưu thay đổi (quay về trang trước đó hoặc danh sách Mockup).
  - **`Stay`** (nút chính): Đóng modal và tiếp tục chỉnh sửa trên Canvas Editor.

> *(Chi tiết kích thước, bảng màu, typography, bo góc, đổ bóng và nền mờ overlay tham chiếu trực tiếp trong file Figma.)*

## Data Requirements

| Thành phần | Điều kiện / Dữ liệu nghiệp vụ | Bắt buộc? | Ghi chú |
|------------|-------------------------------|-----------|---------|
| Trigger hiển thị modal | Phát hiện có thay đổi chưa lưu khi rời trang | Yes | Chỉ hiện khi người dùng có thao tác sửa đổi chưa lưu |
| Quyết định trên modal | Người dùng chọn `Leave` hoặc `Stay` | Yes | — |
| Điều hướng khi `Leave` | Quay lại trang trước hoặc mặc định về danh sách Mockup | Yes | Không lưu các thay đổi hiện tại |

## Edge Cases from Design

| # | Observation | Impact | Story Implication |
|---|------------|--------|-------------------|
| 1 | Hover/Active states cho "Leave" và "Stay" buttons **chưa có trong design** | Tham chiếu pattern chuẩn của Design System | Cần confirm với Designer hoặc dùng standard hover states |
| 2 | Save button **disabled state** được mô tả trong AC nhưng **chưa minh họa riêng trong nhóm màn hình này** | Tham chiếu pattern nút disabled chuẩn của hệ thống | Đã có trong Save Mockup & Leave Page Confirmation AC |
| 3 | Modal dùng chung mẫu hộp thoại xác nhận của hệ thống và thay nội dung `"Leave without saving?"` | Cần đảm bảo nội dung hiển thị đúng ngữ cảnh rời trang | Save Mockup & Leave Page Confirmation cần ghi rõ nội dung thông báo |
| 4 | Design chỉ minh họa popup trên **Canvas Editor** mode, chưa minh họa **Preview mode** | Nếu user ở Preview mode và rời trang khi chưa lưu → cần xử lý tương tự | Cần confirm: popup áp dụng cho cả Editor và Preview mode khi có thay đổi chưa lưu |
| 5 | Trạng thái đang xử lý khi nhấn Save **chưa có trong design** | Người dùng cần thấy phản hồi đang lưu | Cần confirm: Save button hiển thị loading hoặc vô hiệu hóa tạm thời trong lúc lưu |
| 6 | **Keyboard interaction** — Escape key đóng popup? Enter key trigger "Stay" hay "Leave"? | Accessibility concern | Cần define keyboard shortcuts cho modal |

## Screenshots Captured

| # | Screen | Notes |
|---|--------|-------|
| 1 | Screen 1: Canvas Editor (trước action) | Hiển thị Canvas Editor với overlay "Add a print area to get started" |
| 2 | Screen 2: Canvas Editor + Leave Modal | Modal "Leave without saving?" mở trên nền editor |
| 3 | Modal close-up | Chi tiết modal: title, body text, 2 buttons (Leave/Stay) |
| 4 | Screen 3: Mockup List | Destination screen với grid mockup cards, side menu, search, sort |

## Design Gaps Summary

> [!WARNING]
> **Cần Designer bổ sung hoặc confirm:**
> 1. Hover/Active states cho buttons trong modal (Leave, Stay)
> 2. Save button loading state (hiện biểu tượng chờ hoặc disabled trong lúc đang lưu)
> 3. Preview mode context — popup có hiển thị khi user ở Preview mode không?
> 4. Keyboard interaction rules (Escape, Enter)
